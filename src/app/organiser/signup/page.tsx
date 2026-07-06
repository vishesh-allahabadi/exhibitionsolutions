import { MarketingShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Field } from '@/components/Form';
import { Button } from '@/components/Button';

export default function OrganiserSignupPage() {
  return (
    <MarketingShell>
      <section className="mx-auto max-w-xl px-4 py-8 sm:px-6">
        <Card>
          <CardHeader eyebrow="Organiser account" title="Create your event workspace" description="This creates your organiser account. Event-specific visitor and booth owner forms are generated after event setup." />
          <form action="/api/auth/organiser-signup" method="post" className="space-y-4">
            <Field label="Organiser company" name="companyName" required placeholder="ABC Expo Pvt Ltd" />
            <Field label="Contact person" name="contactPerson" required placeholder="Your name" />
            <Field label="Email" name="email" type="email" required placeholder="you@company.com" />
            <Field label="Phone" name="phone" placeholder="+91..." />
            <Field label="Password" name="password" type="password" required placeholder="Minimum 8 characters" />
            <Button className="w-full">Create account</Button>
          </form>
        </Card>
      </section>
    </MarketingShell>
  );
}
