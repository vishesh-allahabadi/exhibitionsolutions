import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { visitorSchema } from '@/lib/validation';
import { createVisitorSession } from '@/lib/auth';
import { randomToken } from '@/lib/tokens';
import { verifyTurnstile } from '@/lib/captcha';
import { eventAcceptsVisitors } from '@/lib/access';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';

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

  const visitor = await prisma.visitor.upsert({
    where: { eventId_phone: { eventId: parsed.data.eventId, phone: parsed.data.phone } },
    update: {
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      company: parsed.data.company,
      designation: parsed.data.designation,
      city: parsed.data.city,
      interestCategory: parsed.data.interestCategory,
      consentAccepted: true
    },
    create: {
      eventId: parsed.data.eventId,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email.toLowerCase(),
      company: parsed.data.company,
      designation: parsed.data.designation,
      city: parsed.data.city,
      interestCategory: parsed.data.interestCategory,
      consentAccepted: true,
      badgeToken: randomToken('badge')
    }
  });

  await createVisitorSession(visitor.id, event.id, event.slug);
  return NextResponse.redirect(new URL(`/v/${visitor.badgeToken}`, request.url), { status: 303 });
  });
}
