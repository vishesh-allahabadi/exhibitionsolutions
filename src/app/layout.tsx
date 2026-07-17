import type { Metadata } from 'next';
import Script from 'next/script';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Exhibition Solutions | Event registration and booth lead exchange software',
  description: 'Run branded visitor registration, QR badges, booth lead capture, scanner dashboards, organiser analytics, and exports from one event workspace.',
  openGraph: {
    title: 'Exhibition Solutions by Bigdoor Ai Labs',
    description: 'Event registration, QR badge, booth lead exchange, scanner, analytics, and export software for exhibitions.',
    type: 'website'
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
