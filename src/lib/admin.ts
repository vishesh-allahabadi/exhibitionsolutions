import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';

export async function auditAdminAction(input: {
  adminId: string;
  action: string;
  eventId?: string;
  reason?: string;
  targetType?: string;
  targetId?: string;
  metadata?: Prisma.InputJsonValue;
}) {
  return prisma.adminAuditLog.create({ data: input });
}

export async function activeSupportGrant(adminId: string, eventId: string) {
  return prisma.supportAccessGrant.findFirst({
    where: {
      adminId,
      eventId,
      revokedAt: null,
      expiresAt: { gt: new Date() }
    },
    orderBy: { expiresAt: 'desc' }
  });
}

export async function grantSupportAccess(adminId: string, eventId: string, reason: string) {
  const grant = await prisma.supportAccessGrant.create({
    data: {
      adminId,
      eventId,
      reason,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000)
    }
  });
  await auditAdminAction({
    adminId,
    eventId,
    action: 'support_access.granted',
    reason,
    targetType: 'Event',
    targetId: eventId,
    metadata: { expiresAt: grant.expiresAt.toISOString() }
  });
  return grant;
}
