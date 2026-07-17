import { NextResponse } from 'next/server';
import { currentVisitorForEvent } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createOrUpdateLead } from '@/lib/leads';
import { safeString } from '@/lib/strings';
import { boothIsPublic } from '@/lib/access';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request) {
  return withRequestLog(request, '/api/leads/share', async () => {
  const limit = await checkRateLimit(request, 'lead');
  if (!limit.success) return rateLimitResponse(limit.reset);
  const form = await request.formData();
  const eventSlug = safeString(form.get('eventSlug'));
  const boothId = safeString(form.get('boothId'));
  const visitorNote = safeString(form.get('visitorNote'));
  const visitor = await currentVisitorForEvent(eventSlug);
  if (!visitor) return NextResponse.redirect(new URL(`/e/${eventSlug}/visitor-register?next=booth`, request.url), { status: 303 });

  const booth = await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } });
  if (!booth || !boothIsPublic(booth) || booth.event.slug !== eventSlug || booth.eventId !== visitor.eventId) {
    return NextResponse.json({ error: 'Invalid booth or visitor event' }, { status: 400 });
  }

  await createOrUpdateLead({ eventId: booth.eventId, boothId: booth.id, visitorId: visitor.id, sourceMethod: 'VISITOR_SHARED', visitorNote });
  await prisma.scan.create({ data: { eventId: booth.eventId, boothId: booth.id, visitorId: visitor.id, scanType: 'BOOTH_QR' } });
  await prisma.visitorAction.create({ data: { eventId: booth.eventId, boothId: booth.id, visitorId: visitor.id, actionType: 'SHARE_DETAILS_CLICKED' } });

  return NextResponse.redirect(new URL(`/e/${eventSlug}/booth/${booth.boothQrToken}?shared=1`, request.url), { status: 303 });
  });
}
