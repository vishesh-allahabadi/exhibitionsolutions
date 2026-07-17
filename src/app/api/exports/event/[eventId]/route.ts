import { NextResponse } from 'next/server';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { buildOrganiserAnalyticsWorkbook } from '@/lib/exports';
import { organiserCanAccessEvent } from '@/lib/access';

export async function GET(request: Request, context: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const { eventId } = await context.params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const buffer = await buildOrganiserAnalyticsWorkbook(eventId);
  const body = new Blob([new Uint8Array(buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  return new NextResponse(body, {
    headers: {
      'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition': `attachment; filename="${event.slug}-analytics.xlsx"`
    }
  });
}
