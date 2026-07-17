import { MarketingShell } from '@/components/Shell';

export default function PrivacyPage() {
  return (
    <MarketingShell>
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="text-5xl font-semibold text-slate-950">Privacy</h1>
        <p className="mt-6 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">[Replace this placeholder with reviewed privacy language before production billing or public event activation.]</p>
        <p className="mt-6 leading-7 text-slate-600">The product is designed so organisers receive event-level operational analytics while private booth lead records remain available only to the relevant booth owner, except for explicitly reasoned and audited support access.</p>
      </main>
    </MarketingShell>
  );
}
