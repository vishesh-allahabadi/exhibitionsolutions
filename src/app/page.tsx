import { MarketingShell } from '@/components/Shell';
import { ButtonLink } from '@/components/Button';
import { Card } from '@/components/Card';

const trustItems = [
  ['All-in-one workspace', 'Registration, badge QR, booth lead capture, analytics, and exports in one flow.'],
  ['Built for organisers', 'Designed around event operations, exhibitor value, and clear visitor journeys.'],
  ['Privacy-safe reporting', 'Organisers see performance trends while booth lead records stay booth-owned.'],
  ['Reliable event handoff', 'Every registration, QR interaction, and export has a clear owner and next step.']
];

const challenges = [
  ['Scattered tools', 'Forms, spreadsheets, booth lists, and follow-up data drift across different systems.'],
  ['Manual booth follow-up', 'Exhibitors lose qualified conversations when QR scans and badge details are not connected.'],
  ['Weak event visibility', 'Organisers need live counts and booth engagement without exposing private lead data.']
];

const workflow = [
  ['Visitor registration', 'Publish branded visitor forms and issue badge QR pages automatically.'],
  ['Exhibitor onboarding', 'Collect booth profiles and approve access before QR pages go live.'],
  ['QR badges and booths', 'Connect visitor badges, booth QR pages, and lead sharing in the browser.'],
  ['Lead capture', 'Let visitors share details or booth teams scan badge QRs from their phone.'],
  ['Organiser analytics', 'Track registrations, scans, booth engagement, and category trends.'],
  ['Exports', 'Download organiser reports and prepare clean post-event records.']
];

const benefits = [
  ['Faster event setup', 'Create the event once and generate the public registration surfaces your team needs.'],
  ['Better exhibitor value', 'Give booth teams a private dashboard for leads, booth QR access, and badge scanning.'],
  ['Cleaner visitor journey', 'Visitors register once, keep a badge QR, and choose when to share their details.'],
  ['Clear data boundaries', 'Organisers review counts and trends while private lead records stay with the booth owner.'],
  ['Mobile-ready on the floor', 'Visitor badges, booth pages, and scanner screens are designed for phone use at busy venues.'],
  ['Export-ready records', 'Keep registration, booth, scan, lead, analytics, and export data structured for operations.']
];

const faqs = [
  ['What can organisers manage with Exhibition Solutions?', 'Organisers can set up an event workspace, publish visitor and exhibitor forms, issue QR badges and booth pages, monitor engagement, and export event reports.'],
  ['Do visitors need to install an app?', 'No. Visitors register in the browser, receive a badge QR page, and can share details with booth teams when they choose.'],
  ['Can exhibitors manage their own leads?', 'Yes. Approved booth owners get a private booth dashboard for lead records, booth QR access, and badge scanning.'],
  ['What data does the organiser see?', 'Organisers see counts, scan activity, booth rankings, category engagement, and exports. Private visitor lead records remain available to the relevant booth owner.'],
  ['Can this support branded event forms?', 'Yes. Each event can present branded visitor and exhibitor registration pages with event details and consent text.']
];

