import { NextResponse } from 'next/server';
import { approveBooth } from '@/lib/booths';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { organiserCanAccessEvent } from '@/lib/access';

export async function POST(request: Request, context: { params: Promise<{ boothId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });
  const { boothId } = await context.params;
  const booth = await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } });
  if (!booth || !organiserCanAccessEvent(booth.event, organiser.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  await approveBooth(boothId);
  return NextResponse.redirect(new URL(`/organiser/events/${booth.eventId}`, request.url), { status: 303 });
}
