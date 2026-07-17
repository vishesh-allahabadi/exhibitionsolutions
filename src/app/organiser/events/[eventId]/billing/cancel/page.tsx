import { notFound, redirect } from 'next/navigation';
import { ButtonLink } from '@/components/Button';
import { Card, CardHeader } from '@/components/Card';
import { DashboardShell } from '@/components/Shell';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function BillingCancelPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  return (
    <DashboardShell title="Checkout cancelled" subtitle="No event entitlement was activated.">
      <Card>
        <CardHeader eyebrow="No charge completed" title="Your draft event is still available" description="Return to billing when you are ready to publish the event live." />
        <ButtonLink href={`/organiser/events/${eventId}/billing`}>Return to billing</ButtonLink>
      </Card>
    </DashboardShell>
  );
}
