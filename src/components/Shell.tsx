import Link from 'next/link';
import { ButtonLink } from './Button';

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/78 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0a63ff] text-sm font-semibold text-white shadow-[0_12px_28px_rgba(10,99,255,0.25)]">ES</span>
            <span>
              <span className="block text-base font-semibold tracking-[-0.03em] text-slate-950">Exhibition Solutions</span>
              <span className="hidden text-xs text-slate-500 sm:block">by Bigdoor Ai Labs</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <Link href="/#features" className="hover:text-slate-950">Features</Link>
            <Link href="/#workflow" className="hover:text-slate-950">Workflow</Link>
            <Link href="/#product" className="hover:text-slate-950">Product</Link>
            <Link href="/pricing" className="hover:text-slate-950">Pricing</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ButtonLink href="/organiser/login" variant="ghost" className="hidden sm:inline-flex">Login</ButtonLink>
            <ButtonLink href="/organiser/signup">Create event workspace</ButtonLink>
          </div>
        </div>
      </header>
      {children}
      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-10 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Powered by Bigdoor Ai Labs Pte. Ltd</p>
        <nav className="flex flex-wrap gap-4">
          <Link href="/pricing">Pricing</Link>
          <Link href="/demo">Demo</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
      </footer>
    </main>
  );
}

export function DashboardShell({
  children,
  title,
  subtitle,
  organiserNav = true
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  organiserNav?: boolean;
}) {
  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/70 bg-white/82 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Link href="/organiser/dashboard" className="text-xs font-bold uppercase tracking-[0.18em] text-[#0a63ff]">Exhibition Solutions</Link>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-3xl">{title}</h1>
            {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
          </div>
          {organiserNav ? (
            <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
              <Link className="rounded-full px-4 py-2 hover:bg-slate-100" href="/organiser/dashboard">Dashboard</Link>
              <Link className="rounded-full px-4 py-2 hover:bg-slate-100" href="/organiser/events/new">New event</Link>
              <form action="/api/auth/organiser-logout" method="post">
                <button className="rounded-full px-4 py-2 hover:bg-slate-100" type="submit">Log out</button>
              </form>
            </nav>
          ) : null}
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</div>
    </main>
  );
}

export function AdminShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Link href="/admin" className="text-xs font-bold uppercase text-[#0a63ff]">Bigdoor operations</Link>
            <h1 className="mt-1 text-2xl font-semibold text-slate-950">{title}</h1>
            {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
          </div>
          <nav className="flex flex-wrap gap-2 text-sm font-semibold">
            <Link className="rounded-full px-4 py-2 hover:bg-slate-100" href="/admin">Overview</Link>
            <Link className="rounded-full px-4 py-2 hover:bg-slate-100" href="/admin/audit">Audit log</Link>
            <Link className="rounded-full px-4 py-2 hover:bg-slate-100" href="/organiser/dashboard">Organiser view</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</div>
    </main>
  );
}

export function PublicEventShell({ children, event, compact = false }: { children: React.ReactNode; event: { name: string; venue: string; city: string; organiserLogoUrl?: string | null; eventLogoUrl?: string | null; brandColor?: string | null }; compact?: boolean }) {
  return (
    <main className="min-h-screen">
      <section className="border-b border-white/70 bg-white/82 backdrop-blur-2xl">
        <div className="mx-auto max-w-4xl px-4 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0a63ff] text-sm font-semibold text-white shadow-[0_12px_28px_rgba(10,99,255,0.22)]">ES</div>
            <div>
              <h1 className="text-lg font-semibold tracking-[-0.03em] text-slate-950">{event.name}</h1>
              <p className="text-sm text-slate-500">{event.venue}, {event.city}</p>
            </div>
          </div>
        </div>
      </section>
      <div className={compact ? 'mx-auto max-w-3xl px-3 py-4' : 'mx-auto max-w-4xl px-4 py-6 lg:py-8'}>{children}</div>
      <footer className="px-4 pb-8 text-center text-xs text-slate-500">Powered by Bigdoor Ai Labs Pte. Ltd</footer>
    </main>
  );
}
