import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { eventAnalytics, engagementScore } from '@/lib/analytics';
import { organiserCanAccessEvent } from '@/lib/access';

export default async function AnalyticsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const data = await eventAnalytics(event.id);
  const badgeScans = await prisma.scan.count({ where: { eventId: event.id, scanType: 'BADGE_QR' } });
  const boothScans = await prisma.scan.count({ where: { eventId: event.id, scanType: 'BOOTH_QR' } });

  return (
    <DashboardShell title="Analytics" subtitle={`${event.name} · privacy-safe organiser view`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard label="Registered visitors" value={data.visitors} />
        <MetricCard label="Total scans" value={data.scans} />
        <MetricCard label="Booth QR scans" value={boothScans} />
        <MetricCard label="Badge scans" value={badgeScans} />
        <MetricCard label="Lead exchanges" value={data.leads} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card><CardHeader eyebrow="Booth-wise" title="Booth rankings" description="Counts only. Private lead records stay with booth owners." /><DataTable headers={['Booth', 'Category', 'Scans', 'Leads', 'Score']} rows={data.boothRows.map((booth) => [booth.companyName, booth.category, booth._count.scans, booth._count.leads, engagementScore(booth._count.scans, booth._count.leads)])} /></Card>
        <Card><CardHeader eyebrow="Categories" title="Category engagement" description="Useful for next-event booth pricing and sales planning." /><DataTable headers={['Category', 'Booths', 'Scans', 'Leads']} rows={data.categories.map((category) => [category.category, category.booths, category.scans, category.leads])} /></Card>
      </div>
    </DashboardShell>
  );
}
