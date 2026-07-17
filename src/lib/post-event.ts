import { prisma } from './prisma';

export async function buildPostEventSummary(eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      organiser: { select: { companyName: true } },
      booths: {
        include: { _count: { select: { scans: true, leads: true } } },
        orderBy: { companyName: 'asc' }
      },
      visitors: { select: { id: true } },
      leads: { select: { stage: true, sourceMethod: true } },
      scans: { select: { scanType: true } },
      checkIns: { select: { id: true } }
    }
  });
  if (!event) throw new Error('Event not found');

  const leadStages = Object.fromEntries(
    ['NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CLOSED_WON', 'CLOSED_LOST']
      .map((stage) => [stage, event.leads.filter((lead) => lead.stage === stage).length])
  );
  const leadSources = Object.fromEntries(
    ['VISITOR_SHARED', 'BOOTH_BADGE_SCAN']
      .map((source) => [source, event.leads.filter((lead) => lead.sourceMethod === source).length])
  );
  const scanTypes = Object.fromEntries(
    ['BOOTH_QR', 'BADGE_QR']
      .map((type) => [type, event.scans.filter((scan) => scan.scanType === type).length])
  );

  return {
    schemaVersion: '2026-07-17',
    generatedAt: new Date().toISOString(),
    event: {
      id: event.id,
      name: event.name,
      organiser: event.organiser.companyName,
      status: event.status,
      startDate: event.startDate.toISOString(),
      endDate: event.endDate.toISOString()
    },
    totals: {
      visitors: event.visitors.length,
      exhibitors: event.booths.length,
      scans: event.scans.length,
      leads: event.leads.length,
      checkIns: event.checkIns.length
    },
    leadStages,
    leadSources,
    scanTypes,
    booths: event.booths.map((booth) => ({
      boothNumber: booth.boothNumber,
      companyName: booth.companyName,
      category: booth.category,
      scans: booth._count.scans,
      leads: booth._count.leads
    }))
  };
}
