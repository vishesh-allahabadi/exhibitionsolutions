import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Field, TextArea } from '@/components/Form';
import { Button } from '@/components/Button';
import { currentOrganiser } from '@/lib/auth';

const defaultConsent = 'By registering for this event, I agree that when I scan an exhibitor QR code or allow my visitor badge QR to be scanned, my submitted details may be shared only with that specific exhibitor for business follow-up.';

export default async function NewEventPage() {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');

  return (
    <DashboardShell title="Create event" subtitle="Visitor and booth owner forms are generated automatically after this step.">
      <Card>
        <CardHeader eyebrow="Event setup" title="Tell us about the exhibition" description="Keep this clean. These details appear on visitor and exhibitor forms." />
        <form action="/api/events" method="post" className="grid gap-4 sm:grid-cols-2">
          <Field label="Event name" name="name" required placeholder="Delhi Beauty Expo 2026" className="sm:col-span-2" />
          <Field label="Venue" name="venue" required placeholder="Pragati Maidan" />
          <Field label="City" name="city" required placeholder="New Delhi" />
          <Field label="Start date" name="startDate" type="date" required />
          <Field label="End date" name="endDate" type="date" required />
          <Field label="Organiser logo URL" name="organiserLogoUrl" placeholder="https://..." />
          <Field label="Event logo URL" name="eventLogoUrl" placeholder="https://..." />
          <Field label="Brand color" name="brandColor" type="color" defaultValue="#111827" />
          <Field label="Contact email" name="contactEmail" type="email" defaultValue={organiser.email} />
          <Field label="Contact phone" name="contactPhone" defaultValue={organiser.phone || ''} />
          <TextArea label="Lead-sharing consent text" name="consentText" required rows={4} defaultValue={defaultConsent} />
          <div className="sm:col-span-2"><Button className="w-full sm:w-auto">Create event and forms</Button></div>
        </form>
      </Card>
    </DashboardShell>
  );
}
