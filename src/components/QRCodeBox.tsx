import Image from 'next/image';
import { qrDataUrl } from '@/lib/qr';

export async function QRCodeBox({ value, label }: { value: string; label?: string }) {
  const src = await qrDataUrl(value);
  return <div className="rounded-[1.75rem] border border-slate-200/80 bg-white p-4 text-center shadow-soft"><div className="mx-auto flex aspect-square w-full max-w-[260px] items-center justify-center rounded-[1.25rem] bg-slate-50 p-3"><Image alt={label || 'QR code'} src={src} width={260} height={260} className="h-auto w-full" unoptimized /></div>{label ? <p className="mt-3 text-sm font-semibold text-slate-800">{label}</p> : null}<p className="mt-1 break-all text-xs leading-5 text-slate-500">{value}</p></div>;
}
