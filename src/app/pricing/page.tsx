import { MarketingShell } from '@/components/Shell';
import { ButtonLink } from '@/components/Button';
import { Card, CardHeader } from '@/components/Card';
import { configuredEventPrice, formatStripePrice } from '@/lib/billing';

export default async function PricingPage() {
  const price = await configuredEventPrice().catch(() => null);
  const displayPrice = formatStripePrice(price);
  return (
    <MarketingShell>
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold text-[#0a63ff]">One event package</p>
          <h1 className="mt-3 text-5xl font-semibold text-slate-950">Run one event from registration through post-event export.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">Create draft events free. Payment is required only when publishing an event live, unless Bigdoor grants a pilot waiver.</p>
        </div>
        <Card className="mt-10">
          <CardHeader eyebrow="Per event" title={displayPrice || '[Price loaded from configured Stripe Price ID]'} description="The checkout amount and currency are always read from Stripe and are never hardcoded in this application." />
          <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
            {['Visitor and exhibitor registration', 'Badge and booth QR workflows', 'Private booth lead dashboards', 'Event staff and check-in', 'Organiser analytics and exports', 'Webhook integrations and delivery history'].map((item) => <p key={item}>{item}</p>)}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/organiser/signup">Create event workspace</ButtonLink>
            <ButtonLink href="/demo" variant="secondary">Request a demo</ButtonLink>
          </div>
          <p className="mt-4 text-xs text-slate-500">[Add verified payment terms, taxes, refund policy, and support inclusions before production activation.]</p>
        </Card>
      </main>
    </MarketingShell>
  );
}
