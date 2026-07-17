import { clsx } from 'clsx';

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={clsx('lift rounded-[2rem] border border-slate-200/80 bg-white/90 p-5 shadow-soft backdrop-blur sm:p-6', className)}>{children}</section>;
}

export function CardHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return <div className="mb-5">{eyebrow ? <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0a63ff]">{eyebrow}</p> : null}<h2 className={clsx('text-2xl font-semibold tracking-[-0.035em] text-slate-950', eyebrow && 'mt-2')}>{title}</h2>{description ? <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p> : null}</div>;
}

export function MetricCard({ label, value, helper }: { label: string; value: string | number; helper?: string }) {
  return <div className="lift rounded-[1.75rem] border border-slate-200/80 bg-white/90 p-5 shadow-soft"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-slate-950">{value}</p>{helper ? <p className="mt-2 text-xs text-slate-500">{helper}</p> : null}</div>;
}
