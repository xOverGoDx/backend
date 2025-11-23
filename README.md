# VisionMate Backend API

Backend API สำหรับ VisionMate AI ที่ใช้ Prisma ORM เชื่อมต่อกับ PostgreSQL database

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- Docker และ Docker Compose
- PostgreSQL (ผ่าน Docker)

### Setup

1. **เริ่มต้น PostgreSQL Docker container:**
   ```bash
   # จาก root directory
   docker-compose up -d
   ```

2. **ตั้งค่า Backend:**

   **Windows PowerShell:**
   ```powershell
   cd backend
   .\scripts\setup.ps1
   ```

   **Linux/Mac:**
   ```bash
   cd backend
   chmod +x scripts/setup.sh
   ./scripts/setup.sh
   ```

   **หรือ Manual:**
   ```bash
   cd backend
   npm install
   cp env.example.txt .env
   # แก้ไข .env และตั้งค่า DATABASE_URL
   npm run prisma:generate
   npm run test:connection
   npm run prisma:migrate
   ```

3. **เริ่มต้น Server:**
   ```bash
   npm run dev
   ```

   Server จะรันที่ `http://localhost:3000`

## 📋 Environment Variables

สร้างไฟล์ `.env` จาก `env.example.txt`:

```env
DATABASE_URL="postgresql://visionmate:visionmate123@localhost:5432/visionmate_db?schema=public"
PORT=3000
NODE_ENV=development
```

**สำคัญ:** 
- `DATABASE_URL` ต้องชี้ไปที่ Docker PostgreSQL container
- สำหรับ Docker: ใช้ `localhost` หรือ `127.0.0.1`
- สำหรับ Docker network: ใช้ `postgres` (ชื่อ service)

## 🧪 Testing Connection

ทดสอบการเชื่อมต่อกับ PostgreSQL:

```bash
npm run test:connection
```

Script นี้จะ:
- ✅ ทดสอบการเชื่อมต่อพื้นฐาน
- ✅ ทดสอบ raw SQL queries
- ✅ ตรวจสอบ tables ที่มีอยู่
- ✅ ทดสอบการสร้างและลบ records

## 📡 API Endpoints

### Health Check
```
GET /health
```
Returns: Database connection status, response time, and database version

### Users
```
GET    /api/users          # Get all users
GET    /api/users/:id      # Get user by ID
```

### Voice Records
```
GET    /api/voice-records?userId=xxx&limit=50&offset=0
POST   /api/voice-records
Body: {
  "time": "2025-01-01T00:00:00Z",
  "prompt": "เปิดกล้อง",
  "response": "กำลังเปิดกล้อง...",
  "userId": "user-id"
}
```

### Image Records
```
GET    /api/image-records?userId=xxx&limit=50&offset=0
POST   /api/image-records
Body: {
  "time": "2025-01-01T00:00:00Z",
  "prompt": "ภาพหน้าจอ",
  "response": "ฉันเห็น...",
  "userId": "user-id"
}
```

### Realtime Records
```
GET    /api/realtime-records?userId=xxx&limit=50&offset=0
POST   /api/realtime-records
Body: {
  "time": "2025-01-01T00:00:00Z",
  "response": "พบวัตถุ...",
  "userId": "user-id"
}
```

### Navigation Queries
```
GET    /api/nav-queries?userId=xxx&limit=50&offset=0
POST   /api/nav-queries
Body: {
  "query": "ไปที่ร้านกาแฟ",
  "response": "พบร้านกาแฟ...",
  "time": "2025-01-01T00:00:00Z",
  "userId": "user-id",
  "confidence": 0.95
}
```

### SOS Records
```
GET    /api/sos-records?userId=xxx&limit=50
POST   /api/sos-records
Body: {
  "userId": "user-id",
  "latitude": 13.7563,
  "longitude": 100.5018,
  "address": "123 Main St",
  "contactNumber": "+66123456789",
  "message": "Emergency!"
}
```

## 🛠️ Scripts

```bash
# Development
npm run dev              # Start dev server with hot reload

# Production
npm run build            # Build TypeScript
npm start                # Start production server

# Database
npm run test:connection  # Test Prisma connection
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run migrations
npm run prisma:studio    # Open Prisma Studio
npm run prisma:seed      # Seed database
npm run prisma:reset     # Reset database (⚠️ deletes all data)

# Setup
npm run setup            # Full setup (install + generate + migrate)
```

## 🗄️ Database Management

### Prisma Studio (Visual Database Browser)
```bash
npm run prisma:studio
```
เปิดเบราว์เซอร์ไปที่ `http://localhost:5555`

### Create Migration
```bash
npm run prisma:migrate
# ตั้งชื่อ migration เมื่อถูกถาม
```

### Reset Database
```bash
npm run prisma:reset
# ⚠️ ระวัง: จะลบข้อมูลทั้งหมด!
```

## 🐛 Troubleshooting

### Cannot connect to database

1. **ตรวจสอบ Docker container:**
   ```bash
   docker-compose ps
   docker-compose logs postgres
   ```

2. **ตรวจสอบ DATABASE_URL:**
   ```bash
   # ใน .env file
   DATABASE_URL="postgresql://visionmate:visionmate123@localhost:5432/visionmate_db?schema=public"
   ```

3. **ทดสอบการเชื่อมต่อ:**
   ```bash
   npm run test:connection
   ```

### Migration errors

```bash
# Reset และ migrate ใหม่
npm run prisma:reset
npm run prisma:migrate
```

### Port already in use

```bash
# เปลี่ยน PORT ใน .env
PORT=3001
```

## 📚 Project Structure

```
backend/
├── src/
│   ├── index.ts              # Main API server
│   └── test-connection.ts    # Connection test script
├── prisma/
│   ├── schema.prisma         # Database schema
│   └── seed.ts               # Seed data
├── scripts/
│   ├── setup.sh              # Setup script (Linux/Mac)
│   └── setup.ps1             # Setup script (Windows)
├── package.json
├── tsconfig.json
├── Dockerfile                # Optional: Docker image
└── .env                      # Environment variables (not in git)
```

## 🔒 Security Notes

- ⚠️ ไฟล์ `.env` ไม่ควร commit ลง git
- 🔐 สำหรับ production ควรเปลี่ยนรหัสผ่านให้แข็งแรง
- 🔐 ใช้ environment variables ที่ปลอดภัย
- 🔐 เปิดใช้งาน authentication สำหรับ API endpoints
- 🔐 ใช้ HTTPS ใน production

## 📖 Documentation

- [Prisma Documentation](https://www.prisma.io/docs)
- [Express.js Documentation](https://expressjs.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

## 🤝 Contributing

1. สร้าง feature branch
2. Commit changes
3. Push to branch
4. Create Pull Request

## 📝 License

MIT

