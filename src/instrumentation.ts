import { productionConfigIssues } from './lib/env';
import { logEvent } from './lib/telemetry';

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const issues = productionConfigIssues();
  logEvent(issues.length ? 'warn' : 'info', 'application.started', {
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'development',
    configurationReady: issues.length === 0,
    configurationIssueCount: issues.length
  });
}
