import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function DuplicateReviewsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const reviews = await prisma.duplicateReview.findMany({
    where: { eventId: event.id },
    include: { primaryVisitor: true, conflictingVisitor: true },
    orderBy: { createdAt: 'desc' }
  });
  return (
    <DashboardShell title="Duplicate visitor review" subtitle={event.name}>
      <Card>
        <CardHeader eyebrow="Identity conflicts" title="Review ambiguous registrations" description="Contact details remain masked. Merging is available only when two existing visitor records are linked." />
        <DataTable headers={['Candidate', 'Existing matches', 'Signals', 'Status', 'Time', 'Actions']} rows={reviews.map((review) => [
          `${review.candidateName || 'Unknown'} · phone ••••${review.candidatePhoneLast4 || '----'} · @${review.candidateEmailDomain || 'unknown'}`,
          [review.primaryVisitor?.name, review.conflictingVisitor?.name].filter(Boolean).join(' / ') || 'No linked record',
          JSON.stringify(review.matchFields),
          review.status,
          formatDateTime(review.createdAt),
          review.status === 'OPEN' ? <div key={review.id} className="flex flex-wrap gap-2">
            {review.primaryVisitorId && review.conflictingVisitorId ? <form action={`/api/events/${event.id}/duplicates/${review.id}`} method="post"><input type="hidden" name="action" value="merge" /><Button>Merge records</Button></form> : null}
            <form action={`/api/events/${event.id}/duplicates/${review.id}`} method="post"><input type="hidden" name="action" value="dismiss" /><Button>Dismiss</Button></form>
          </div> : review.resolution || '-'
        ])} />
      </Card>
    </DashboardShell>
  );
}
