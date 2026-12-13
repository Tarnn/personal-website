import type { Metadata, Viewport } from 'next';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.tarnnn.com'),
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#080b14' },
  ],
};

// Pass-through root layout: supplies root `metadataBase` (for app-level
// opengraph-image.jpg / twitter-image.jpg), shared `viewport`, and globals.css
// without rendering <html> so `[locale]/layout.tsx` (static SSG) and
// `not-found.tsx` (dynamic localized 404) each emit the exact `<html lang>`.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
