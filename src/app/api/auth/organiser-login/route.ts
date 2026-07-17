import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createOrganiserSession, verifyPassword } from '@/lib/auth';
import { safeString } from '@/lib/strings';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request) {
  return withRequestLog(request, '/api/auth/organiser-login', async () => {
  const limit = await checkRateLimit(request, 'login');
  if (!limit.success) return rateLimitResponse(limit.reset);
  const form = await request.formData();
  const email = safeString(form.get('email')).toLowerCase();
  const password = safeString(form.get('password'));
  const organiser = await prisma.organiser.findUnique({ where: { email } });
  if (!organiser || !(await verifyPassword(password, organiser.passwordHash))) {
    return NextResponse.json({ error: 'Invalid login' }, { status: 401 });
  }
  await createOrganiserSession(organiser.id);
  return NextResponse.redirect(new URL('/organiser/dashboard', request.url), { status: 303 });
  });
}
