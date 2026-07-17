import { notFound } from 'next/navigation';
import { PublicEventShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Field, TextArea, Captcha } from '@/components/Form';
import { Button } from '@/components/Button';
import { prisma } from '@/lib/prisma';
import { eventAcceptsExhibitors } from '@/lib/access';

export default async function ExhibitorRegisterPage({ params, searchParams }: { params: Promise<{ eventSlug: string }>; searchParams: Promise<{ submitted?: string }> }) {
  const { eventSlug } = await params;
  const query = await searchParams;
  const event = await prisma.event.findUnique({ where: { slug: eventSlug } });
  if (!event || !eventAcceptsExhibitors(event)) notFound();

  return (
    <PublicEventShell event={event}>
      {query.submitted ? <div className="mb-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">Your exhibitor details were submitted. The organiser will review your booth before QR and dashboard access is activated.</div> : null}
      <Card>
        <CardHeader eyebrow="Exhibitor registration" title="Submit booth details" description="Your QR and dashboard are generated after organiser approval, so booth access stays controlled by the event team." />
        <form action="/api/exhibitors/register" method="post" className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="eventId" value={event.id} />
          <input type="hidden" name="eventSlug" value={event.slug} />
          <Field label="Booth number" name="boothNumber" placeholder="A-12" />
          <Field label="Company name" name="companyName" required placeholder="Your company" />
          <Field label="Contact person" name="contactPerson" required placeholder="Name" />
          <Field label="Email" name="email" type="email" required placeholder="sales@company.com" />
          <Field label="Phone" name="phone" required placeholder="+91..." />
          <Field label="Category" name="category" required placeholder="Beauty, Machinery..." />
          <Field label="Hall" name="hall" placeholder="Hall 2" />
          <Field label="Zone" name="zone" placeholder="Premium / Entry / Food court" />
          <Field label="Catalog URL" name="catalogUrl" placeholder="https://..." className="sm:col-span-2" />
          <Field label="Website" name="website" placeholder="https://..." className="sm:col-span-2" />
          <Field label="Logo URL" name="logoUrl" placeholder="https://..." className="sm:col-span-2" />
          <div className="sm:col-span-2"><TextArea label="Company description" name="profileDescription" placeholder="Short profile for booth page" /></div>
          <div className="sm:col-span-2"><Captcha /></div>
          <div className="sm:col-span-2"><Button className="w-full">Submit booth details</Button></div>
        </form>
      </Card>
    </PublicEventShell>
  );
}
