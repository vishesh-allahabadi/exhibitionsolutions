import * as XLSX from 'xlsx';
import { prisma } from './prisma';

export async function buildBoothLeadWorkbook(boothId: string) {
  const booth = await prisma.booth.findUnique({
    where: { id: boothId },
    include: { leads: { include: { visitor: true }, orderBy: { updatedAt: 'desc' } }, event: true }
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
    'Visitor Note': lead.visitorNote || '',
    'Booth Note': lead.boothOwnerNote || ''
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Leads');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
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

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{ Event: event.name, Visitors: event.visitors.length, Booths: event.booths.length, Scans: event.scans.length, Leads: event.leads.length }]), 'Summary');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(event.booths.map((booth) => ({ Booth: booth.boothNumber || '', Company: booth.companyName, Category: booth.category, Zone: booth.zone || '', Scans: booth._count.scans, Leads: booth._count.leads }))), 'Booth Counts');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}
