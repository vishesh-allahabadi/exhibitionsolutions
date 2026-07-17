import { notFound } from 'next/navigation';
import { PublicEventShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Button, ButtonLink } from '@/components/Button';
import { currentVisitorForEvent } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { boothIsPublic } from '@/lib/access';

export default async function BoothPublicPage({ params, searchParams }: { params: Promise<{ eventSlug: string; boothCode: string }>; searchParams: Promise<{ shared?: string }> }) {
  const { eventSlug, boothCode } = await params;
  const query = await searchParams;
  const booth = await prisma.booth.findUnique({ where: { boothQrToken: boothCode }, include: { event: true } });
  if (!booth || !boothIsPublic(booth) || booth.event.slug !== eventSlug) notFound();
  const visitor = await currentVisitorForEvent(eventSlug);
  await prisma.scan.create({ data: { eventId: booth.eventId, boothId: booth.id, visitorId: visitor?.id, scanType: 'BOOTH_QR' } });
  await prisma.visitorAction.create({ data: { eventId: booth.eventId, boothId: booth.id, visitorId: visitor?.id, actionType: 'BOOTH_PAGE_VIEW' } });

  return (
    <PublicEventShell event={booth.event}>
      {query.shared ? <div className="mb-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">Your details were shared with this booth. Their details are saved below.</div> : null}
      <Card>
        <CardHeader eyebrow={`Booth ${booth.boothNumber || ''}`} title={booth.companyName} description={booth.profileDescription || 'View details, open catalog, and share your visitor profile with this booth.'} />
        <div className="grid gap-4 text-sm text-slate-700 sm:grid-cols-2">
          <p><strong>Category:</strong><br />{booth.category}</p>
          <p><strong>Contact:</strong><br />{booth.contactPerson}</p>
          <p><strong>Email:</strong><br />{booth.email}</p>
          <p><strong>Phone:</strong><br />{booth.phone || '-'}</p>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          {booth.catalogUrl ? <ButtonLink href={booth.catalogUrl} variant="secondary">Open catalog</ButtonLink> : null}
          {booth.website ? <ButtonLink href={booth.website} variant="secondary">Visit website</ButtonLink> : null}
        </div>
      </Card>
      <Card className="mt-5">
        <CardHeader eyebrow="Lead exchange" title={visitor ? `Continue as ${visitor.name}` : 'Register to share details'} description={visitor ? 'Add an optional request/note and share your details with this booth.' : 'Register once at the event. Then you can share details with booths quickly.'} />
        {visitor ? (
          <form action="/api/leads/share" method="post" className="space-y-4">
            <input type="hidden" name="eventSlug" value={eventSlug} />
            <input type="hidden" name="boothId" value={booth.id} />
            <textarea name="visitorNote" placeholder="Optional note: pricing request, product interest, call back time..." className="w-full rounded-2xl border border-slate-200 p-3" />
            <Button className="w-full">Share My Details With This Booth</Button>
          </form>
        ) : (
          <ButtonLink href={`/e/${eventSlug}/visitor-register`} className="w-full">Register first</ButtonLink>
        )}
      </Card>
    </PublicEventShell>
  );
}
