import { MarketingShell } from '@/components/Shell';
import { ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';

const features = [
  ['Visitor registration', 'Visitors register once, get a badge QR, and stay identified in the browser.'],
  ['Booth QR exchange', 'Visitors scan booth QRs, add an optional note, and share their details with that booth.'],
  ['Badge QR scanner', 'Booth teams scan visitor badge QRs from their phone browser and save leads.'],
  ['Privacy-safe analytics', 'Organisers see counts and performance, not private booth lead databases.'],
  ['Branded forms', 'Visitor and exhibitor forms are auto-generated, embeddable, and CAPTCHA-ready.'],
  ['Private sheets', 'Each booth owner gets private leads, Google Sheet sync hooks, and export-ready data.']
];

export default function HomePage() {
  return (
    <MarketingShell>
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:py-16">
        <div className="flex flex-col justify-center">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-slate-500">Expo lead infrastructure</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-950 sm:text-6xl">
            Register visitors once. Capture leads at every booth.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Exhibition Solutions gives organisers branded registration forms, visitor badge QRs, booth QRs, booth-owner scanner dashboards, private lead sheets, and live engagement analytics. No app download. No QR circus in the hallway.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/organiser/signup">Create organiser account</ButtonLink>
            <ButtonLink href="/organiser/login" variant="secondary">Login</ButtonLink>
          </div>
        </div>
        <Card className="bg-slate-950 text-white">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-slate-400">Phase 1 flow</p>
          <div className="mt-5 space-y-4">
            {['Organiser creates event', 'Visitor and exhibitor forms are generated', 'Visitors get badge QR', 'Booths get booth QR and scanner dashboard', 'Lead exchange works both ways', 'Organiser sees analytics only'].map((item, index) => (
              <div key={item} className="flex gap-4 rounded-2xl bg-white/10 p-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-black text-slate-950">{index + 1}</div>
                <p className="font-semibold">{item}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>
      <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {features.map(([title, body]) => (
          <Card key={title}>
            <h2 className="text-lg font-black text-slate-950">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
          </Card>
        ))}
      </section>
    </MarketingShell>
  );
}
