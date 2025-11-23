import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create a test user
  const user = await prisma.user.upsert({
    where: { email: 'test@visionmate.ai' },
    update: {},
    create: {
      email: 'test@visionmate.ai',
      displayName: 'Test User',
    },
  });

  console.log('✅ Created test user:', user.email);

  // Create sample voice records
  const voiceRecord = await prisma.voiceRecord.create({
    data: {
      prompt: 'เปิดกล้อง',
      response: 'กำลังเปิดกล้องให้คุณ...',
      userId: user.id,
    },
  });

  console.log('✅ Created voice record:', voiceRecord.id);

  // Create sample image record
  const imageRecord = await prisma.imageRecord.create({
    data: {
      prompt: 'ภาพหน้าจอ',
      response: 'ฉันเห็นหน้าจอที่มีข้อความและปุ่มต่างๆ',
      userId: user.id,
    },
  });

  console.log('✅ Created image record:', imageRecord.id);

  // Create sample nav query
  const navQuery = await prisma.navQuery.create({
    data: {
      query: 'ไปที่ร้านกาแฟใกล้ที่สุด',
      response: 'พบร้านกาแฟ 3 แห่งในระยะ 500 เมตร',
      userId: user.id,
      confidence: 0.95,
    },
  });

  console.log('✅ Created nav query:', navQuery.id);

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

