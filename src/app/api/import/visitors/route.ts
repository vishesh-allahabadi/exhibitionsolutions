import { NextResponse } from 'next/server';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { randomToken } from '@/lib/tokens';
import { organiserCanAccessEvent } from '@/lib/access';
import { readImportRows } from '@/lib/workbooks';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { withRequestLog } from '@/lib/telemetry';
import { recordDuplicateConflict, visitorIdentityMatch } from '@/lib/identity';
import { deliverOutboxEvent, outboxCreateData } from '@/lib/outbox';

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
  const mode = String(form.get('mode') || 'commit') === 'preview' ? 'preview' : 'commit';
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
  const preview = { valid: 0, invalid: 0, duplicate: 0, conflicting: 0 };
  const outboxEventIds: string[] = [];
  const seenPhones = new Map<string, string>();
  const seenEmails = new Map<string, string>();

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
      preview.invalid += 1;
      continue;
    }
    const normalizedPhone = phone.replace(/\D/g, '');
    const normalizedEmail = email.trim().toLowerCase();
    const seenByPhone = seenPhones.get(normalizedPhone);
    const seenByEmail = seenEmails.get(normalizedEmail);
    if (seenByPhone || seenByEmail) {
      const duplicate = seenByPhone === normalizedEmail && seenByEmail === normalizedPhone;
      if (duplicate) preview.duplicate += 1;
      else preview.conflicting += 1;
      errors.push(`Row ${index + 2}: ${duplicate ? 'duplicates' : 'conflicts with'} another row in this file`);
      continue;
    }
    seenPhones.set(normalizedPhone, normalizedEmail);
    seenEmails.set(normalizedEmail, normalizedPhone);

    const identity = await visitorIdentityMatch(eventId, phone, email);
    if (identity.kind === 'conflict') {
      preview.conflicting += 1;
      if (mode === 'commit') {
        await recordDuplicateConflict({
          eventId,
          name,
          phone,
          email,
          primaryVisitorId: identity.primaryVisitor?.id,
          conflictingVisitorId: identity.conflictingVisitor?.id,
          matchFields: identity.matchFields
        });
      }
      errors.push(`Row ${index + 2}: conflicts with an existing visitor and requires review`);
      continue;
    }
    if (identity.kind === 'same') {
      preview.duplicate += 1;
      if (mode === 'preview') continue;
      await prisma.visitor.update({
        where: { id: identity.visitor.id },
        data: { name, email: email.toLowerCase(), normalizedEmail: identity.normalizedEmail, normalizedPhone: identity.normalizedPhone, company, designation, city, interestCategory, consentAccepted: true }
      });
    } else {
      preview.valid += 1;
      if (mode === 'preview') continue;
      const outboxEventId = await prisma.$transaction(async (tx) => {
        const visitor = await tx.visitor.create({
          data: { eventId, name, phone, email: email.toLowerCase(), normalizedEmail: identity.normalizedEmail, normalizedPhone: identity.normalizedPhone, company, designation, city, interestCategory, consentAccepted: true, badgeToken: randomToken('badge'), source: 'UPLOAD' }
        });
        const outbox = await tx.outboxEvent.create({
          data: outboxCreateData(eventId, 'visitor.registered', {
            eventId,
            visitorId: visitor.id,
            source: visitor.source
          })
        });
        return outbox.id;
      });
      outboxEventIds.push(outboxEventId);
    }
    imported += 1;
  }

  for (const outboxEventId of outboxEventIds) await deliverOutboxEvent(outboxEventId);
  return NextResponse.json({ mode, imported, preview, errors });
  });
}
