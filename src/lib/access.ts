import type { Booth, Event } from '@prisma/client';

const PUBLIC_BOOTH_STATUSES = new Set(['APPROVED', 'QR_GENERATED', 'SENT']);

export function organiserCanAccessEvent(event: Event, organiserId: string) {
  return event.organiserId === organiserId
    && (!event.organiserAccessExpiresAt || event.organiserAccessExpiresAt > new Date());
}

export function eventAcceptsVisitors(event: Event) {
  return event.visitorFormEnabled && (event.status === 'DRAFT' || event.status === 'LIVE');
}

export function eventAcceptsExhibitors(event: Event) {
  return event.exhibitorFormEnabled && (event.status === 'DRAFT' || event.status === 'LIVE');
}

export function boothIsPublic(booth: Booth) {
  return PUBLIC_BOOTH_STATUSES.has(booth.status);
}

export function boothDashboardIsActive(booth: Booth) {
  return boothIsPublic(booth)
    && Boolean(booth.dashboardAccessExpiresAt)
    && booth.dashboardAccessExpiresAt! > new Date();
}
