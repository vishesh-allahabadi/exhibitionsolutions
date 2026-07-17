import type { Prisma } from '@prisma/client';
import { Prisma as PrismaRuntime } from '@prisma/client';
import { env } from './env';
import { decryptIntegrationSecret, signWebhookPayload } from './integration-crypto';
import { prisma } from './prisma';

export const outboundEventTypes = [
  'visitor.registered',
  'exhibitor.approved',
  'lead.created',
  'lead.updated',
  'event.completed'
] as const;

export type OutboundEventType = typeof outboundEventTypes[number] | 'webhook.test';
export const OUTBOX_SCHEMA_VERSION = '2026-07-17';
const MAX_ATTEMPTS = 8;
const DELIVERY_WINDOW_MS = 24 * 60 * 60 * 1000;

export function outboxCreateData(
  eventId: string,
  type: OutboundEventType,
  payload: Prisma.InputJsonValue,
  now = new Date()
): Prisma.OutboxEventUncheckedCreateInput {
  return {
    eventId,
    type,
    schemaVersion: OUTBOX_SCHEMA_VERSION,
    payload,
    availableAt: now,
    expiresAt: new Date(now.getTime() + DELIVERY_WINDOW_MS)
  };
}

export function webhookDeliveryBody(input: {
  deliveryId: string;
  eventId: string;
  type: string;
  schemaVersion: string;
  createdAt: Date;
  attempt: number;
  payload: Prisma.JsonValue;
}) {
  return JSON.stringify({
    delivery_id: input.deliveryId,
    event_id: input.eventId,
    event: input.type,
    schema_version: input.schemaVersion,
    timestamp: input.createdAt.toISOString(),
    retry_attempt: input.attempt,
    data: input.payload
  });
}

export function retryDelayMs(attempt: number) {
  return Math.min(2 ** Math.max(0, attempt - 1) * 60_000, 6 * 60 * 60 * 1000);
}

export function deliveryWindowExpired(expiresAt: Date, now = new Date()) {
  return expiresAt <= now;
}

export async function queueOutboxEvent(
  eventId: string,
  type: OutboundEventType,
  payload: Prisma.InputJsonValue
) {
  const outboxEvent = await prisma.outboxEvent.create({ data: outboxCreateData(eventId, type, payload) });
  if (env.enableOutboundWebhooks) await deliverOutboxEvent(outboxEvent.id);
  return outboxEvent;
}

async function finalizeOutboxEvent(outboxEventId: string) {
  const event = await prisma.outboxEvent.findUnique({
    where: { id: outboxEventId },
    include: {
      event: {
        include: {
          webhookEndpoints: {
            where: { enabled: true },
            include: { deliveries: { where: { outboxEventId }, orderBy: { attempt: 'desc' }, take: 1 } }
          }
        }
      }
    }
  });
  if (!event) return;
  const targetEndpointId = event.type === 'webhook.test'
    && typeof event.payload === 'object'
    && event.payload
    && !Array.isArray(event.payload)
    && typeof event.payload.endpointId === 'string'
    ? event.payload.endpointId
    : null;
  const endpoints = targetEndpointId
    ? event.event.webhookEndpoints.filter((endpoint) => endpoint.id === targetEndpointId)
    : event.event.webhookEndpoints;
  const terminal = endpoints.every((endpoint) => {
    const status = endpoint.deliveries[0]?.status;
    return status === 'SUCCESS' || status === 'ABANDONED';
  });
  if (terminal) {
    await prisma.outboxEvent.update({ where: { id: event.id }, data: { completedAt: new Date() } });
  }
}

