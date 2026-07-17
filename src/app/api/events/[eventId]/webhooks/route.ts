import { NextResponse } from 'next/server';
import { z } from 'zod';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { env } from '@/lib/env';
import { encryptIntegrationSecret } from '@/lib/integration-crypto';
import { deliverOutboxEvent, outboxCreateData } from '@/lib/outbox';
import { prisma } from '@/lib/prisma';
import { safeString } from '@/lib/strings';
import { randomToken } from '@/lib/tokens';
import { withRequestLog } from '@/lib/telemetry';

const endpointSchema = z.object({
  name: z.string().trim().min(2).max(100),
  url: z.string().url().max(1000)
});

function validEndpointUrl(value: string) {
  const url = new URL(value);
  if (url.username || url.password) return false;
  const hostname = url.hostname.toLowerCase();
  if (env.isProduction && (
    hostname === 'localhost'
    || hostname.endsWith('.local')
    || hostname.endsWith('.internal')
    || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)
    || hostname === '::1'
  )) return false;
  if (env.isProduction) return url.protocol === 'https:';
  return url.protocol === 'https:' || url.protocol === 'http:';
}

function publicEndpoint(endpoint: {
  id: string;
  name: string;
  url: string;
  secretLast4: string;
  enabled: boolean;
}) {
  return {
    id: endpoint.id,
    name: endpoint.name,
    url: endpoint.url,
    secretLast4: endpoint.secretLast4,
    enabled: endpoint.enabled
  };
}

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  return withRequestLog(request, '/api/events/[eventId]/webhooks', async () => {
    const organiser = await currentOrganiser();
    if (!organiser) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
    const { eventId } = await context.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || !organiserCanAccessEvent(event, organiser.id)) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (env.integrationEncryptionKey.length < 32) {
      return NextResponse.json({ error: 'Integration encryption is not configured' }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const action = safeString(body.action);
    const endpointId = safeString(body.endpointId);

    if (action === 'create') {
      const parsed = endpointSchema.safeParse(body);
      if (!parsed.success || !validEndpointUrl(parsed.success ? parsed.data.url : '')) {
        return NextResponse.json({ error: 'A valid webhook name and endpoint URL are required' }, { status: 400 });
      }
      const secret = randomToken('whsec');
      const endpoint = await prisma.webhookEndpoint.create({
        data: {
          eventId: event.id,
          name: parsed.data.name,
          url: parsed.data.url,
          secretCiphertext: encryptIntegrationSecret(secret),
          secretLast4: secret.slice(-4)
        }
      });
      return NextResponse.json({ endpoint: publicEndpoint(endpoint), secret });
    }

    const endpoint = await prisma.webhookEndpoint.findFirst({
      where: { id: endpointId, eventId: event.id }
    });
    if (!endpoint) return NextResponse.json({ error: 'Webhook endpoint not found' }, { status: 404 });

    if (action === 'rotate') {
      const secret = randomToken('whsec');
      const updated = await prisma.webhookEndpoint.update({
        where: { id: endpoint.id },
        data: {
          secretCiphertext: encryptIntegrationSecret(secret),
          secretLast4: secret.slice(-4),
          enabled: true
        }
      });
      return NextResponse.json({ endpoint: publicEndpoint(updated), secret });
    }
    if (action === 'disable') {
      await prisma.webhookEndpoint.update({ where: { id: endpoint.id }, data: { enabled: false } });
      return NextResponse.json({ ok: true });
    }
    if (action === 'test') {
      if (!env.enableOutboundWebhooks) {
        return NextResponse.json({ error: 'Outbound webhook delivery is disabled' }, { status: 503 });
      }
      const outboxEvent = await prisma.outboxEvent.create({
        data: outboxCreateData(event.id, 'webhook.test', {
          message: 'Test delivery from Exhibition Solutions',
          eventName: event.name,
          endpointId: endpoint.id
        })
      });
      await deliverOutboxEvent(outboxEvent.id, endpoint.id);
      return NextResponse.json({ ok: true, outboxEventId: outboxEvent.id });
    }
    return NextResponse.json({ error: 'Unsupported webhook action' }, { status: 400 });
  });
}
