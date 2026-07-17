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
  return withRequestLog(request, '/api/import/exhibitors', async () => {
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
    const companyName = val(row, ['company name', 'company']);
    const contactPerson = val(row, ['contact person', 'contact']);
    const email = val(row, ['email']);
    const phone = val(row, ['phone', 'mobile']);
    const category = val(row, ['category']);
    if (!companyName || !contactPerson || !email || !phone || !category) {
      errors.push(`Row ${index + 2}: missing required fields`);
      continue;
    }

    await prisma.booth.create({
      data: {
        eventId,
        boothNumber: val(row, ['booth number', 'booth']) || null,
        companyName,
        contactPerson,
        email: email.toLowerCase(),
        phone,
        category,
        hall: val(row, ['hall']) || null,
        zone: val(row, ['zone']) || null,
        catalogUrl: val(row, ['catalog url', 'catalog']) || null,
        website: val(row, ['website']) || null,
        boothQrToken: randomToken('booth'),
        status: 'PENDING_APPROVAL'
      }
    });
    imported += 1;
  }

  return NextResponse.json({ imported, errors });
  });
}
