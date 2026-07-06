import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { visitorSchema } from '@/lib/validation';
import { createVisitorSession } from '@/lib/auth';
import { randomToken } from '@/lib/tokens';
import { verifyTurnstile } from '@/lib/captcha';

export async function POST(request: Request) {
  const form = await request.formData();
  const captcha = await verifyTurnstile(typeof form.get('cf-turnstile-response') === 'string' ? String(form.get('cf-turnstile-response')) : null);
  if (!captcha.ok) return NextResponse.json({ error: captcha.error || 'Captcha failed' }, { status: 400 });

  const parsed = visitorSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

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

  await createVisitorSession(visitor.id, parsed.data.eventId, parsed.data.eventSlug);
  return NextResponse.redirect(new URL(`/v/${visitor.badgeToken}`, request.url), { status: 303 });
}
