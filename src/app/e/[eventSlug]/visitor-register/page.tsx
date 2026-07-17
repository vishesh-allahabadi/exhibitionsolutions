import { notFound } from 'next/navigation';
import { PublicEventShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Field, Captcha } from '@/components/Form';
import { Button } from '@/components/Button';
import { prisma } from '@/lib/prisma';
import { eventAcceptsVisitors } from '@/lib/access';

export default async function VisitorRegisterPage({ params }: { params: Promise<{ eventSlug: string }> }) {
  const { eventSlug } = await params;
  const event = await prisma.event.findUnique({ where: { slug: eventSlug } });
  if (!event || !eventAcceptsVisitors(event)) notFound();

  return (
    <PublicEventShell event={event}>
      <Card>
        <CardHeader eyebrow="Visitor registration" title="Register once. Use your badge QR across booths." description="After registration, your badge QR is generated. Your details are shared only with booths you choose to interact with." />
        <form action="/api/visitors/register" method="post" className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="eventId" value={event.id} />
          <input type="hidden" name="eventSlug" value={event.slug} />
          <Field label="Name" name="name" required placeholder="Your full name" />
          <Field label="Phone" name="phone" required placeholder="+91..." />
          <Field label="Email" name="email" type="email" required placeholder="you@company.com" />
          <Field label="Company" name="company" required placeholder="Company name" />
          <Field label="Designation" name="designation" required placeholder="Founder, Buyer, Manager..." />
          <Field label="City" name="city" required placeholder="Delhi" />
          <Field label="Interest category" name="interestCategory" required placeholder="Beauty, Machinery, Food..." className="sm:col-span-2" />
          <label className="sm:col-span-2 flex gap-3 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700"><input name="consentAccepted" type="checkbox" required className="mt-1 h-5 w-5 shrink-0" /><span>{event.consentText}</span></label>
          <div className="sm:col-span-2"><Captcha /></div>
          <div className="sm:col-span-2"><Button className="w-full">Register and generate badge QR</Button></div>
        </form>
      </Card>
    </PublicEventShell>
  );
}
