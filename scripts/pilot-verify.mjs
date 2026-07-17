import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const slug = process.env.PILOT_EVENT_SLUG || 'bigdoor-controlled-pilot-2026';

try {
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      booths: true,
      visitors: true,
      leads: true,
      scans: true,
      checkIns: true,
      staff: true,
      entitlement: true,
      organiser: true
    }
  });
  if (!event) throw new Error(`Pilot event "${slug}" was not found`);

  const checks = {
    eventIsLive: event.status === 'LIVE',
    formsEnabled: event.visitorFormEnabled && event.exhibitorFormEnabled,
    organiserAccessActive: Boolean(event.organiserAccessExpiresAt && event.organiserAccessExpiresAt > new Date()),
    boothsApproved: event.booths.length >= 2 && event.booths.every((booth) =>
      ['APPROVED', 'QR_GENERATED', 'SENT'].includes(booth.status)
      && Boolean(booth.dashboardAccessExpiresAt && booth.dashboardAccessExpiresAt > new Date())
      && Boolean(booth.magicAccessTokenHash)
      && !booth.magicAccessToken
    ),
    visitorVolumeReady: event.visitors.length >= 3,
    bothLeadMethodsCovered: new Set(event.leads.map((lead) => lead.sourceMethod)).size === 2,
    bothScanMethodsCovered: new Set(event.scans.map((scan) => scan.scanType)).size === 2,
    organiserPrivacyBoundary: event.organiserId === event.organiser.id,
    adminRoleReady: event.organiser.role === 'ADMIN',
    pilotBillingWaived: event.entitlement?.status === 'WAIVED',
    scopedStaffReady: event.staff.length >= 1 && event.staff.every((member) => !member.revokedAt && member.expiresAt > new Date()),
    checkInFlowCovered: event.checkIns.length >= 1
  };
  const failed = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name);
  console.log(JSON.stringify({
    pilot: event.name,
    counts: {
      booths: event.booths.length,
      visitors: event.visitors.length,
      leads: event.leads.length,
      scans: event.scans.length,
      checkIns: event.checkIns.length
    },
    checks,
    result: failed.length ? 'failed' : 'passed'
  }, null, 2));
  if (failed.length) throw new Error(`Pilot checks failed: ${failed.join(', ')}`);
} finally {
  await prisma.$disconnect();
}
