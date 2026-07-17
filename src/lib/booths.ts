import { prisma } from './prisma';
import { provisionBoothSheet } from './sheets';
import { basicEmailShell, sendEmail } from './email';
import { absoluteUrl } from './qr';
import { addDays } from './tokens';
import { issueBoothMagicToken } from './booth-access';
import { deliverOutboxEvent, outboxCreateData } from './outbox';

export async function approveBooth(boothId: string) {
  const booth = await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } });
  if (!booth) throw new Error('Booth not found');

  await provisionBoothSheet(boothId);
  const magicToken = await issueBoothMagicToken(boothId);

  let outboxEventId = '';
  const updated = await prisma.$transaction(async (tx) => {
    const approved = await tx.booth.update({
      where: { id: boothId },
      data: {
        status: 'QR_GENERATED',
        dashboardAccessExpiresAt: addDays(booth.event.endDate, 30)
      }
    });
    const outbox = await tx.outboxEvent.create({
      data: outboxCreateData(booth.eventId, 'exhibitor.approved', {
        eventId: booth.eventId,
        boothId: booth.id,
        boothNumber: booth.boothNumber
      })
    });
    outboxEventId = outbox.id;
    return approved;
  });
  await deliverOutboxEvent(outboxEventId);

  await sendEmail({
    to: booth.email,
    subject: `Your booth QR is ready for ${booth.event.name}`,
    html: basicEmailShell('Your booth QR and dashboard are ready', `
      <p>Your booth profile has been approved for <strong>${booth.event.name}</strong>.</p>
      <p><a href="${absoluteUrl(`/booth/${magicToken}`)}">Open your booth dashboard</a></p>
      <p><a href="${absoluteUrl(`/e/${booth.event.slug}/booth/${booth.boothQrToken}`)}">Open booth QR page</a></p>
    `),
    metadata: { boothId }
  });

  return updated;
}

export async function rotateBoothAccess(boothId: string) {
  const booth = await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } });
  if (!booth) throw new Error('Booth not found');
  const magicToken = await issueBoothMagicToken(boothId);
  await sendEmail({
    to: booth.email,
    subject: `Updated booth dashboard link for ${booth.event.name}`,
    html: basicEmailShell('Your booth dashboard link was rotated', `
      <p>The previous private dashboard link has been revoked.</p>
      <p><a href="${absoluteUrl(`/booth/${magicToken}`)}">Open the new booth dashboard link</a></p>
    `),
    metadata: { boothId, reason: 'access_rotated' }
  });
  return { booth, magicToken };
}
