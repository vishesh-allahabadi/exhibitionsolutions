import { NextResponse } from 'next/server';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { randomToken } from '@/lib/tokens';
import { organiserCanAccessEvent } from '@/lib/access';
import { readImportRows } from '@/lib/workbooks';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';

function val(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const match = Object.keys(row).find((candidate) => candidate.toLowerCase().trim() === key.toLowerCase());
    if (match && row[match] != null) return String(row[match]).trim();
  }
  return '';
}

export async function POST(request: Request) {
  return withRequestLog(request, '/api/import/visitors', async () => {
  const limit = await checkRateLimit(request, 'import');
  if (!limit.success) return rateLimitResponse(limit.reset);
  const organiser = await currentOrganiser();
  if (!organiser) return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });
  const form = await request.formData();
  const eventId = String(form.get('eventId') || '');
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Excel file is required' }, { status: 400 });

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }

  let rows: Record<string, unknown>[];
  try {
    rows = await readImportRows(file);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not read import file' }, { status: 400 });
  }
  let imported = 0;
  const errors: string[] = [];

  for (const [index, row] of rows.entries()) {
    const name = val(row, ['name', 'visitor name']);
    const phone = val(row, ['phone', 'mobile']);
    const email = val(row, ['email']);
    const company = val(row, ['company']);
    const designation = val(row, ['designation']);
    const city = val(row, ['city']);
    const interestCategory = val(row, ['interest category', 'interest']);
    if (!name || !phone || !email || !company || !designation || !city || !interestCategory) {
      errors.push(`Row ${index + 2}: missing required fields`);
      continue;
    }

    await prisma.visitor.upsert({
      where: { eventId_phone: { eventId, phone } },
      update: { name, email: email.toLowerCase(), company, designation, city, interestCategory, consentAccepted: true },
      create: { eventId, name, phone, email: email.toLowerCase(), company, designation, city, interestCategory, consentAccepted: true, badgeToken: randomToken('badge'), source: 'UPLOAD' }
    });
    imported += 1;
  }

  return NextResponse.json({ imported, errors });
  });
}
