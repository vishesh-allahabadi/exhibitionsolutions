import { MarketingShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Field } from '@/components/Form';
import { Button } from '@/components/Button';

export default function OrganiserLoginPage() {
  return (
    <MarketingShell>
      <section className="mx-auto max-w-xl px-4 py-8 sm:px-6">
        <Card>
          <CardHeader eyebrow="Organiser login" title="Open your dashboard" description="Sign in to manage your event workspace, registration forms, booth workflows, analytics, and exports." />
          <form action="/api/auth/organiser-login" method="post" className="space-y-4">
            <Field label="Email" name="email" type="email" required placeholder="you@company.com" />
            <Field label="Password" name="password" type="password" required placeholder="Your password" />
            <Button className="w-full">Login</Button>
          </form>
        </Card>
      </section>
    </MarketingShell>
  );
}
