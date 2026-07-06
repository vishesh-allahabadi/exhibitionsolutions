import Link from 'next/link';
import { ButtonLink } from './Button';

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return <main className="min-h-screen bg-slate-50"><header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6"><Link href="/" className="text-lg font-black tracking-tight text-slate-950">Exhibition Solutions</Link><ButtonLink href="/organiser/signup" className="hidden sm:inline-flex">Start event setup</ButtonLink></header>{children}<footer className="mx-auto max-w-7xl px-4 py-10 text-sm text-slate-500 sm:px-6">Powered by Bigdoor Ai Labs Pte. Ltd</footer></main>;
}

export function DashboardShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  return <main className="min-h-screen bg-slate-50"><header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Exhibition Solutions</p><h1 className="text-xl font-black tracking-tight text-slate-950 sm:text-2xl">{title}</h1>{subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}</div><nav className="flex flex-wrap gap-2 text-sm font-semibold text-slate-700"><Link className="rounded-xl px-3 py-2 hover:bg-slate-100" href="/organiser/dashboard">Dashboard</Link><Link className="rounded-xl px-3 py-2 hover:bg-slate-100" href="/organiser/events/new">New event</Link></nav></div></header><div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</div></main>;
}

export function PublicEventShell({ children, event, compact = false }: { children: React.ReactNode; event: { name: string; venue: string; city: string; organiserLogoUrl?: string | null; eventLogoUrl?: string | null; brandColor?: string | null }; compact?: boolean }) {
  return <main className="min-h-screen bg-slate-50"><section className="border-b border-slate-200 bg-white"><div className="mx-auto max-w-4xl px-4 py-5"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-sm font-black text-white">ES</div><div><h1 className="text-lg font-black text-slate-950">{event.name}</h1><p className="text-sm text-slate-500">{event.venue}, {event.city}</p></div></div></div></section><div className={compact ? 'mx-auto max-w-3xl px-3 py-4' : 'mx-auto max-w-4xl px-4 py-6'}>{children}</div><footer className="px-4 pb-8 text-center text-xs text-slate-500">Powered by Bigdoor Ai Labs Pte. Ltd</footer></main>;
}
