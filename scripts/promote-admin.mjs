import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const email = String(process.argv[2] || process.env.ADMIN_EMAIL || '').trim().toLowerCase();

if (!email) throw new Error('Pass the existing organiser email: npm run admin:promote -- admin@example.com');

try {
  const admin = await prisma.organiser.update({
    where: { email },
    data: { role: 'ADMIN' },
    select: { id: true, email: true, role: true }
  });
  console.log(JSON.stringify(admin));
} finally {
  await prisma.$disconnect();
}
