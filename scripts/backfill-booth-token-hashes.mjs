import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

try {
  const booths = await prisma.booth.findMany({
    where: { magicAccessToken: { not: null } },
    select: { id: true, magicAccessToken: true }
  });

  for (const booth of booths) {
    if (!booth.magicAccessToken) continue;
    await prisma.booth.update({
      where: { id: booth.id },
      data: {
        magicAccessTokenHash: crypto.createHash('sha256').update(booth.magicAccessToken).digest('hex'),
        magicAccessToken: null
      }
    });
  }

  console.log(JSON.stringify({ migrated: booths.length }));
} finally {
  await prisma.$disconnect();
}
