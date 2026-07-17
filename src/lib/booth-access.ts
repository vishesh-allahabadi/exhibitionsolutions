import { prisma } from './prisma';
import { hashToken, randomToken } from './tokens';

export async function boothIdForMagicToken(token: string) {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const current = await prisma.booth.findUnique({
    where: { magicAccessTokenHash: tokenHash },
    select: { id: true }
  });
  if (current) return current.id;

  const legacy = await prisma.booth.findUnique({
    where: { magicAccessToken: token },
    select: { id: true }
  });
  if (!legacy) return null;

  await prisma.booth.update({
    where: { id: legacy.id },
    data: { magicAccessTokenHash: tokenHash, magicAccessToken: null }
  });
  return legacy.id;
}

export async function issueBoothMagicToken(boothId: string) {
  const token = randomToken('magic');
  await prisma.booth.update({
    where: { id: boothId },
    data: { magicAccessToken: null, magicAccessTokenHash: hashToken(token) }
  });
  return token;
}
