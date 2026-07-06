import { clsx } from 'clsx';

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={clsx('rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6', className)}>{children}</section>;
}

export function CardHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return <div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">{eyebrow}</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{title}</h2>{description ? <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p> : null}</div>;
}

export function MetricCard({ label, value, helper }: { label: string; value: string | number; helper?: string }) {
  return <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-black tracking-tight text-slate-950">{value}</p>{helper ? <p className="mt-2 text-xs text-slate-500">{helper}</p> : null}</div>;
}
