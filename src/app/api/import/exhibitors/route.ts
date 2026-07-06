import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { randomToken } from '@/lib/tokens';

function val(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const match = Object.keys(row).find((candidate) => candidate.toLowerCase().trim() === key.toLowerCase());
    if (match && row[match] != null) return String(row[match]).trim();
  }
  return '';
}

export async function POST(request: Request) {
  const organiser = await currentOrganiser();
  if (!organiser) return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });
  const form = await request.formData();
  const eventId = String(form.get('eventId') || '');
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Excel file is required' }, { status: 400 });

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.organiserId !== organiser.id) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

  const workbook = XLSX.read(await file.arrayBuffer());
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[workbook.SheetNames[0]]);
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
        magicAccessToken: randomToken('magic'),
        status: 'PENDING_APPROVAL'
      }
    });
    imported += 1;
  }

  return NextResponse.json({ imported, errors });
}
