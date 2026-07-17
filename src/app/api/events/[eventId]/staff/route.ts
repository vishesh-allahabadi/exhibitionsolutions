import { NextResponse } from 'next/server';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { safeString } from '@/lib/strings';
import { issueStaffAccess, rotateStaffAccess } from '@/lib/staff';
import { addDays } from '@/lib/tokens';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  return withRequestLog(request, '/api/events/[eventId]/staff', async () => {
    const organiser = await currentOrganiser();
    if (!organiser) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
    const { eventId } = await context.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !organiserCanAccessEvent(event, organiser.id)) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    const form = await request.formData();
    const action = safeString(form.get('action'));
    if (action === 'revoke') {
      const staffId = safeString(form.get('staffId'));
      await prisma.eventStaff.updateMany({ where: { id: staffId, eventId: event.id }, data: { revokedAt: new Date() } });
      return NextResponse.redirect(new URL(`/organiser/events/${event.id}/staff`, request.url), { status: 303 });
    }
    if (action === 'rotate') {
      const staffId = safeString(form.get('staffId'));
      const existing = await prisma.eventStaff.findFirst({ where: { id: staffId, eventId: event.id } });
      if (!existing) return NextResponse.json({ error: 'Staff link not found' }, { status: 404 });
      const { token } = await rotateStaffAccess(existing.id, event.id);
      return NextResponse.redirect(new URL(`/organiser/events/${event.id}/staff?token=${encodeURIComponent(token)}`, request.url), { status: 303 });
    }
    const name = safeString(form.get('name'));
    const role = safeString(form.get('role')) === 'OPS' ? 'OPS' : 'CHECK_IN';
    if (name.length < 2) return NextResponse.json({ error: 'Staff name is required' }, { status: 400 });
    const { token } = await issueStaffAccess({
      eventId: event.id,
      name,
      role,
      expiresAt: addDays(event.endDate, 1)
    });
    return NextResponse.redirect(new URL(`/organiser/events/${event.id}/staff?token=${encodeURIComponent(token)}`, request.url), { status: 303 });
  });
}
