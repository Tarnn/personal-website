import { cookies, headers } from 'next/headers';

import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { GrassSilhouette } from '@/components/grass-silhouette';
import {
  buildLocaleMetadata,
  DocumentShell,
} from '@/components/layout/document-shell';
import { em } from '@/components/section-heading';
import {
  defaultLocale,
  LOCALE_COOKIE,
  locales,
  type Locale,
} from '@/i18n/config';

export const dynamic = 'force-dynamic';

async function resolveNotFoundLocale(): Promise<Locale | null> {
  const hdrs = await headers();
  // During static generation of /[locale] (`force-static`), Next.js instantiates
  // the root `not-found` boundary with empty headers (`workStore.forceStatic === true`
  // in `next/dist/server/request/headers.js`). Returning `null` prevents serializing
  // a duplicate `<DocumentShell>` into the 5 static home pages.
  if (hdrs.keys().next().done) {
    return null;
  }

  const fromHeader = hdrs.get('x-locale');
  if (fromHeader && hasLocale(locales, fromHeader)) {
    return fromHeader;
  }

  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  if (fromCookie && hasLocale(locales, fromCookie)) {
    return fromCookie;
  }

  return defaultLocale;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await resolveNotFoundLocale()) ?? defaultLocale;
  return buildLocaleMetadata(locale, undefined, { isNotFound: true });
}

async function NotFoundContent({ locale }: { locale: Locale }) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'notFound' });

  return (
    <section className="relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 pb-32 text-center">
      <div aria-hidden className="hero-sky absolute inset-0 -z-10" />
      {/* Soft wash so the copy stays legible over any sky */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 60% 46% at 50% 54%, color-mix(in srgb, var(--background) 55%, transparent) 0%, transparent 72%)',
        }}
      />
      <GrassSilhouette className="absolute inset-x-0 -bottom-px -z-10 h-40 w-full md:h-56" />

      {/* Sun / moon, keyed to the time of day */}
      <div
        aria-hidden
        className="mb-10 size-16 rounded-full md:size-20"
        style={{
          background: 'var(--sun-disc)',
          boxShadow: '0 0 90px 36px var(--sun-glow)',
        }}
      />
      <p className="text-muted-foreground font-mono text-[11px] tracking-[0.2em] uppercase">
        {t('eyebrow')}
      </p>
      <h1 className="font-display mt-5 max-w-2xl text-5xl leading-[1.05] font-light tracking-tight text-balance md:text-7xl">
        {t.rich('title', { em })}
      </h1>
      <p className="text-ink-soft mt-5 max-w-md text-base/relaxed md:text-lg/relaxed">
        {t('body')}
      </p>
      <a
        href="/"
        className="bg-brand text-brand-foreground focus-ring elev-lg mt-9 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-transform outline-none hover:scale-[1.03] active:scale-95"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t('cta')}
      </a>
    </section>
  );
}

export default async function NotFound() {
  const locale = await resolveNotFoundLocale();
  if (!locale) return null;
  setRequestLocale(locale);

  return (
    <DocumentShell locale={locale}>
      <NotFoundContent locale={locale} />
    </DocumentShell>
  );
}
