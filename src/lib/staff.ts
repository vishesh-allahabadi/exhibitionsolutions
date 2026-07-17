import { prisma } from './prisma';
import { hashToken, randomToken } from './tokens';

export async function issueStaffAccess(input: {
  eventId: string;
  name: string;
  role: 'CHECK_IN' | 'OPS';
  expiresAt: Date;
}) {
  const token = randomToken('staff');
  const staff = await prisma.eventStaff.create({
    data: { ...input, accessTokenHash: hashToken(token) }
  });
  return { staff, token };
}

export async function staffForToken(token: string) {
  if (!token) return null;
  return prisma.eventStaff.findUnique({
    where: { accessTokenHash: hashToken(token) },
    include: { event: true }
  });
}

export async function rotateStaffAccess(staffId: string, eventId: string) {
  const token = randomToken('staff');
  const staff = await prisma.eventStaff.update({
    where: { id: staffId, eventId },
    data: {
      accessTokenHash: hashToken(token),
      revokedAt: null
    }
  });
  return { staff, token };
}

export function staffAccessIsActive(
  staff: { expiresAt: Date; revokedAt: Date | null },
  now = new Date()
) {
  return !staff.revokedAt && staff.expiresAt > now;
}
