import { describe, expect, it } from 'vitest';
import { parseLeadStage } from '../lead-workflow';
import { staffAccessIsActive } from '../staff';

describe('event operations access', () => {
  const now = new Date('2026-07-17T12:00:00.000Z');

  it('accepts an unrevoked staff link before expiry', () => {
    expect(staffAccessIsActive({
      expiresAt: new Date('2026-07-17T12:00:01.000Z'),
      revokedAt: null
    }, now)).toBe(true);
  });

  it('rejects expired and revoked staff links', () => {
    expect(staffAccessIsActive({
      expiresAt: now,
      revokedAt: null
    }, now)).toBe(false);
    expect(staffAccessIsActive({
      expiresAt: new Date('2026-07-18T12:00:00.000Z'),
      revokedAt: new Date('2026-07-17T11:00:00.000Z')
    }, now)).toBe(false);
  });
});

describe('lead workflow', () => {
  it('accepts every supported lead stage', () => {
    for (const stage of ['NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CLOSED_WON', 'CLOSED_LOST']) {
      expect(parseLeadStage(stage)).toBe(stage);
    }
  });

  it('rejects unknown lead stages', () => {
    expect(parseLeadStage('DELETED')).toBeNull();
    expect(parseLeadStage('')).toBeNull();
  });
});
