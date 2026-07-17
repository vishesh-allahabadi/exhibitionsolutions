import { NextResponse } from 'next/server';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { eventSchema } from '@/lib/validation';
import { slugify } from '@/lib/strings';
import { addDays } from '@/lib/tokens';

export async function POST(request: Request) {
  const organiser = await currentOrganiser();
  if (!organiser) return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });

  const form = await request.formData();
  const parsed = eventSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const baseSlug = slugify(parsed.data.name);
  let slug = baseSlug;
  let counter = 1;
  while (await prisma.event.findUnique({ where: { slug } })) {
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }

  const event = await prisma.$transaction(async (tx) => {
    const created = await tx.event.create({
      data: {
        organiserId: organiser.id,
        name: parsed.data.name,
        slug,
        venue: parsed.data.venue,
        city: parsed.data.city,
        startDate: new Date(parsed.data.startDate),
        endDate: new Date(parsed.data.endDate),
        organiserLogoUrl: parsed.data.organiserLogoUrl || null,
        eventLogoUrl: parsed.data.eventLogoUrl || null,
        brandColor: parsed.data.brandColor || '#111827',
        contactEmail: parsed.data.contactEmail || organiser.email,
        contactPhone: parsed.data.contactPhone || organiser.phone,
        consentText: parsed.data.consentText,
        organiserAccessExpiresAt: addDays(new Date(parsed.data.endDate), 45)
      }
    });
    await tx.eventEntitlement.create({ data: { eventId: created.id, status: 'PENDING' } });
    return created;
  });

  return NextResponse.redirect(new URL(`/organiser/events/${event.id}`, request.url), { status: 303 });
}
