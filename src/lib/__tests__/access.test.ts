import { describe, expect, it } from 'vitest';
import { boothDashboardIsActive, boothIsPublic, eventAcceptsVisitors, organiserCanAccessEvent } from '../access';

const future = new Date(Date.now() + 60_000);
const past = new Date(Date.now() - 60_000);

describe('access rules', () => {
  it('keeps organiser ownership and expiry as mandatory checks', () => {
    const event = { organiserId: 'org-1', organiserAccessExpiresAt: future };
    expect(organiserCanAccessEvent(event as never, 'org-1')).toBe(true);
    expect(organiserCanAccessEvent({ ...event, organiserAccessExpiresAt: past } as never, 'org-1')).toBe(false);
    expect(organiserCanAccessEvent(event as never, 'org-2')).toBe(false);
  });

  it('opens visitor intake only for enabled draft or live events', () => {
    expect(eventAcceptsVisitors({ visitorFormEnabled: true, status: 'LIVE' } as never)).toBe(true);
    expect(eventAcceptsVisitors({ visitorFormEnabled: false, status: 'LIVE' } as never)).toBe(false);
    expect(eventAcceptsVisitors({ visitorFormEnabled: true, status: 'ARCHIVED' } as never)).toBe(false);
  });

  it('requires both a public booth state and active dashboard expiry', () => {
    expect(boothIsPublic({ status: 'QR_GENERATED' } as never)).toBe(true);
    expect(boothIsPublic({ status: 'PENDING_APPROVAL' } as never)).toBe(false);
    expect(boothDashboardIsActive({ status: 'QR_GENERATED', dashboardAccessExpiresAt: future } as never)).toBe(true);
    expect(boothDashboardIsActive({ status: 'QR_GENERATED', dashboardAccessExpiresAt: past } as never)).toBe(false);
  });
});
