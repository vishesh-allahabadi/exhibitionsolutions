import { notFound, redirect } from 'next/navigation';
import { ButtonLink } from '@/components/Button';
import { Card, CardHeader } from '@/components/Card';
import { DashboardShell } from '@/components/Shell';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function BillingSuccessPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  return (
    <DashboardShell title="Checkout completed" subtitle="Stripe is confirming the event entitlement.">
      <Card>
        <CardHeader eyebrow="Payment received" title="Return to billing status" description="The signed Stripe webhook updates the final entitlement. Refresh the billing page if confirmation is still pending." />
        <ButtonLink href={`/organiser/events/${eventId}/billing`}>View billing status</ButtonLink>
      </Card>
    </DashboardShell>
  );
}
