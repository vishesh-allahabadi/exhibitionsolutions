import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createOrganiserSession, hashPassword } from '@/lib/auth';
import { organiserSignupSchema } from '@/lib/validation';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request) {
  return withRequestLog(request, '/api/auth/organiser-signup', async () => {
  const limit = await checkRateLimit(request, 'signup');
  if (!limit.success) return rateLimitResponse(limit.reset);
  const form = await request.formData();
  const parsed = organiserSignupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const organiser = await prisma.organiser.create({
    data: {
      companyName: parsed.data.companyName,
      contactPerson: parsed.data.contactPerson,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      passwordHash: await hashPassword(parsed.data.password)
    }
  });

  await createOrganiserSession(organiser.id);
  return NextResponse.redirect(new URL('/organiser/events/new', request.url), { status: 303 });
  });
}
