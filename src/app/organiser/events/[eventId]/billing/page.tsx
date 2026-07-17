import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Button, ButtonLink } from '@/components/Button';
import { Card, CardHeader } from '@/components/Card';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { configuredEventPrice, formatStripePrice, paidEntitlement } from '@/lib/billing';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function EventBillingPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { entitlement: true }
  });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const price = await configuredEventPrice().catch(() => null);
  const displayPrice = formatStripePrice(price);
  const entitled = paidEntitlement(event.entitlement?.status) || organiser.role === 'ADMIN';

  return (
    <DashboardShell title="Event billing" subtitle={event.name}>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader eyebrow="One-time event package" title={displayPrice || '[Stripe Price ID not active]'} description="The amount and currency come directly from the configured Stripe Price ID." />
          <p className="text-sm text-slate-600">Billing mode: <strong>{env.billingEnforcementMode}</strong></p>
          {!entitled ? (
            <form action={`/api/billing/events/${event.id}/checkout`} method="post" className="mt-6">
              <Button disabled={!env.enableBilling}>Continue to Stripe Checkout</Button>
            </form>
          ) : <p className="mt-6 text-sm font-semibold text-emerald-700">This event can be published live.</p>}
          {!env.enableBilling ? <p className="mt-4 text-xs text-slate-500">Checkout remains disabled until Stripe credentials and the approved Price ID are configured.</p> : null}
        </Card>
        <Card>
          <CardHeader eyebrow="Entitlement" title={event.entitlement?.status || 'PENDING'} description="Refunds and disputes create an admin review state but do not automatically stop an event already in progress." />
          <div className="space-y-2 text-sm text-slate-600">
            <p>Paid: {event.entitlement?.paidAt ? formatDateTime(event.entitlement.paidAt) : '-'}</p>
            <p>Review required: {event.entitlement?.reviewRequiredAt ? formatDateTime(event.entitlement.reviewRequiredAt) : 'No'}</p>
          </div>
          {event.entitlement ? <div className="mt-6"><ButtonLink href={`/organiser/events/${event.id}/billing/receipt`} variant="secondary">View payment receipt</ButtonLink></div> : null}
        </Card>
      </div>
    </DashboardShell>
  );
}
