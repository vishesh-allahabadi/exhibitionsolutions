import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createOrUpdateLead } from '@/lib/leads';
import { boothDashboardIsActive } from '@/lib/access';
import { boothIdForMagicToken } from '@/lib/booth-access';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request, context: { params: Promise<{ magicToken: string }> }) {
  return withRequestLog(request, '/api/booth/[magicToken]/badge-lead', async () => {
  const limit = await checkRateLimit(request, 'lead');
  if (!limit.success) return rateLimitResponse(limit.reset);
  const { magicToken } = await context.params;
  const body = await request.json().catch(() => ({}));
  const visitorToken = String(body.visitorToken || '');
  const note = String(body.note || '');

  const boothId = await boothIdForMagicToken(magicToken);
  const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId } }) : null;
  if (!booth || !boothDashboardIsActive(booth)) {
    return NextResponse.json({ error: 'Booth dashboard link is invalid or expired' }, { status: 404 });
  }
  const visitor = await prisma.visitor.findUnique({ where: { badgeToken: visitorToken } });
  if (!visitor || visitor.eventId !== booth.eventId) return NextResponse.json({ error: 'Visitor badge does not belong to this event' }, { status: 400 });

  await prisma.scan.create({ data: { eventId: booth.eventId, boothId: booth.id, visitorId: visitor.id, scanType: 'BADGE_QR' } });
  await createOrUpdateLead({ eventId: booth.eventId, boothId: booth.id, visitorId: visitor.id, sourceMethod: 'BOOTH_BADGE_SCAN', boothOwnerNote: note });
  return NextResponse.json({ ok: true, visitorName: visitor.name });
  });
}
