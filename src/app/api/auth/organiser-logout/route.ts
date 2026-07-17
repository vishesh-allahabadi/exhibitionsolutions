import { NextResponse } from 'next/server';
import { clearOrganiserSession } from '@/lib/auth';

export async function POST(request: Request) {
  await clearOrganiserSession();
  return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });
}
