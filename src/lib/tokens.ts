import crypto from 'node:crypto';

export function randomToken(prefix = '') {
  const token = crypto.randomBytes(18).toString('base64url');
  return prefix ? `${prefix}_${token}` : token;
}

export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
