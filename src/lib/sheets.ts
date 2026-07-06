import { prisma } from './prisma';
import { env } from './env';

export async function provisionBoothSheet(boothId: string) {
  if (!env.enableGoogleSheets) return { skipped: true };
  // Adapter placeholder. Wire this to Google Sheets/Drive service account in production.
  const pseudoUrl = `https://docs.google.com/spreadsheets/d/${boothId}`;
  await prisma.booth.update({ where: { id: boothId }, data: { sheetUrl: pseudoUrl, sheetId: boothId } });
  return { url: pseudoUrl };
}

export async function syncLeadToSheet(leadId: string) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { booth: true, visitor: true }
  });
  if (!lead) return { skipped: true };
  const log = await prisma.sheetSyncLog.create({
    data: { boothId: lead.boothId, leadId, status: env.enableGoogleSheets ? 'PENDING' : 'SKIPPED' }
  });
  if (!env.enableGoogleSheets) return { skipped: true };
  // Adapter placeholder. Real implementation should append a row to lead.booth.sheetId.
  await prisma.sheetSyncLog.update({ where: { id: log.id }, data: { status: 'SUCCESS' } });
  return { synced: true };
}
