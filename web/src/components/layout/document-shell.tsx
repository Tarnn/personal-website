import { Geist, Geist_Mono } from 'next/font/google';

import { Analytics } from '@vercel/analytics/react';
import type { Metadata, ResolvedMetadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import Footer from './footer';
import Navbar, { type NavbarLabels } from './navbar';

import { EditorialSpotlight } from '@/components/editorial-spotlight';
import { JsonLd } from '@/components/json-ld';
import { MotionProvider } from '@/components/motion-provider';
import { ScrollProgress } from '@/components/scroll-progress';
import { ScrollToTop } from '@/components/scroll-to-top';
import { SmoothScroll } from '@/components/smooth-scroll';
import type { TodLabels } from '@/components/time-of-day-switch';
import { locales, ogLocales, type Locale } from '@/i18n/config';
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
  weight: '400',
  variable: '--font-geist-mono',
  display: 'swap',
});

// Adobe Fonts web project (IvyPresto Display). Domains: tarnnn.com,
// *.vercel.app, localhost. Manage at fonts.adobe.com/my_fonts#web_projects.
const ADOBE_FONTS_KIT = 'https://use.typekit.net/cml5ijv.css';

export const SITE_URL = 'https://www.tarnnn.com';
export const TITLE = 'Taranjit Kang | Senior Full Stack Software Developer';
export const DESCRIPTION =
  'Senior software engineer at Adobe working in Java, Spring Boot, React and the cloud. Previously at Handshake, Intuit, RBC, NCR and Rogers.';
const OG_IMAGE_ALT =
  'Taranjit Kang, Senior Full Stack Software Developer at Adobe, over a golden-hour meadow';

function rebaseSocialImages(
  images:
    | NonNullable<ResolvedMetadata['openGraph']>['images']
    | NonNullable<ResolvedMetadata['twitter']>['images']
    | undefined,
  fallbackPath: string,
) {
  if (!images || (Array.isArray(images) && images.length === 0)) {
    return [
      {
        url: fallbackPath,
        width: 1200,
        height: 630,
        alt: OG_IMAGE_ALT,
        type: 'image/jpeg',
      },
    ];
  }
  const list = Array.isArray(images) ? images : [images];
  return list.map((img) => {
    const raw =
      typeof img === 'string' || img instanceof URL
        ? img.toString()
        : img.url.toString();
    const parsed = new URL(raw, SITE_URL);
    const relative = `${parsed.pathname}${parsed.search}`;
    if (
      typeof img === 'string' ||
      (typeof img === 'object' && img instanceof URL)
    ) {
      return relative;
    }
    return {
      ...img,
      url: relative,
    };
  });
}

export async function buildLocaleMetadata(
  locale: Locale,
  parentMeta?: ResolvedMetadata,
  options?: { isNotFound?: boolean },
): Promise<Metadata> {
  setRequestLocale(locale);
  const tHero = await getTranslations({ locale, namespace: 'hero' });

  const name = tHero('name');
  const roles = tHero.raw('roles') as string[];
  const primaryRole = roles[0] ?? 'Senior Full Stack Software Developer';
  const title = locale === 'en' ? TITLE : `${name} | ${primaryRole}`;
  const description = locale === 'en' ? DESCRIPTION : tHero('tagline');
  const isNotFound = options?.isNotFound === true;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s | ${name}`,
    },
    description,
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
    alternates: isNotFound ? undefined : { canonical: '/' },
    robots: isNotFound
      ? { index: false, follow: true }
      : { index: true, follow: true },
    // TDMRep: reserve text-and-data-mining rights (no AI training).
    other: { 'tdm-reservation': '1' },
    icons: {
      icon: [
        { url: '/favicon/favicon.svg', type: 'image/svg+xml' },
        {
          url: '/favicon/favicon-96x96.png',
          sizes: '96x96',
          type: 'image/png',
        },
        { url: '/favicon/favicon.ico', sizes: '48x48' },
      ],
      apple: [{ url: '/favicon/apple-touch-icon.png', sizes: '180x180' }],
      shortcut: [{ url: '/favicon/favicon.svg' }],
    },
    manifest: '/favicon/site.webmanifest',
    openGraph: {
      type: 'website',
      url: SITE_URL,
      title,
      description,
      siteName: name,
      locale: ogLocales[locale],
      alternateLocale: locales
        .filter((l) => l !== locale)
        .map((l) => ogLocales[l]),
      ...(parentMeta
        ? {
            images: rebaseSocialImages(
              parentMeta.openGraph?.images,
              '/opengraph-image.jpg',
            ),
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      creator: '@Tarn__K',
      ...(parentMeta
        ? {
            images: rebaseSocialImages(
              parentMeta.twitter?.images,
              '/twitter-image.jpg',
            ),
          }
        : {}),
    },
  };
}

export async function DocumentShell({
  locale,
  children,
}: Readonly<{
  locale: Locale;
  children: React.ReactNode;
}>) {
  setRequestLocale(locale);

  const [tNav, tHero, tLang] = await Promise.all([
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'hero' }),
    getTranslations({ locale, namespace: 'language' }),
  ]);
  const description = locale === 'en' ? DESCRIPTION : tHero('tagline');

  const navLabels: NavbarLabels = {
    about: tNav('about'),
    skills: tNav('skills'),
    experience: tNav('experience'),
    studio: tNav('studio'),
    projects: tNav('projects'),
    testimonials: tNav('testimonials'),
    contact: tNav('contact'),
    primaryLabel: tNav('primaryLabel'),
    mobileLabel: tNav('mobileLabel'),
    openMenu: tNav('openMenu'),
    closeMenu: tNav('closeMenu'),
  };

  const todLabels: TodLabels = {
    label: tHero('tod.label'),
    cycle: tHero('tod.cycle'),
    morning: tHero('tod.morning'),
    golden: tHero('tod.golden'),
    night: tHero('tod.night'),
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element -- App Router document shell shared by [locale]/layout.tsx and app/not-found.tsx */}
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
            __html: `(function(){var l=document.createElement('link');l.rel='stylesheet';l.media='print';l.onload=function(){this.media='all'};l.href='${ADOBE_FONTS_KIT}';document.head.appendChild(l)})();`,
          }}
        />
        <noscript>
          <link rel="stylesheet" href={ADOBE_FONTS_KIT} />
        </noscript>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <JsonLd locale={locale} description={description} />
        <MotionProvider>
          <a
            href="#main-content"
            className="skip-link bg-brand text-brand-foreground focus-ring elev-lg z-[80] rounded-full text-sm font-medium outline-none"
          >
            {tNav('skipToContent')}
          </a>
          <SmoothScroll />
          <EditorialSpotlight />
          <ScrollProgress />
          <Navbar
            locale={locale}
            labels={navLabels}
            todLabels={todLabels}
            languageLabel={tLang('label')}
          />
          <main id="main-content" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <Footer />
          <ScrollToTop label={tNav('backToTop')} />
        </MotionProvider>
        <div aria-hidden className="grain" />
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}
