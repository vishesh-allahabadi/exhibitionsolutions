import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { prisma } from '@/lib/prisma';
import { withRequestLog } from '@/lib/telemetry';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  company: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional(),
  useCase: z.string().trim().min(10).max(2000)
});

export async function POST(request: Request) {
  return withRequestLog(request, '/api/demo-request', async () => {
    const limit = await checkRateLimit(request, 'registration');
    if (!limit.success) return rateLimitResponse(limit.reset);
    const form = await request.formData();
    const parsed = schema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    await prisma.demoRequest.create({
      data: {
        ...parsed.data,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone || null
      }
    });
    return NextResponse.redirect(new URL('/demo?submitted=1', request.url), { status: 303 });
  });
}
