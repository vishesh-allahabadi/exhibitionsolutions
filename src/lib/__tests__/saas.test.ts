import { describe, expect, it } from 'vitest';
import { eventPublishDecision, paidEntitlement } from '../billing';
import { signWebhookPayload, verifyWebhookSignature } from '../integration-crypto';
import { deliveryWindowExpired, outboxCreateData, retryDelayMs, webhookDeliveryBody } from '../outbox';

describe('event billing entitlements', () => {
  it('recognizes paid and waived event access', () => {
    expect(paidEntitlement('ACTIVE')).toBe(true);
    expect(paidEntitlement('WAIVED')).toBe(true);
    expect(paidEntitlement('PENDING')).toBe(false);
  });

  it('moves billing from off to shadow to enforced without blocking admins', () => {
    expect(eventPublishDecision({ entitlementStatus: 'PENDING', organiserRole: 'ORGANISER', mode: 'off' }))
      .toEqual({ allowed: true, shadowBlocked: false });
    expect(eventPublishDecision({ entitlementStatus: 'PENDING', organiserRole: 'ORGANISER', mode: 'shadow' }))
      .toEqual({ allowed: true, shadowBlocked: true });
    expect(eventPublishDecision({ entitlementStatus: 'PENDING', organiserRole: 'ORGANISER', mode: 'enforced' }))
      .toEqual({ allowed: false, shadowBlocked: false });
    expect(eventPublishDecision({ entitlementStatus: 'PENDING', organiserRole: 'ADMIN', mode: 'enforced' }).allowed)
      .toBe(true);
  });
});

describe('signed webhook delivery', () => {
  it('signs payloads with HMAC-SHA256 and rejects changed content', () => {
    const body = '{"event":"lead.created"}';
    const signature = signWebhookPayload('test-secret', body);
    expect(signature).toMatch(/^sha256=[a-f0-9]{64}$/);
    expect(verifyWebhookSignature('test-secret', body, signature)).toBe(true);
    expect(verifyWebhookSignature('test-secret', `${body} `, signature)).toBe(false);
  });

  it('builds a versioned delivery envelope with retry metadata', () => {
    const body = webhookDeliveryBody({
      deliveryId: 'delivery_1',
      eventId: 'event_1',
      type: 'lead.updated',
      schemaVersion: '2026-07-17',
      createdAt: new Date('2026-07-17T00:00:00.000Z'),
      attempt: 3,
      payload: { leadId: 'lead_1' }
    });
    expect(JSON.parse(body)).toMatchObject({
      delivery_id: 'delivery_1',
      event: 'lead.updated',
      schema_version: '2026-07-17',
      retry_attempt: 3
    });
  });

  it('backs off exponentially and caps retry delay at six hours', () => {
    expect(retryDelayMs(1)).toBe(60_000);
    expect(retryDelayMs(2)).toBe(120_000);
    expect(retryDelayMs(20)).toBe(6 * 60 * 60 * 1000);
  });

  it('sets a 24-hour outbox delivery window', () => {
    const now = new Date('2026-07-17T00:00:00.000Z');
    const data = outboxCreateData('event_1', 'event.completed', { eventId: 'event_1' }, now);
    expect(data.expiresAt).toEqual(new Date('2026-07-18T00:00:00.000Z'));
  });

  it('ends the delivery window at the 24-hour boundary', () => {
    const expiresAt = new Date('2026-07-18T00:00:00.000Z');
    expect(deliveryWindowExpired(expiresAt, new Date('2026-07-17T23:59:59.999Z'))).toBe(false);
    expect(deliveryWindowExpired(expiresAt, new Date('2026-07-18T00:00:00.000Z'))).toBe(true);
  });
});
