import { env } from './env';

export async function verifyTurnstile(token: string | null, ip?: string | null) {
  if (!env.turnstileSecret) {
    return env.isProduction
      ? { ok: false, skipped: false, error: 'Captcha is not configured' }
      : { ok: true, skipped: true };
  }
  if (!token) return { ok: false, skipped: false, error: 'Captcha token missing' };

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      secret: env.turnstileSecret,
      response: token,
      ...(ip ? { remoteip: ip } : {})
    })
  });

  const data = (await response.json()) as { success?: boolean; 'error-codes'?: string[] };
  return { ok: Boolean(data.success), skipped: false, error: data['error-codes']?.join(', ') };
}
