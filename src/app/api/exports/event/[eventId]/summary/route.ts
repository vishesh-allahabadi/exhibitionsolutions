import { NextResponse } from 'next/server';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { buildPostEventSummary } from '@/lib/post-event';
import { prisma } from '@/lib/prisma';
import { withRequestLog } from '@/lib/telemetry';

export async function GET(request: Request, context: { params: Promise<{ eventId: string }> }) {
  return withRequestLog(request, '/api/exports/event/[eventId]/summary', async () => {
    const organiser = await currentOrganiser();
    if (!organiser) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
    const { eventId } = await context.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !organiserCanAccessEvent(event, organiser.id)) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    const summary = await buildPostEventSummary(event.id);
    return new NextResponse(JSON.stringify(summary, null, 2), {
      headers: {
        'content-type': 'application/json',
        'content-disposition': `attachment; filename="${event.slug}-post-event-summary.json"`
      }
    });
  });
}
