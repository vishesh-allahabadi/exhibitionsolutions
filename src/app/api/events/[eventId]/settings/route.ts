import { NextResponse } from 'next/server';
import { currentOrganiser } from '@/lib/auth';
import { organiserCanAccessEvent } from '@/lib/access';
import { prisma } from '@/lib/prisma';
import { eventSettingsSchema } from '@/lib/validation';
import { eventPublishDecision } from '@/lib/billing';
import { deliverOutboxEvent, outboxCreateData } from '@/lib/outbox';
import { logEvent } from '@/lib/telemetry';

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });

  const { eventId } = await context.params;
  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { entitlement: true } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const form = await request.formData();
  const parsed = eventSettingsSchema.safeParse({
    status: form.get('status'),
    visitorFormEnabled: form.get('visitorFormEnabled') === 'on',
    exhibitorFormEnabled: form.get('exhibitorFormEnabled') === 'on'
  });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  if (parsed.data.status === 'LIVE' && event.status !== 'LIVE') {
    const decision = eventPublishDecision({
      entitlementStatus: event.entitlement?.status,
      organiserRole: organiser.role
    });
    if (!decision.allowed) {
      return NextResponse.redirect(new URL(`/organiser/events/${event.id}/billing?required=1`, request.url), { status: 303 });
    }
    if (decision.shadowBlocked) {
      logEvent('warn', 'billing.publish_shadow_block', { eventId: event.id, entitlement: event.entitlement?.status || 'missing' });
    }
  }

  let completedOutboxId: string | null = null;
  await prisma.$transaction(async (tx) => {
    await tx.event.update({ where: { id: event.id }, data: parsed.data });
    if (parsed.data.status === 'COMPLETED' && event.status !== 'COMPLETED') {
      const outbox = await tx.outboxEvent.create({
        data: outboxCreateData(event.id, 'event.completed', {
          eventId: event.id,
          completedAt: new Date().toISOString()
        })
      });
      completedOutboxId = outbox.id;
    }
  });
  if (completedOutboxId) await deliverOutboxEvent(completedOutboxId);
  return NextResponse.redirect(new URL(`/organiser/events/${event.id}`, request.url), { status: 303 });
}
