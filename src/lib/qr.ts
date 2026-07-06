import QRCode from 'qrcode';
import { env } from './env';

export function absoluteUrl(path: string) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${env.appUrl.replace(/\/$/, '')}${cleanPath}`;
}

export async function qrDataUrl(value: string) {
  return QRCode.toDataURL(value, {
    margin: 1,
    width: 540,
    color: { dark: '#111827', light: '#ffffff' }
  });
}
