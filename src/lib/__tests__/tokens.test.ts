import { describe, expect, it } from 'vitest';
import { addDays, hashToken, randomToken } from '../tokens';

describe('token helpers', () => {
  it('creates prefixed, non-repeating tokens', () => {
    const first = randomToken('magic');
    const second = randomToken('magic');
    expect(first).toMatch(/^magic_/);
    expect(second).not.toBe(first);
  });

  it('hashes tokens deterministically without returning the source', () => {
    const hash = hashToken('secret-token');
    expect(hash).toBe(hashToken('secret-token'));
    expect(hash).not.toContain('secret-token');
    expect(hash).toHaveLength(64);
  });

  it('adds whole calendar days', () => {
    expect(addDays(new Date('2026-07-17T00:00:00.000Z'), 2).toISOString())
      .toBe('2026-07-19T00:00:00.000Z');
  });
});
