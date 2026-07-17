import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function BillingReceiptPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: { entitlement: true }
  });
  if (!event || !organiserCanAccessEvent(event, organiser.id) || !event.entitlement) notFound();
  const entitlement = event.entitlement;
  const amount = entitlement.amount != null && entitlement.currency
    ? new Intl.NumberFormat('en', { style: 'currency', currency: entitlement.currency.toUpperCase() }).format(entitlement.amount / 100)
    : '-';
  return (
    <DashboardShell title="Payment receipt" subtitle={event.name}>
      <Card>
        <CardHeader eyebrow="Event entitlement" title={entitlement.status} description="Operational receipt for the one-time event entitlement. Stripe remains the payment system of record." />
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Amount</dt><dd className="font-semibold">{amount}</dd></div>
          <div><dt className="text-slate-500">Paid at</dt><dd className="font-semibold">{entitlement.paidAt ? formatDateTime(entitlement.paidAt) : '-'}</dd></div>
          <div><dt className="text-slate-500">Checkout session</dt><dd className="break-all font-mono text-xs">{entitlement.checkoutSessionId || '-'}</dd></div>
          <div><dt className="text-slate-500">Payment intent</dt><dd className="break-all font-mono text-xs">{entitlement.paymentIntentId || '-'}</dd></div>
        </dl>
      </Card>
    </DashboardShell>
  );
}
