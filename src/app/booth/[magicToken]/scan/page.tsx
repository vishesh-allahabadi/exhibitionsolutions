import { notFound } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { BadgeScanner } from '@/components/BadgeScanner';
import { prisma } from '@/lib/prisma';
import { boothDashboardIsActive } from '@/lib/access';
import { boothIdForMagicToken } from '@/lib/booth-access';

export default async function BoothScanPage({ params }: { params: Promise<{ magicToken: string }> }) {
  const { magicToken } = await params;
  const boothId = await boothIdForMagicToken(magicToken);
  const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true } }) : null;
  if (!booth || !boothDashboardIsActive(booth)) notFound();
  return <DashboardShell title="Scan visitor badge" subtitle={`${booth.companyName} · ${booth.event.name}`} organiserNav={false}><Card><CardHeader eyebrow="Badge QR scanner" title="Capture visitor lead" description="Open this on the booth owner's phone. Camera permission is required for live QR scanning." /><BadgeScanner magicToken={magicToken} /></Card></DashboardShell>;
}
