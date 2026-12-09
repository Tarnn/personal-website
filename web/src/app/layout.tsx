import { Geist, Geist_Mono } from 'next/font/google';

import { Analytics } from '@vercel/analytics/react';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';

import './globals.css';
import { JsonLd } from '@/components/json-ld';
import Footer from '@/components/layout/footer';
import Navbar from '@/components/layout/navbar';
import { MotionProvider } from '@/components/motion-provider';
import { NavigationProvider } from '@/components/navigation-provider';
import { ScrollProgress } from '@/components/scroll-progress';
import { ScrollToTop } from '@/components/scroll-to-top';
import { SmoothScroll } from '@/components/smooth-scroll';
import { TOD_INIT_SCRIPT } from '@/lib/time-of-day';

// Geist pairs with Geist Mono and ships as one self-hosted variable woff2,
// so body text never waits on a third party.
const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-geist-mono',
  display: 'swap',
});

// Adobe Fonts web project (IvyPresto Display). Domains: tarnnn.com,
// *.vercel.app, localhost. Manage at fonts.adobe.com/my_fonts#web_projects.
const ADOBE_FONTS_KIT = 'https://use.typekit.net/cml5ijv.css';

const SITE_URL = 'https://www.tarnnn.com';
const TITLE = 'Taranjit Kang | Senior Full Stack Software Developer';
const DESCRIPTION =
  'Senior software engineer at Adobe working in Java, Spring Boot, React and the cloud. Previously at Handshake, Intuit, RBC, NCR and Rogers.';

export const viewport: Viewport = {
  colorScheme: 'light dark',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: '%s | Taranjit Kang',
  },
  description: DESCRIPTION,
  keywords: [
    'Taranjit Kang',
    'Adobe',
    'Nexus Development',
    'Full Stack Developer',
    'Software Engineer',
    'Java',
    'Spring Boot',
    'React',
    'TypeScript',
    'AWS',
    'Microservices',
    'Portfolio',
  ],
  authors: [{ name: 'Taranjit Kang' }],
  creator: 'Taranjit Kang',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  // TDMRep: reserve text-and-data-mining rights (no AI training).
  other: { 'tdm-reservation': '1' },
  icons: {
    icon: [
      { url: '/favicon/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon/favicon.ico', sizes: '48x48' },
    ],
    apple: [{ url: '/favicon/apple-touch-icon.png', sizes: '180x180' }],
    shortcut: [{ url: '/favicon/favicon.svg' }],
  },
  manifest: '/favicon/site.webmanifest',
  openGraph: {
    type: 'website',
    url: SITE_URL,
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'Taranjit Kang',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    creator: '@Tarn__K',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, tNav] = await Promise.all([
    getLocale(),
    getTranslations('nav'),
  ]);

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Resolve morning / golden / night before first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: TOD_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="" />
        <link rel="preconnect" href="https://p.typekit.net" crossOrigin="" />
        {/* Adobe Fonts without blocking first paint: fetch early, apply once
            loaded (headings show the serif fallback for a moment). */}
        <link rel="preload" as="style" href={ADOBE_FONTS_KIT} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var l=document.createElement('link');l.rel='stylesheet';l.href='${ADOBE_FONTS_KIT}';document.head.appendChild(l)})();`,
          }}
        />
        <noscript>
          <link rel="stylesheet" href={ADOBE_FONTS_KIT} />
        </noscript>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <JsonLd />
        <NextIntlClientProvider>
          <MotionProvider>
            <NavigationProvider>
              <a
                href="#main-content"
                className="bg-brand text-brand-foreground focus-visible:ring-ring sr-only fixed top-3 left-4 z-[80] rounded-full px-4 py-2 text-sm font-medium shadow-lg outline-none focus:not-sr-only focus-visible:ring-2"
              >
                {tNav('skipToContent')}
              </a>
              <SmoothScroll />
              <ScrollProgress />
              <Navbar />
              <main id="main-content" tabIndex={-1} className="outline-none">
                {children}
              </main>
              <Footer />
              <ScrollToTop />
            </NavigationProvider>
          </MotionProvider>
        </NextIntlClientProvider>
        <div aria-hidden className="grain" />
        <Analytics />
      </body>
    </html>
  );
}
