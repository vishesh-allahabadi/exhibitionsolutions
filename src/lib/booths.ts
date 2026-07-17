import { prisma } from './prisma';
import { provisionBoothSheet } from './sheets';
import { basicEmailShell, sendEmail } from './email';
import { absoluteUrl } from './qr';
import { addDays } from './tokens';
import { issueBoothMagicToken } from './booth-access';

export async function approveBooth(boothId: string) {
  const booth = await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } });
  if (!booth) throw new Error('Booth not found');

  await provisionBoothSheet(boothId);
  const magicToken = await issueBoothMagicToken(boothId);

  const updated = await prisma.booth.update({
    where: { id: boothId },
    data: {
      status: 'QR_GENERATED',
      dashboardAccessExpiresAt: addDays(booth.event.endDate, 30)
    }
  });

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
