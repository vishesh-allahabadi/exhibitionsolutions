import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { safeString } from '@/lib/strings';
import { staffAccessIsActive, staffForToken } from '@/lib/staff';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request, context: { params: Promise<{ staffToken: string }> }) {
  return withRequestLog(request, '/api/staff/[staffToken]/check-in', async () => {
    const limit = await checkRateLimit(request, 'lead');
    if (!limit.success) return rateLimitResponse(limit.reset);
    const { staffToken } = await context.params;
    const staff = await staffForToken(staffToken);
    if (!staff || !staffAccessIsActive(staff)) {
      return NextResponse.json({ error: 'Staff access link is invalid or expired' }, { status: 404 });
    }
    const contentType = request.headers.get('content-type') || '';
    let visitorId = '';
    let visitorToken = '';
    let source: 'BADGE_SCAN' | 'SEARCH' = 'BADGE_SCAN';
    if (contentType.includes('application/json')) {
      const body = await request.json().catch(() => ({}));
      visitorId = String(body.visitorId || '');
      visitorToken = String(body.visitorToken || '');
      source = body.source === 'SEARCH' ? 'SEARCH' : 'BADGE_SCAN';
    } else {
      const form = await request.formData();
      visitorId = safeString(form.get('visitorId'));
      visitorToken = safeString(form.get('visitorToken'));
      source = safeString(form.get('source')) === 'SEARCH' ? 'SEARCH' : 'BADGE_SCAN';
    }
    const visitor = visitorId
      ? await prisma.visitor.findUnique({ where: { id: visitorId } })
      : await prisma.visitor.findUnique({ where: { badgeToken: visitorToken } });
    if (!visitor || visitor.eventId !== staff.eventId) {
      return NextResponse.json({ error: 'Visitor badge does not belong to this event' }, { status: 400 });
    }
    const existing = await prisma.checkIn.findUnique({
      where: { eventId_visitorId: { eventId: staff.eventId, visitorId: visitor.id } }
    });
    if (!existing) {
      await prisma.checkIn.create({
        data: { eventId: staff.eventId, visitorId: visitor.id, staffId: staff.id, source }
      });
    }
    if (!contentType.includes('application/json')) {
      return NextResponse.redirect(new URL(`/staff/${staffToken}/check-in?checked=${visitor.id}`, request.url), { status: 303 });
    }
    return NextResponse.json({ ok: true, alreadyCheckedIn: Boolean(existing), visitorName: visitor.name });
  });
}
