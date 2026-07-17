import { describe, expect, it } from 'vitest';
import { normalizeEmail, normalizePhone } from '../identity';

describe('visitor identity normalization', () => {
  it('normalizes email case and surrounding whitespace', () => {
    expect(normalizeEmail('  Person@Example.COM ')).toBe('person@example.com');
  });

  it('normalizes phone formatting to digits', () => {
    expect(normalizePhone('+91 (98765) 43210')).toBe('919876543210');
  });
});