export async function deliverOutboxEvent(outboxEventId: string, endpointId?: string) {
  if (!env.enableOutboundWebhooks) return { skipped: true };
  const outboxEvent = await prisma.outboxEvent.findUnique({
    where: { id: outboxEventId },
    include: {
      event: {
        include: {
          webhookEndpoints: {
            where: { enabled: true, ...(endpointId ? { id: endpointId } : {}) }
          }
        }
      }
    }
  });
  if (!outboxEvent) return { skipped: true };
  const payloadTargetEndpointId = outboxEvent.type === 'webhook.test'
    && typeof outboxEvent.payload === 'object'
    && outboxEvent.payload
    && !Array.isArray(outboxEvent.payload)
    && typeof outboxEvent.payload.endpointId === 'string'
    ? outboxEvent.payload.endpointId
    : undefined;
  const targetEndpointId = endpointId || payloadTargetEndpointId;

  const now = new Date();
  for (const endpoint of outboxEvent.event.webhookEndpoints.filter((candidate) => !targetEndpointId || candidate.id === targetEndpointId)) {
    const latest = await prisma.webhookDelivery.findFirst({
      where: { outboxEventId: outboxEvent.id, endpointId: endpoint.id },
      orderBy: { attempt: 'desc' }
    });
    if (latest?.status === 'SUCCESS' || latest?.status === 'ABANDONED') continue;
    if (latest?.nextAttemptAt && latest.nextAttemptAt > now) continue;
    if (deliveryWindowExpired(outboxEvent.expiresAt, now) || (latest?.attempt || 0) >= MAX_ATTEMPTS) {
      if (latest) {
        await prisma.webhookDelivery.update({
          where: { id: latest.id },
          data: { status: 'ABANDONED', nextAttemptAt: null }
        });
      } else {
        await prisma.webhookDelivery.upsert({
          where: {
            outboxEventId_endpointId_attempt: {
              outboxEventId: outboxEvent.id,
              endpointId: endpoint.id,
              attempt: 1
            }
          },
          create: {
            outboxEventId: outboxEvent.id,
            endpointId: endpoint.id,
            attempt: 1,
            status: 'ABANDONED'
          },
          update: { status: 'ABANDONED', nextAttemptAt: null }
        });
      }
      continue;
    }

    const attempt = (latest?.attempt || 0) + 1;
    let delivery;
    try {
      delivery = await prisma.webhookDelivery.create({
        data: { outboxEventId: outboxEvent.id, endpointId: endpoint.id, attempt }
      });
    } catch (error) {
      if (error instanceof PrismaRuntime.PrismaClientKnownRequestError && error.code === 'P2002') continue;
      throw error;
    }

    const body = webhookDeliveryBody({
      deliveryId: delivery.id,
      eventId: outboxEvent.eventId,
      type: outboxEvent.type,
      schemaVersion: outboxEvent.schemaVersion,
      createdAt: outboxEvent.createdAt,
      attempt,
      payload: outboxEvent.payload
    });

    try {
      const secret = decryptIntegrationSecret(endpoint.secretCiphertext);
      const response = await fetch(endpoint.url, {
        method: 'POST',
        redirect: 'manual',
        signal: AbortSignal.timeout(8_000),
        headers: {
          'content-type': 'application/json',
          'user-agent': 'Bigdoor-Exhibition-Solutions-Webhooks/1.0',
          'x-bigdoor-delivery-id': delivery.id,
          'x-bigdoor-event': outboxEvent.type,
          'x-bigdoor-signature': signWebhookPayload(secret, body)
        },
        body
      });
      const responseSnippet = (await response.text()).slice(0, 500);
      if (response.ok) {
        await prisma.webhookDelivery.update({
          where: { id: delivery.id },
          data: { status: 'SUCCESS', httpStatus: response.status, responseSnippet, deliveredAt: new Date() }
        });
      } else {
        await prisma.webhookDelivery.update({
          where: { id: delivery.id },
          data: {
            status: attempt >= MAX_ATTEMPTS ? 'ABANDONED' : 'FAILED',
            httpStatus: response.status,
            responseSnippet,
            nextAttemptAt: attempt >= MAX_ATTEMPTS ? null : new Date(Date.now() + retryDelayMs(attempt))
          }
        });
      }
    } catch (error) {
      await prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          status: attempt >= MAX_ATTEMPTS ? 'ABANDONED' : 'FAILED',
          error: error instanceof Error ? error.message.slice(0, 500) : 'Webhook delivery failed',
          nextAttemptAt: attempt >= MAX_ATTEMPTS ? null : new Date(Date.now() + retryDelayMs(attempt))
        }
      });
    }
  }

  await finalizeOutboxEvent(outboxEvent.id);
  return { skipped: false };
}

export async function processWebhookQueue() {
  if (!env.enableOutboundWebhooks) return { processed: 0, skipped: true };
  const events = await prisma.outboxEvent.findMany({
    where: {
      completedAt: null,
      availableAt: { lte: new Date() }
    },
    orderBy: { createdAt: 'asc' },
    take: 100
  });
  for (const event of events) await deliverOutboxEvent(event.id);
  return { processed: events.length, skipped: false };
}
