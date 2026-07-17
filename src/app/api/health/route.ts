import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { env, productionConfigIssues } from '@/lib/env';

export async function GET() {
  const issues = productionConfigIssues();
  let database = 'ok';

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = 'unavailable';
    issues.push('Database connection failed');
  }

  const ready = issues.length === 0;
  return NextResponse.json(
    {
      status: ready ? 'ready' : 'blocked',
      database,
      email: env.enableEmails ? 'enabled' : 'disabled',
      googleSheets: env.enableGoogleSheets ? 'enabled' : 'disabled',
      rateLimiting: env.upstashRedisRestUrl && env.upstashRedisRestToken ? 'configured' : 'disabled-in-development',
      billing: env.enableBilling ? env.billingEnforcementMode : 'disabled',
      outboundWebhooks: env.enableOutboundWebhooks ? 'enabled' : 'disabled',
      postEventJobs: env.enablePostEventJobs ? 'enabled' : 'disabled',
      captcha: env.turnstileSecret ? 'configured' : 'disabled-in-development',
      issues
    },
    { status: ready ? 200 : 503 }
  );
}
