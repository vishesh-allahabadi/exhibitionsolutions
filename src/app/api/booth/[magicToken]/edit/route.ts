import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { safeString } from '@/lib/strings';

export async function POST(request: Request, context: { params: Promise<{ magicToken: string }> }) {
  const { magicToken } = await context.params;
  const form = await request.formData();
  const booth = await prisma.booth.findUnique({ where: { magicAccessToken: magicToken } });
  if (!booth) return NextResponse.json({ error: 'Invalid booth dashboard link' }, { status: 404 });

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
