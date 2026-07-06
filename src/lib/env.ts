export const env = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  authSecret: process.env.AUTH_SECRET || 'dev-secret-change-me',
  adminEmail: process.env.ADMIN_EMAIL || 'viisesh@bigdoor.ai',
  turnstileSecret: process.env.TURNSTILE_SECRET_KEY || '',
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '',
  resendApiKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Bigdoor Ai Labs <expo@bigdoor.ai>',
  supportEmail: process.env.SUPPORT_EMAIL || 'viisesh@bigdoor.ai',
  enableEmails: process.env.ENABLE_EMAILS !== 'false',
  enableGoogleSheets: process.env.ENABLE_GOOGLE_SHEETS !== 'false'
};
