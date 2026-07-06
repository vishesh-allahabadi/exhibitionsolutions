import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { exhibitorSchema } from '@/lib/validation';
import { verifyTurnstile } from '@/lib/captcha';
import { randomToken } from '@/lib/tokens';

export async function POST(request: Request) {
  const form = await request.formData();
  const captcha = await verifyTurnstile(typeof form.get('cf-turnstile-response') === 'string' ? String(form.get('cf-turnstile-response')) : null);
  if (!captcha.ok) return NextResponse.json({ error: captcha.error || 'Captcha failed' }, { status: 400 });

  const parsed = exhibitorSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  await prisma.booth.create({
    data: {
      eventId: parsed.data.eventId,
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
      magicAccessToken: randomToken('magic'),
      status: 'PENDING_APPROVAL'
    }
  });

  return NextResponse.redirect(new URL(`/e/${parsed.data.eventSlug}/exhibitor-register?submitted=1`, request.url), { status: 303 });
}
