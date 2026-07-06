import Image from 'next/image';
import { qrDataUrl } from '@/lib/qr';

export async function QRCodeBox({ value, label }: { value: string; label?: string }) {
  const src = await qrDataUrl(value);
  return <div className="rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-soft"><Image alt={label || 'QR code'} src={src} width={260} height={260} className="mx-auto h-auto w-full max-w-[260px]" unoptimized />{label ? <p className="mt-3 text-sm font-semibold text-slate-800">{label}</p> : null}<p className="mt-1 break-all text-xs text-slate-500">{value}</p></div>;
}
