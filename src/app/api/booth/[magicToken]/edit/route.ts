import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { safeString } from '@/lib/strings';
import { boothDashboardIsActive } from '@/lib/access';
import { boothIdForMagicToken } from '@/lib/booth-access';

export async function POST(request: Request, context: { params: Promise<{ magicToken: string }> }) {
  const { magicToken } = await context.params;
  const form = await request.formData();
  const boothId = await boothIdForMagicToken(magicToken);
  const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId } }) : null;
  if (!booth || !boothDashboardIsActive(booth)) {
    return NextResponse.json({ error: 'Booth dashboard link is invalid or expired' }, { status: 404 });
  }

  await prisma.booth.update({
    where: { id: booth.id },
    data: {
      catalogUrl: safeString(form.get('catalogUrl')) || null,
      website: safeString(form.get('website')) || null,
      contactPerson: safeString(form.get('contactPerson')) || booth.contactPerson,
      phone: safeString(form.get('phone')) || booth.phone,
      profileDescription: safeString(form.get('profileDescription')) || null
    }
  });

  return NextResponse.redirect(new URL(`/booth/${magicToken}`, request.url), { status: 303 });
}
