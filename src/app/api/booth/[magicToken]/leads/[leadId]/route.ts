import { NextResponse } from 'next/server';
import { boothDashboardIsActive } from '@/lib/access';
import { boothIdForMagicToken } from '@/lib/booth-access';
import { parseLeadStage } from '@/lib/lead-workflow';
import { prisma } from '@/lib/prisma';
import { safeString } from '@/lib/strings';
import { withRequestLog } from '@/lib/telemetry';
import { deliverOutboxEvent, outboxCreateData } from '@/lib/outbox';

export async function POST(request: Request, context: { params: Promise<{ magicToken: string; leadId: string }> }) {
  return withRequestLog(request, '/api/booth/[magicToken]/leads/[leadId]', async () => {
    const { magicToken, leadId } = await context.params;
    const boothId = await boothIdForMagicToken(magicToken);
    const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId } }) : null;
    if (!booth || !boothDashboardIsActive(booth)) {
      return NextResponse.json({ error: 'Booth dashboard link is invalid or expired' }, { status: 404 });
    }
    const lead = await prisma.lead.findFirst({ where: { id: leadId, boothId: booth.id } });
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    const form = await request.formData();
    const stage = parseLeadStage(safeString(form.get('stage')));
    const note = safeString(form.get('note'));
    const nextFollowUp = safeString(form.get('nextFollowUpAt'));
    if (!stage) return NextResponse.json({ error: 'Invalid lead stage' }, { status: 400 });
    if (note.length > 2000) return NextResponse.json({ error: 'Note is too long' }, { status: 400 });
    let outboxEventId = '';
    await prisma.$transaction(async (tx) => {
      await tx.lead.update({
        where: { id: lead.id },
        data: {
          stage,
          nextFollowUpAt: nextFollowUp ? new Date(nextFollowUp) : null,
          lastInteractionAt: new Date()
        }
      });
      if (note) await tx.leadNote.create({ data: { leadId: lead.id, body: note } });
      const outbox = await tx.outboxEvent.create({
        data: outboxCreateData(lead.eventId, 'lead.updated', {
          eventId: lead.eventId,
          leadId: lead.id,
          boothId: lead.boothId,
          visitorId: lead.visitorId,
          stage
        })
      });
      outboxEventId = outbox.id;
    });
    await deliverOutboxEvent(outboxEventId);
    return NextResponse.redirect(new URL(`/booth/${magicToken}?updated=${lead.id}`, request.url), { status: 303 });
  });
}
