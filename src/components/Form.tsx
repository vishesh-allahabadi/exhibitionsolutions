import { clsx } from 'clsx';
import { env } from '@/lib/env';

export function Field({ label, name, type = 'text', required = false, placeholder, defaultValue, className }: { label: string; name: string; type?: string; required?: boolean; placeholder?: string; defaultValue?: string; className?: string }) {
  return <label className={clsx('block', className)}><span className="text-sm font-semibold text-slate-800">{label}{required ? ' *' : ''}</span><input name={name} type={type} required={required} placeholder={placeholder} defaultValue={defaultValue} className="mt-2 min-h-12 w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#0a63ff] focus:ring-4 focus:ring-blue-100" /></label>;
}

export function TextArea({ label, name, required = false, placeholder, rows = 4, defaultValue }: { label: string; name: string; required?: boolean; placeholder?: string; rows?: number; defaultValue?: string }) {
  return <label className="block"><span className="text-sm font-semibold text-slate-800">{label}{required ? ' *' : ''}</span><textarea name={name} required={required} rows={rows} placeholder={placeholder} defaultValue={defaultValue} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#0a63ff] focus:ring-4 focus:ring-blue-100" /></label>;
}

export function Captcha() {
  if (!env.turnstileSiteKey) return <input type="hidden" name="cf-turnstile-response" value="dev-captcha-skipped" />;
  return <div className="cf-turnstile" data-sitekey={env.turnstileSiteKey} />;
}
