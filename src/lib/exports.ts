import ExcelJS from 'exceljs';
import { prisma } from './prisma';
import { workbookBuffer } from './workbooks';

export async function buildBoothLeadWorkbook(boothId: string) {
  const booth = await prisma.booth.findUnique({
    where: { id: boothId },
    include: { leads: { include: { visitor: true, notes: { orderBy: { createdAt: 'asc' } } }, orderBy: { updatedAt: 'desc' } }, event: true }
  });
  if (!booth) throw new Error('Booth not found');

  const rows = booth.leads.map((lead) => ({
    'Lead Created At': lead.createdAt.toISOString(),
    'Last Interaction At': lead.updatedAt.toISOString(),
    'Visitor Name': lead.visitor.name,
    Phone: lead.visitor.phone,
    Email: lead.visitor.email,
    Company: lead.visitor.company,
    Designation: lead.visitor.designation,
    City: lead.visitor.city,
    Interest: lead.visitor.interestCategory,
    Source: lead.sourceMethod,
    Stage: lead.stage,
    'Next Follow-up': lead.nextFollowUpAt?.toISOString() || '',
    'Visitor Note': lead.visitorNote || '',
    'Booth Note': lead.boothOwnerNote || '',
    'Lead Notes': lead.notes.map((note) => `${note.createdAt.toISOString()}: ${note.body}`).join('\n')
  }));

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Leads', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = Object.keys(rows[0] || {
    'Lead Created At': '',
    'Last Interaction At': '',
    'Visitor Name': '',
    Phone: '',
    Email: '',
    Company: '',
    Designation: '',
    City: '',
    Interest: '',
    Source: '',
    Stage: '',
    'Next Follow-up': '',
    'Visitor Note': '',
    'Booth Note': '',
    'Lead Notes': ''
  }).map((header) => ({ header, key: header, width: 22 }));
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true };
  return workbookBuffer(workbook);
}

export async function buildOrganiserAnalyticsWorkbook(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      booths: { include: { _count: { select: { scans: true, leads: true } } } },
      visitors: true,
      scans: true,
      leads: true
    }
  });
  if (!event) throw new Error('Event not found');

  const workbook = new ExcelJS.Workbook();
  const summary = workbook.addWorksheet('Summary');
  summary.columns = [
    { header: 'Event', key: 'Event', width: 40 },
    { header: 'Visitors', key: 'Visitors', width: 14 },
    { header: 'Booths', key: 'Booths', width: 14 },
    { header: 'Scans', key: 'Scans', width: 14 },
    { header: 'Leads', key: 'Leads', width: 14 }
  ];
  summary.addRow({ Event: event.name, Visitors: event.visitors.length, Booths: event.booths.length, Scans: event.scans.length, Leads: event.leads.length });
  summary.getRow(1).font = { bold: true };

  const boothCounts = workbook.addWorksheet('Booth Counts', { views: [{ state: 'frozen', ySplit: 1 }] });
  boothCounts.columns = [
    { header: 'Booth', key: 'Booth', width: 14 },
    { header: 'Company', key: 'Company', width: 32 },
    { header: 'Category', key: 'Category', width: 24 },
    { header: 'Zone', key: 'Zone', width: 18 },
    { header: 'Scans', key: 'Scans', width: 14 },
    { header: 'Leads', key: 'Leads', width: 14 }
  ];
  boothCounts.addRows(event.booths.map((booth) => ({
    Booth: booth.boothNumber || '',
    Company: booth.companyName,
    Category: booth.category,
    Zone: booth.zone || '',
    Scans: booth._count.scans,
    Leads: booth._count.leads
  })));
  boothCounts.getRow(1).font = { bold: true };
  return workbookBuffer(workbook);
}
