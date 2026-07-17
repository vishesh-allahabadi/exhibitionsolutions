import { importPKCS8, SignJWT } from 'jose';
import { prisma } from './prisma';
import { env } from './env';

const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file';
const LEAD_HEADERS = [
  'Lead ID',
  'Captured at',
  'Source',
  'Visitor',
  'Company',
  'Designation',
  'Phone',
  'Email',
  'City',
  'Interest',
  'Visitor note',
  'Booth note'
];

async function googleAccessToken() {
  if (!env.googleServiceAccountEmail || !env.googleServiceAccountPrivateKey) {
    throw new Error('Google service account credentials are not configured');
  }

  const now = Math.floor(Date.now() / 1000);
  const key = await importPKCS8(env.googleServiceAccountPrivateKey, 'RS256');
  const assertion = await new SignJWT({ scope: SHEETS_SCOPE })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(env.googleServiceAccountEmail)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });
  const body = await response.json() as { access_token?: string; error_description?: string };
  if (!response.ok || !body.access_token) {
    throw new Error(body.error_description || `Google OAuth failed with ${response.status}`);
  }
  return body.access_token;
}

async function googleRequest<T>(url: string, init: RequestInit = {}) {
  const token = await googleAccessToken();
  const response = await fetch(url, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...init.headers
    }
  });
  const body = await response.json().catch(() => ({})) as T & { error?: { message?: string } };
  if (!response.ok) throw new Error(body.error?.message || `Google API failed with ${response.status}`);
  return body;
}

export async function provisionBoothSheet(boothId: string) {
  if (!env.enableGoogleSheets) return { skipped: true };
  const booth = await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } });
  if (!booth) throw new Error('Booth not found');
  if (booth.sheetId && booth.sheetUrl) return { url: booth.sheetUrl, existing: true };

  const spreadsheet = await googleRequest<{ spreadsheetId: string; spreadsheetUrl: string }>(
    'https://sheets.googleapis.com/v4/spreadsheets',
    {
      method: 'POST',
      body: JSON.stringify({
        properties: { title: `${booth.event.name} - ${booth.companyName} leads` },
        sheets: [{ properties: { title: 'Leads', gridProperties: { frozenRowCount: 1 } } }]
      })
    }
  );

  await googleRequest(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheet.spreadsheetId}/values/Leads!A1:L1?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ values: [LEAD_HEADERS] }) }
  );

  if (env.googleDriveParentFolderId) {
    await googleRequest(
      `https://www.googleapis.com/drive/v3/files/${spreadsheet.spreadsheetId}?addParents=${encodeURIComponent(env.googleDriveParentFolderId)}&fields=id,parents`,
      { method: 'PATCH', body: JSON.stringify({}) }
    );
  }

  await prisma.booth.update({
    where: { id: boothId },
    data: { sheetUrl: spreadsheet.spreadsheetUrl, sheetId: spreadsheet.spreadsheetId }
  });
  return { url: spreadsheet.spreadsheetUrl };
}

export async function syncLeadToSheet(leadId: string) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { booth: true, visitor: true }
  });
  if (!lead) return { skipped: true };
  const previousSuccess = await prisma.sheetSyncLog.findFirst({
    where: { leadId, status: 'SUCCESS' }
  });
  if (previousSuccess) return { synced: true, existing: true };

  const log = await prisma.sheetSyncLog.create({
    data: { boothId: lead.boothId, leadId, status: env.enableGoogleSheets ? 'PENDING' : 'SKIPPED' }
  });
  if (!env.enableGoogleSheets) return { skipped: true };

  try {
    if (!lead.booth.sheetId) await provisionBoothSheet(lead.boothId);
    const booth = await prisma.booth.findUnique({ where: { id: lead.boothId } });
    if (!booth?.sheetId) throw new Error('Booth lead sheet was not provisioned');

    await googleRequest(
      `https://sheets.googleapis.com/v4/spreadsheets/${booth.sheetId}/values/Leads!A:L:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        body: JSON.stringify({
          values: [[
            lead.id,
            lead.createdAt.toISOString(),
            lead.sourceMethod,
            lead.visitor.name,
            lead.visitor.company,
            lead.visitor.designation,
            lead.visitor.phone,
            lead.visitor.email,
            lead.visitor.city,
            lead.visitor.interestCategory,
            lead.visitorNote || '',
            lead.boothOwnerNote || ''
          ]]
        })
      }
    );
    await prisma.sheetSyncLog.update({ where: { id: log.id }, data: { status: 'SUCCESS' } });
    return { synced: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await prisma.sheetSyncLog.update({ where: { id: log.id }, data: { status: 'FAILED', error: message } });
    return { synced: false, error: message };
  }
}
