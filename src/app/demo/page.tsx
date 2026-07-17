import { MarketingShell } from '@/components/Shell';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/Card';
import { Field, TextArea } from '@/components/Form';

export default async function DemoPage({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const { submitted } = await searchParams;
  return (
    <MarketingShell>
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <Card>
          <CardHeader eyebrow="Product walkthrough" title="Request an Exhibition Solutions demo" description="Tell us about the event and workflow you need help with. The request goes to the Bigdoor operations queue." />
          {submitted ? <p className="mb-5 border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">Request received. [Add verified response-time commitment before production activation.]</p> : null}
          <form action="/api/demo-request" method="post" className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" required />
            <Field label="Company" name="company" required />
            <Field label="Work email" name="email" type="email" required />
            <Field label="Phone" name="phone" />
            <div className="sm:col-span-2"><TextArea label="Event and use case" name="useCase" required rows={5} /></div>
            <div className="sm:col-span-2"><Button>Request demo</Button></div>
          </form>
        </Card>
      </main>
    </MarketingShell>
  );
}
