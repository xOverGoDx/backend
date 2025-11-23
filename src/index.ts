import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Load environment variables
dotenv.config();

const app = express();
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

const PORT = process.env.PORT || 3000;
const DATABASE_URL = process.env.DATABASE_URL;

// Validate DATABASE_URL
if (!DATABASE_URL) {
  console.error('❌ ERROR: DATABASE_URL is not set in environment variables');
  console.error('Please set DATABASE_URL in your .env file');
  process.exit(1);
}

console.log('📊 Database URL:', DATABASE_URL.replace(/:[^:@]+@/, ':****@')); // Hide password

// Test database connection on startup
async function testDatabaseConnection() {
  const maxRetries = 5;
  const retryDelay = 2000; // 2 seconds

  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`🔄 Attempting to connect to database... (${i + 1}/${maxRetries})`);
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      console.log('✅ Successfully connected to PostgreSQL database!');
      return true;
    } catch (error: any) {
      console.error(`❌ Database connection failed (attempt ${i + 1}/${maxRetries}):`, error.message);

      if (i < maxRetries - 1) {
        console.log(`⏳ Retrying in ${retryDelay / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      } else {
        console.error('❌ Failed to connect to database after all retries');
        console.error('Please check:');
        console.error('  1. Docker container is running: docker-compose ps');
        console.error('  2. DATABASE_URL is correct in .env file');
        console.error('  3. PostgreSQL is accessible on the specified host and port');
        return false;
      }
    }
  }
  return false;
}

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`${req.method} ${req.path}`);
  }
  next();
});

// Health check with detailed database status
app.get('/health', async (req, res) => {
  try {
    const startTime = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const responseTime = Date.now() - startTime;

    // Get database info
    const dbInfo = await prisma.$queryRaw<Array<{ version: string }>>`
      SELECT version()
    `;

    res.json({
      status: 'ok',
      database: 'connected',
      responseTime: `${responseTime}ms`,
      databaseVersion: dbInfo[0]?.version || 'unknown',
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Helper to ensure user exists
async function ensureUserExists(userId: string) {
  if (!userId) return;

  try {
    // Try to find the user first
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      console.log(`👤 Creating missing user: ${userId}`);
      // Create user if not exists
      await prisma.user.create({
        data: {
          id: userId,
          email: `${userId.replace(/\s+/g, '.').toLowerCase()}@example.com`, // Generate dummy email
          displayName: userId,
        },
      });
    }
  } catch (error) {
    console.error(`⚠️ Failed to ensure user exists: ${error}`);
    // Ignore error, maybe it was created in parallel or email conflict
    // If it fails, the subsequent record creation might fail too, which is fine
  }
}

// User routes
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        _count: {
          select: {
            voiceRecords: true,
            imageRecords: true,
            realtimeRecords: true,
            navQueries: true,
          },
        },
      },
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        voiceRecords: {
          orderBy: { time: 'desc' },
          take: 10,
        },
        imageRecords: {
          orderBy: { time: 'desc' },
          take: 10,
        },
      },
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Voice records routes
app.get('/api/voice-records', async (req, res) => {
  try {
    const { userId, limit = '50', offset = '0' } = req.query;
    const records = await prisma.voiceRecord.findMany({
      where: userId ? { userId: userId as string } : undefined,
      orderBy: { time: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch voice records' });
  }
});

app.post('/api/voice-records', async (req, res) => {
  try {
    const { time, prompt, response, userId } = req.body;

    if (userId) await ensureUserExists(userId);

    const record = await prisma.voiceRecord.create({
      data: {
        time: time ? new Date(time) : new Date(),
        prompt,
        response,
        userId,
      },
    });
    res.status(201).json(record);
  } catch (error) {
    console.error('Error creating voice record:', error);
    res.status(500).json({ error: 'Failed to create voice record' });
  }
});

// Image records routes
app.get('/api/image-records', async (req, res) => {
  try {
    const { userId, limit = '50', offset = '0' } = req.query;
    const records = await prisma.imageRecord.findMany({
      where: userId ? { userId: userId as string } : undefined,
      orderBy: { time: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch image records' });
  }
});

app.post('/api/image-records', async (req, res) => {
  try {
    const { time, prompt, response, userId } = req.body;

    if (userId) await ensureUserExists(userId);

    const record = await prisma.imageRecord.create({
      data: {
        time: time ? new Date(time) : new Date(),
        prompt,
        response,
        userId,
      },
    });
    res.status(201).json(record);
  } catch (error) {
    console.error('Error creating image record:', error);
    res.status(500).json({ error: 'Failed to create image record' });
  }
});

// Realtime records routes
app.get('/api/realtime-records', async (req, res) => {
  try {
    const { userId, limit = '50', offset = '0' } = req.query;
    const records = await prisma.realtimeRecord.findMany({
      where: userId ? { userId: userId as string } : undefined,
      orderBy: { time: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch realtime records' });
  }
});

app.post('/api/realtime-records', async (req, res) => {
  try {
    const { time, response, userId } = req.body;

    if (userId) await ensureUserExists(userId);

    const record = await prisma.realtimeRecord.create({
      data: {
        time: time ? new Date(time) : new Date(),
        response,
        userId,
      },
    });
    res.status(201).json(record);
  } catch (error) {
    console.error('Error creating realtime record:', error);
    res.status(500).json({ error: 'Failed to create realtime record' });
  }
});

// Navigation queries routes
app.get('/api/nav-queries', async (req, res) => {
  try {
    const { userId, limit = '50', offset = '0' } = req.query;
    const queries = await prisma.navQuery.findMany({
      where: userId ? { userId: userId as string } : undefined,
      orderBy: { time: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });
    res.json(queries);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch nav queries' });
  }
});

app.post('/api/nav-queries', async (req, res) => {
  try {
    const { query, response, time, userId, confidence } = req.body;

    if (userId) await ensureUserExists(userId);

    const navQuery = await prisma.navQuery.create({
      data: {
        query,
        response,
        time: time ? new Date(time) : new Date(),
        userId,
        confidence,
      },
    });
    res.status(201).json(navQuery);
  } catch (error) {
    console.error('Error creating nav query:', error);
    res.status(500).json({ error: 'Failed to create nav query' });
  }
});

// SOS records routes
app.get('/api/sos-records', async (req, res) => {
  try {
    const { userId, limit = '50' } = req.query;
    const records = await prisma.sosRecord.findMany({
      where: userId ? { userId: userId as string } : undefined,
      orderBy: { sentAt: 'desc' },
      take: parseInt(limit as string),
    });
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch SOS records' });
  }
});

app.post('/api/sos-records', async (req, res) => {
  try {
    const { userId, latitude, longitude, address, contactNumber, message } = req.body;

    if (userId) await ensureUserExists(userId);

    const record = await prisma.sosRecord.create({
      data: {
        userId,
        latitude,
        longitude,
        address,
        contactNumber,
        message,
      },
    });
    res.status(201).json(record);
  } catch (error) {
    console.error('Error creating SOS record:', error);
    res.status(500).json({ error: 'Failed to create SOS record' });
  }
});

// Start server with database connection check
async function startServer() {
  const dbConnected = await testDatabaseConnection();

  if (!dbConnected) {
    console.error('❌ Cannot start server without database connection');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log('');
    console.log('🚀 ========================================');
    console.log('🚀 VisionMate Backend API');
    console.log('🚀 ========================================');
    console.log(`📡 Server running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('🚀 ========================================');
    console.log('');
  });
}

// Start the server
startServer().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  console.log('✅ Database connection closed');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  console.log('✅ Database connection closed');
  process.exit(0);
});
