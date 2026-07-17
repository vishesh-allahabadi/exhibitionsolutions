const isProduction = process.env.NODE_ENV === 'production';
const billingEnforcementMode = process.env.BILLING_ENFORCEMENT_MODE || 'off';

export const env = {
  isProduction,
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  authSecret: process.env.AUTH_SECRET || 'dev-secret-change-me',
  adminEmail: process.env.ADMIN_EMAIL || 'viisesh@bigdoor.ai',
  turnstileSecret: process.env.TURNSTILE_SECRET_KEY || '',
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '',
  resendApiKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Bigdoor Ai Labs <expo@bigdoor.ai>',
  supportEmail: process.env.SUPPORT_EMAIL || 'viisesh@bigdoor.ai',
  googleServiceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '',
  googleServiceAccountPrivateKey: (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  googleDriveParentFolderId: process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID || '',
  enableEmails: process.env.ENABLE_EMAILS === 'true',
  enableGoogleSheets: process.env.ENABLE_GOOGLE_SHEETS === 'true',
  upstashRedisRestUrl: process.env.UPSTASH_REDIS_REST_URL || '',
  upstashRedisRestToken: process.env.UPSTASH_REDIS_REST_TOKEN || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  stripeEventPassPriceId: process.env.STRIPE_EVENT_PASS_PRICE_ID || '',
  integrationEncryptionKey: process.env.INTEGRATION_ENCRYPTION_KEY || '',
  cronSecret: process.env.CRON_SECRET || '',
  billingEnforcementMode,
  enableBilling: process.env.ENABLE_BILLING === 'true',
  enableOutboundWebhooks: process.env.ENABLE_OUTBOUND_WEBHOOKS === 'true',
  enablePostEventJobs: process.env.ENABLE_POST_EVENT_JOBS === 'true'
};

export function productionConfigIssues() {
  if (!env.isProduction) return [];

  const issues: string[] = [];
  if (!env.appUrl.startsWith('https://')) issues.push('NEXT_PUBLIC_APP_URL must use HTTPS');
  if (!process.env.DATABASE_URL) issues.push('DATABASE_URL is required');
  if (env.authSecret.length < 32 || env.authSecret === 'dev-secret-change-me') issues.push('AUTH_SECRET must be at least 32 characters');
  if (!env.turnstileSiteKey || !env.turnstileSecret) issues.push('Cloudflare Turnstile keys are required');
  if (!env.upstashRedisRestUrl || !env.upstashRedisRestToken) issues.push('Upstash Redis credentials are required');
  if (env.enableEmails && !env.resendApiKey) issues.push('RESEND_API_KEY is required when ENABLE_EMAILS=true');
  if (env.enableGoogleSheets && (!env.googleServiceAccountEmail || !env.googleServiceAccountPrivateKey)) {
    issues.push('Google service account credentials are required when ENABLE_GOOGLE_SHEETS=true');
  }
  if (!['off', 'shadow', 'enforced'].includes(env.billingEnforcementMode)) {
    issues.push('BILLING_ENFORCEMENT_MODE must be off, shadow, or enforced');
  }
  if ((env.enableBilling || env.billingEnforcementMode !== 'off')
    && (!env.stripeSecretKey || !env.stripeWebhookSecret || !env.stripeEventPassPriceId)) {
    issues.push('Stripe credentials and event pass Price ID are required when billing is enabled');
  }
  if ((env.enableOutboundWebhooks || env.enablePostEventJobs) && !env.cronSecret) {
    issues.push('CRON_SECRET is required for background delivery jobs');
  }
  if (env.enableOutboundWebhooks && env.integrationEncryptionKey.length < 32) {
    issues.push('INTEGRATION_ENCRYPTION_KEY must be at least 32 characters');
  }
  return issues;
}
