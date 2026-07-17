import { NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { processWebhookQueue } from '@/lib/outbox';
import { withRequestLog } from '@/lib/telemetry';

export async function GET(request: Request) {
  return withRequestLog(request, '/api/cron/webhooks', async () => {
    const authorization = request.headers.get('authorization');
    if (!env.cronSecret || authorization !== `Bearer ${env.cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json(await processWebhookQueue());
  });
}
