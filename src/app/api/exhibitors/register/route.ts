import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { exhibitorSchema } from '@/lib/validation';
import { verifyTurnstile } from '@/lib/captcha';
import { randomToken } from '@/lib/tokens';
import { eventAcceptsExhibitors } from '@/lib/access';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request) {
  return withRequestLog(request, '/api/exhibitors/register', async () => {
  const limit = await checkRateLimit(request, 'registration');
  if (!limit.success) return rateLimitResponse(limit.reset);
  const form = await request.formData();
  const captcha = await verifyTurnstile(typeof form.get('cf-turnstile-response') === 'string' ? String(form.get('cf-turnstile-response')) : null);
  if (!captcha.ok) return NextResponse.json({ error: captcha.error || 'Captcha failed' }, { status: 400 });

  const parsed = exhibitorSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const event = await prisma.event.findUnique({ where: { id: parsed.data.eventId } });
  if (!event || event.slug !== parsed.data.eventSlug || !eventAcceptsExhibitors(event)) {
    return NextResponse.json({ error: 'Exhibitor registration is not available for this event' }, { status: 404 });
  }

  await prisma.booth.create({
    data: {
      eventId: event.id,
      boothNumber: parsed.data.boothNumber || null,
      companyName: parsed.data.companyName,
      contactPerson: parsed.data.contactPerson,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      category: parsed.data.category,
      hall: parsed.data.hall || null,
      zone: parsed.data.zone || null,
      catalogUrl: parsed.data.catalogUrl || null,
      website: parsed.data.website || null,
      profileDescription: parsed.data.profileDescription || null,
      logoUrl: parsed.data.logoUrl || null,
      boothQrToken: randomToken('booth'),
      status: 'PENDING_APPROVAL'
    }
  });

  return NextResponse.redirect(new URL(`/e/${event.slug}/exhibitor-register?submitted=1`, request.url), { status: 303 });
  });
}
