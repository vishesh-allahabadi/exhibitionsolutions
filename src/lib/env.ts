const isProduction = process.env.NODE_ENV === 'production';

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
  enableGoogleSheets: process.env.ENABLE_GOOGLE_SHEETS === 'true'
};

export function productionConfigIssues() {
  if (!env.isProduction) return [];

  const issues: string[] = [];
  if (!env.appUrl.startsWith('https://')) issues.push('NEXT_PUBLIC_APP_URL must use HTTPS');
  if (!process.env.DATABASE_URL) issues.push('DATABASE_URL is required');
  if (env.authSecret.length < 32 || env.authSecret === 'dev-secret-change-me') issues.push('AUTH_SECRET must be at least 32 characters');
  if (!env.turnstileSiteKey || !env.turnstileSecret) issues.push('Cloudflare Turnstile keys are required');
  if (env.enableEmails && !env.resendApiKey) issues.push('RESEND_API_KEY is required when ENABLE_EMAILS=true');
  if (env.enableGoogleSheets && (!env.googleServiceAccountEmail || !env.googleServiceAccountPrivateKey)) {
    issues.push('Google service account credentials are required when ENABLE_GOOGLE_SHEETS=true');
  }
  return issues;
}
