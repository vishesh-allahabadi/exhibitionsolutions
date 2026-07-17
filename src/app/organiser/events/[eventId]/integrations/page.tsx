import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { WebhookManager } from '@/components/WebhookManager';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function EventIntegrationsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      webhookEndpoints: {
        orderBy: { createdAt: 'desc' },
        include: { deliveries: { orderBy: { createdAt: 'desc' }, take: 20 } }
      }
    }
  });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const deliveries = event.webhookEndpoints.flatMap((endpoint) =>
    endpoint.deliveries.map((delivery) => ({ ...delivery, endpointName: endpoint.name }))
  ).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 50);

  return (
    <DashboardShell title="Webhook integrations" subtitle={event.name}>
      <Card>
        <CardHeader eyebrow="Signed event delivery" title="Outbound webhook endpoints" description="Payloads use HMAC-SHA256 signatures. Secrets are encrypted at rest and shown only when created or rotated." />
        <WebhookManager eventId={event.id} initialEndpoints={event.webhookEndpoints.map(({ id, name, url, secretLast4, enabled }) => ({ id, name, url, secretLast4, enabled }))} />
      </Card>
      <div className="mt-6">
        <Card>
          <CardHeader eyebrow="Delivery history" title="Recent attempts" description="Failures retry with exponential backoff for up to eight attempts within 24 hours." />
          <DataTable headers={['Endpoint', 'Status', 'Attempt', 'HTTP', 'Next attempt', 'Created']} rows={deliveries.map((delivery) => [
            delivery.endpointName,
            delivery.status,
            delivery.attempt,
            delivery.httpStatus || '-',
            delivery.nextAttemptAt ? formatDateTime(delivery.nextAttemptAt) : '-',
            formatDateTime(delivery.createdAt)
          ])} />
        </Card>
      </div>
    </DashboardShell>
  );
}
