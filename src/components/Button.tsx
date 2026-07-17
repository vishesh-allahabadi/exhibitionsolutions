import Link from 'next/link';
import { clsx } from 'clsx';

const base = 'inline-flex min-h-11 items-center justify-center rounded-full px-5 py-3 text-sm font-semibold tracking-[-0.01em] transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-60';
const variants = {
  primary: 'bg-[#0a63ff] text-white shadow-[0_12px_30px_rgba(10,99,255,0.24)] hover:bg-[#074fd0] focus:ring-[#0a63ff]',
  secondary: 'bg-white text-slate-950 ring-1 ring-slate-200 hover:bg-slate-50 focus:ring-slate-400',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 focus:ring-slate-300'
};

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants };

export function Button({ className, variant = 'primary', ...props }: Props) {
  return <button className={clsx(base, variants[variant], className)} {...props} />;
}

export function ButtonLink({ href, children, className, variant = 'primary' }: { href: string; children: React.ReactNode; className?: string; variant?: keyof typeof variants }) {
  return <Link href={href} className={clsx(base, variants[variant], className)}>{children}</Link>;
}
