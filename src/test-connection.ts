/**
 * Test script to verify Prisma connection to Docker PostgreSQL
 * Run with: npx tsx src/test-connection.ts
 */

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

async function testConnection() {
  console.log('🧪 Testing Prisma connection to PostgreSQL...\n');
  console.log('📊 DATABASE_URL:', process.env.DATABASE_URL?.replace(/:[^:@]+@/, ':****@') || 'NOT SET');
  console.log('');

  try {
    // Test 1: Basic connection
    console.log('1️⃣ Testing basic connection...');
    await prisma.$connect();
    console.log('   ✅ Connected to database\n');

    // Test 2: Raw query
    console.log('2️⃣ Testing raw SQL query...');
    const result = await prisma.$queryRaw`SELECT version() as version, current_database() as database`;
    console.log('   ✅ Raw query successful');
    console.log('   📋 Database info:', result);
    console.log('');

    // Test 3: Check if tables exist
    console.log('3️⃣ Checking database tables...');
    const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename
    `;
    console.log('   ✅ Tables found:', tables.length);
    tables.forEach((table) => {
      console.log(`      - ${table.tablename}`);
    });
    console.log('');

    // Test 4: Test User model (if table exists)
    if (tables.some(t => t.tablename === 'users')) {
      console.log('4️⃣ Testing User model...');
      const userCount = await prisma.user.count();
      console.log(`   ✅ User model works! Total users: ${userCount}`);
      console.log('');
    }

    // Test 5: Test creating a record (if tables exist)
    if (tables.some(t => t.tablename === 'voice_records')) {
      console.log('5️⃣ Testing VoiceRecord creation...');
      const testRecord = await prisma.voiceRecord.create({
        data: {
          prompt: 'Test connection',
          response: 'Connection test successful',
          time: new Date(),
        },
      });
      console.log('   ✅ Created test record:', testRecord.id);
      
      // Clean up
      await prisma.voiceRecord.delete({
        where: { id: testRecord.id },
      });
      console.log('   🧹 Cleaned up test record');
      console.log('');
    }

    console.log('🎉 All tests passed! Prisma is correctly connected to PostgreSQL.');
    console.log('');

  } catch (error: any) {
    console.error('❌ Connection test failed!');
    console.error('Error:', error.message);
    console.error('');
    console.error('Troubleshooting:');
    console.error('  1. Make sure Docker container is running: docker-compose ps');
    console.error('  2. Check DATABASE_URL in .env file');
    console.error('  3. Verify PostgreSQL is accessible');
    console.error('  4. Check if migrations have been run: npm run prisma:migrate');
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    console.log('✅ Disconnected from database');
  }
}

testConnection();

