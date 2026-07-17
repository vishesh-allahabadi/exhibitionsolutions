import { NextResponse } from 'next/server';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { buildVisitorBadgePdf } from '@/lib/badges';
import { prisma } from '@/lib/prisma';
import { withRequestLog } from '@/lib/telemetry';

export async function GET(request: Request, context: { params: Promise<{ eventId: string }> }) {
  return withRequestLog(request, '/api/exports/event/[eventId]/badges', async () => {
    const organiser = await currentOrganiser();
    if (!organiser) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
    const { eventId } = await context.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !organiserCanAccessEvent(event, organiser.id)) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    const visitorId = new URL(request.url).searchParams.get('visitorId') || undefined;
    const pdf = await buildVisitorBadgePdf(event.id, visitorId);
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `attachment; filename="${event.slug}-${visitorId ? 'visitor-badge' : 'badge-pack'}.pdf"`
      }
    });
  });
}
