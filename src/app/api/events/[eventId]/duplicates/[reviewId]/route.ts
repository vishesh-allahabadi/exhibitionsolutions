import { NextResponse } from 'next/server';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { mergeDuplicateReview } from '@/lib/identity';
import { prisma } from '@/lib/prisma';
import { safeString } from '@/lib/strings';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request, context: { params: Promise<{ eventId: string; reviewId: string }> }) {
  return withRequestLog(request, '/api/events/[eventId]/duplicates/[reviewId]', async () => {
    const organiser = await currentOrganiser();
    if (!organiser) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
    const { eventId, reviewId } = await context.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !organiserCanAccessEvent(event, organiser.id)) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    const form = await request.formData();
    const action = safeString(form.get('action'));
    if (action === 'merge') {
      await mergeDuplicateReview(reviewId, event.id);
    } else if (action === 'dismiss') {
      await prisma.duplicateReview.updateMany({
        where: { id: reviewId, eventId: event.id, status: 'OPEN' },
        data: { status: 'DISMISSED', resolution: 'Dismissed by organiser', resolvedAt: new Date() }
      });
    } else {
      return NextResponse.json({ error: 'Unsupported duplicate action' }, { status: 400 });
    }
    return NextResponse.redirect(new URL(`/organiser/events/${event.id}/duplicates`, request.url), { status: 303 });
  });
}
