import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function ExportsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.organiserId !== organiser.id) notFound();
  const jobs = await prisma.exportJob.findMany({ where: { eventId: event.id }, orderBy: { createdAt: 'desc' } });

  return (
    <DashboardShell title="Exports" subtitle={event.name}>
      <Card>
        <CardHeader eyebrow="Phase 1 exports" title="Report and Excel jobs" description="Booth-wise Excel files and organiser analytics exports are generated after the expo. Private visitor data is not included in organiser exports." />
        {jobs.length ? (
          <DataTable headers={['Type', 'Status', 'File', 'Created']} rows={jobs.map((job) => [job.type, job.status, job.fileUrl || '-', job.createdAt.toLocaleString('en-IN')])} />
        ) : (
          <>
            <p className="text-sm text-slate-600">No export jobs yet. You can download the organiser analytics workbook now; post-expo scheduled jobs can be wired once cron/deployment is configured.</p>
            <a className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white" href={`/api/exports/event/${event.id}`}>Download organiser analytics Excel</a>
          </>
        )}
      </Card>
    </DashboardShell>
  );
}
