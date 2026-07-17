import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { visitorSchema } from '@/lib/validation';
import { createVisitorSession } from '@/lib/auth';
import { randomToken } from '@/lib/tokens';
import { verifyTurnstile } from '@/lib/captcha';
import { eventAcceptsVisitors } from '@/lib/access';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';
import { recordDuplicateConflict, visitorIdentityMatch } from '@/lib/identity';
import { deliverOutboxEvent, outboxCreateData } from '@/lib/outbox';

export async function POST(request: Request) {
  return withRequestLog(request, '/api/visitors/register', async () => {
  const limit = await checkRateLimit(request, 'registration');
  if (!limit.success) return rateLimitResponse(limit.reset);
  const form = await request.formData();
  const captcha = await verifyTurnstile(typeof form.get('cf-turnstile-response') === 'string' ? String(form.get('cf-turnstile-response')) : null);
  if (!captcha.ok) return NextResponse.json({ error: captcha.error || 'Captcha failed' }, { status: 400 });

  const parsed = visitorSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const event = await prisma.event.findUnique({ where: { id: parsed.data.eventId } });
  if (!event || event.slug !== parsed.data.eventSlug || !eventAcceptsVisitors(event)) {
    return NextResponse.json({ error: 'Visitor registration is not available for this event' }, { status: 404 });
  }

  const identity = await visitorIdentityMatch(event.id, parsed.data.phone, parsed.data.email);
  if (identity.kind === 'conflict') {
    await recordDuplicateConflict({
      eventId: event.id,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      primaryVisitorId: identity.primaryVisitor?.id,
      conflictingVisitorId: identity.conflictingVisitor?.id,
      matchFields: identity.matchFields
    });
    return NextResponse.json({ error: 'Registration details conflict with an existing visitor. Event support has been notified.' }, { status: 409 });
  }

  let outboxEventId: string | null = null;
  const visitor = await prisma.$transaction(async (tx) => {
    if (identity.kind === 'same') {
      return tx.visitor.update({
        where: { id: identity.visitor.id },
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          normalizedEmail: identity.normalizedEmail,
          normalizedPhone: identity.normalizedPhone,
          company: parsed.data.company,
          designation: parsed.data.designation,
          city: parsed.data.city,
          interestCategory: parsed.data.interestCategory,
          consentAccepted: true
        }
      });
    }
    const created = await tx.visitor.create({
      data: {
        eventId: parsed.data.eventId,
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email.toLowerCase(),
        normalizedEmail: identity.normalizedEmail,
        normalizedPhone: identity.normalizedPhone,
        company: parsed.data.company,
        designation: parsed.data.designation,
        city: parsed.data.city,
        interestCategory: parsed.data.interestCategory,
        consentAccepted: true,
        badgeToken: randomToken('badge')
      }
    });
    const outbox = await tx.outboxEvent.create({
      data: outboxCreateData(event.id, 'visitor.registered', {
        eventId: event.id,
        visitorId: created.id,
        source: created.source
      })
    });
    outboxEventId = outbox.id;
    return created;
  });

  await createVisitorSession(visitor.id, event.id, event.slug);
  if (outboxEventId) await deliverOutboxEvent(outboxEventId);
  return NextResponse.redirect(new URL(`/v/${visitor.badgeToken}`, request.url), { status: 303 });
  });
}
