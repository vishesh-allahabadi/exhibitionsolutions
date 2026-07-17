import { NextResponse } from 'next/server';
import { currentOrganiser } from '@/lib/auth';
import { organiserCanAccessEvent } from '@/lib/access';
import { prisma } from '@/lib/prisma';
import { eventSettingsSchema } from '@/lib/validation';

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });

  const { eventId } = await context.params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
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

  await prisma.event.update({ where: { id: event.id }, data: parsed.data });
  return NextResponse.redirect(new URL(`/organiser/events/${event.id}`, request.url), { status: 303 });
}
