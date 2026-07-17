import { NextResponse } from 'next/server';
import { auditAdminAction, grantSupportAccess } from '@/lib/admin';
import { currentAdmin } from '@/lib/auth';
import { rotateBoothAccess } from '@/lib/booths';
import { retryEmailLog } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { syncLeadToSheet } from '@/lib/sheets';
import { safeString } from '@/lib/strings';
import { addDays } from '@/lib/tokens';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  return withRequestLog(request, '/api/admin/events/[eventId]/actions', async () => {
    const admin = await currentAdmin();
    if (!admin) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    const { eventId } = await context.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    const form = await request.formData();
    const action = safeString(form.get('action'));
    const reason = safeString(form.get('reason'));
    const targetId = safeString(form.get('targetId'));
    if (reason.length < 10) return NextResponse.json({ error: 'A specific support reason is required' }, { status: 400 });

    if (action === 'extend_access') {
      const base = event.organiserAccessExpiresAt && event.organiserAccessExpiresAt > new Date()
        ? event.organiserAccessExpiresAt
        : new Date();
      await prisma.event.update({
        where: { id: event.id },
        data: { organiserAccessExpiresAt: addDays(base, 45) }
      });
    } else if (action === 'archive_event') {
      await prisma.event.update({
        where: { id: event.id },
        data: { status: 'ARCHIVED', visitorFormEnabled: false, exhibitorFormEnabled: false }
      });
    } else if (action === 'waive_billing') {
      await prisma.eventEntitlement.upsert({
        where: { eventId: event.id },
        update: { status: 'WAIVED', reviewRequiredAt: null },
        create: { eventId: event.id, status: 'WAIVED', provider: 'admin' }
      });
    } else if (action === 'grant_support') {
      await grantSupportAccess(admin.id, event.id, reason);
      return NextResponse.redirect(new URL(`/admin/events/${event.id}`, request.url), { status: 303 });
    } else if (action === 'rotate_booth') {
      const booth = await prisma.booth.findFirst({ where: { id: targetId, eventId: event.id } });
      if (!booth) return NextResponse.json({ error: 'Booth not found' }, { status: 404 });
      await rotateBoothAccess(booth.id);
    } else if (action === 'retry_email') {
      await retryEmailLog(targetId);
    } else if (action === 'retry_sheet') {
      const lead = await prisma.lead.findFirst({ where: { id: targetId, eventId: event.id } });
      if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
      await syncLeadToSheet(lead.id);
    } else {
      return NextResponse.json({ error: 'Unsupported admin action' }, { status: 400 });
    }

    await auditAdminAction({
      adminId: admin.id,
      eventId: event.id,
      action: `admin.${action}`,
      reason,
      targetType: targetId ? 'Record' : 'Event',
      targetId: targetId || event.id
    });
    return NextResponse.redirect(new URL(`/admin/events/${event.id}`, request.url), { status: 303 });
  });
}