function Icon({ children }: { children: React.ReactNode }) {
  return <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#0a63ff] ring-1 ring-blue-100">{children}</span>;
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 4 4 10-10" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function DashboardPreview() {
  return (
    <div className="glass-panel hairline rounded-[2rem] p-3 sm:p-4">
      <div className="overflow-hidden rounded-[1.45rem] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-red-300" />
            <span className="h-3 w-3 rounded-full bg-yellow-300" />
            <span className="h-3 w-3 rounded-full bg-emerald-300" />
          </div>
          <span className="text-xs font-medium text-slate-400">Event workspace</span>
        </div>
        <div className="grid min-h-[390px] grid-cols-[72px_1fr] sm:grid-cols-[124px_1fr]">
          <aside className="border-r border-slate-100 bg-slate-50/70 p-3">
            {['Overview', 'Events', 'Forms', 'Booths', 'Leads', 'Analytics', 'Exports'].map((item, index) => (
              <div key={item} className={`mb-2 rounded-xl px-2 py-2 text-[10px] font-semibold sm:text-xs ${index === 0 ? 'bg-blue-50 text-[#0a63ff]' : 'text-slate-500'}`}>{item}</div>
            ))}
          </aside>
          <div className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold tracking-[-0.035em] text-slate-950">Event operations</h3>
                <p className="mt-1 text-xs text-slate-500">Registration, booth QRs, scanner activity, and exports.</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Live event</span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              {[
                ['Registration', 'Open'],
                ['Booths', 'Approved'],
                ['Badges', 'Issued'],
                ['Reports', 'Ready']
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
                  <p className="text-[11px] font-medium text-slate-500">{label}</p>
                  <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-slate-950">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-600">Engagement trend</p>
                  <p className="text-xs text-emerald-600">Active</p>
                </div>
                <svg viewBox="0 0 360 160" className="h-36 w-full" fill="none" aria-hidden="true">
                  <path d="M16 126H344M16 86H344M16 46H344" stroke="#e2e8f0" />
                  <path d="M18 118 56 82 94 104 132 56 170 96 208 74 246 86 284 42 322 64 344 38" stroke="#0a63ff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  {[[18,118],[56,82],[94,104],[132,56],[170,96],[208,74],[246,86],[284,42],[322,64],[344,38]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" fill="#0a63ff" />)}
                </svg>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-600">Event surfaces</p>
                <div className="mt-4 space-y-3">
                  {['Visitor form', 'Exhibitor form', 'Booth QR pages', 'Badge scanner'].map((surface) => (
                    <div key={surface} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-slate-600"><span className="h-2 w-2 rounded-full bg-[#0a63ff]" />{surface}</span>
                      <span className="font-semibold text-slate-950">Ready</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PhonePreview() {
  return (
    <div className="mx-auto w-full max-w-[280px] rounded-[2.5rem] border-[10px] border-slate-950 bg-slate-950 shadow-[0_30px_80px_rgba(15,23,42,0.22)]">
      <div className="overflow-hidden rounded-[1.8rem] bg-white">
        <div className="mx-auto mt-2 h-5 w-24 rounded-full bg-slate-950" />
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0a63ff] text-xs font-semibold text-white">ES</span>
              <span className="text-xs font-semibold text-slate-950">Exhibition Solutions</span>
            </div>
            <span className="text-xl leading-none text-slate-950">≡</span>
          </div>
          <h3 className="mt-7 text-2xl font-semibold tracking-[-0.055em] text-slate-950">Run registration and booth leads from one workspace</h3>
          <p className="mt-3 text-xs leading-5 text-slate-500">Visitor forms, QR badges, booth pages, scanner access, analytics, and exports.</p>
          <div className="mt-5 space-y-2">
            <ButtonLink href="/organiser/signup" className="w-full">Create event workspace</ButtonLink>
            <ButtonLink href="/demo" variant="secondary" className="w-full">Request a demo</ButtonLink>
          </div>
          <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-600">Mobile event screens</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {['Badge QR', 'Booth QR', 'Scanner', 'Lead table'].map((item) => <div key={item} className="rounded-xl bg-white p-2 text-[11px] font-semibold text-slate-700 shadow-sm">{item}</div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <MarketingShell>
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:pb-20 lg:pt-16">
        <div className="flex flex-col justify-center">
          <h1 className="text-balance text-5xl font-semibold tracking-[-0.065em] text-slate-950 sm:text-6xl lg:text-7xl">
            Run registration, booth leads, and analytics from one event workspace.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Exhibition Solutions helps organisers manage visitor registration, exhibitor onboarding, QR badges, booth lead capture, scanner workflows, organiser analytics, and exports in a connected event workspace.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/organiser/signup">Create event workspace</ButtonLink>
            <ButtonLink href="/demo" variant="secondary">Request a demo</ButtonLink>
          </div>
          <div className="mt-6 grid gap-3 text-sm font-medium text-slate-600 sm:grid-cols-3">
            {['All-in-one workspace', 'Built for organisers', 'Privacy-safe reporting'].map((item) => (
              <span key={item} className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-[#0a63ff]"><CheckIcon /></span>{item}</span>
            ))}
          </div>
        </div>
        <DashboardPreview />
      </section>

      <section className="mx-auto max-w-7xl scroll-mt-28 px-4 pb-12 sm:px-6" id="features">
        <div className="grid gap-3 rounded-[2rem] border border-slate-200/80 bg-white/86 p-4 shadow-soft backdrop-blur sm:grid-cols-2 lg:grid-cols-4">
          {trustItems.map(([title, body]) => (
            <div key={title} className="rounded-2xl bg-slate-50 px-4 py-4">
              <p className="text-sm font-semibold text-slate-950">{title}</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <h2 className="text-4xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-5xl">The challenge organisers face.</h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">Exhibition operations move quickly. When registration, exhibitor onboarding, QR badges, and lead follow-up are split across tools, teams lose time and visibility.</p>
        </div>
        <div className="grid gap-4">
          {challenges.map(([title, body]) => (
            <Card key={title}>
              <div className="flex gap-4">
                <Icon><ArrowIcon /></Icon>
                <div>
                  <h3 className="text-lg font-semibold tracking-[-0.03em] text-slate-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl scroll-mt-28 px-4 py-12 sm:px-6" id="workflow">
        <div className="max-w-3xl">
          <h2 className="text-4xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-5xl">One workspace. Every event workflow.</h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">Move from event setup to registration, QR badge exchange, booth lead capture, reporting, and exports without sending teams through disconnected tools.</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {workflow.map(([title, body], index) => (
            <Card key={title} className="lg:col-span-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold text-white">{index + 1}</span>
              <h3 className="mt-5 text-xl font-semibold tracking-[-0.035em] text-slate-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h2 className="text-4xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-5xl">Built for organisers, designed for impact.</h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">Give operations teams a calmer way to manage event data while helping exhibitors capture better booth conversations.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {benefits.map(([title, body]) => (
            <Card key={title}>
              <h3 className="text-lg font-semibold tracking-[-0.03em] text-slate-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl scroll-mt-28 px-4 py-12 sm:px-6" id="product">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-4xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-5xl">A product experience for laptop and mobile.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">Organisers can manage the event from a laptop, while visitors and booth teams use fast phone-friendly QR screens on the event floor.</p>
          </div>
          <ButtonLink href="/organiser/signup" variant="secondary">Create event workspace</ButtonLink>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <DashboardPreview />
          <PhonePreview />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 border-y border-slate-200 py-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-[#0a63ff]">One-time per event</p>
            <h2 className="mt-3 text-4xl font-semibold text-slate-950 sm:text-5xl">Create drafts free. Pay when an event goes live.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">The current package amount and currency are loaded from the configured Stripe Price ID on the pricing and checkout pages.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <ButtonLink href="/pricing">View event pricing</ButtonLink>
            <ButtonLink href="/demo" variant="secondary">Request a demo</ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="rounded-[2.25rem] border border-slate-200/80 bg-white p-6 shadow-soft sm:p-8 lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
          <div>
            <h2 className="text-4xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-5xl">Privacy-safe by design.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">Event teams get the visibility they need without turning every booth lead into a shared database.</p>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:mt-0">
            {[
              ['Organisers', 'Review registrations, scan activity, booth engagement, category trends, and exports.'],
              ['Booth owners', 'Access only the leads generated for their own booth interactions.'],
              ['Visitors', 'Register once and choose when to share details with a booth.'],
              ['Event teams', 'Keep forms, QR workflows, dashboards, and reporting structured from setup to close.']
            ].map(([title, body]) => (
              <div key={title} className="rounded-[1.5rem] bg-slate-50 p-5">
                <h3 className="text-base font-semibold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="text-4xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-5xl">Questions organisers ask.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">Straight answers for teams deciding how to run registration and lead exchange at their next event.</p>
          </div>
          <div className="space-y-3">
            {faqs.map(([question, answer]) => (
              <Card key={question}>
                <h3 className="text-base font-semibold text-slate-950">{question}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{answer}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="rounded-[2.25rem] bg-slate-950 px-6 py-10 text-white shadow-[0_30px_90px_rgba(15,23,42,0.24)] sm:px-10 lg:flex lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-4xl font-semibold tracking-[-0.055em] sm:text-5xl">Create your organiser workspace.</h2>
            <p className="mt-4 text-base leading-7 text-slate-300">Set up your event, publish registration forms, activate QR workflows, and keep reporting organised from the first visitor registration.</p>
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:mt-0">
            <ButtonLink href="/organiser/signup">Create event workspace</ButtonLink>
            <ButtonLink href="/demo" variant="secondary">Request a demo</ButtonLink>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
