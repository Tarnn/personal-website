import { notFound } from 'next/navigation';

import type { Metadata, ResolvedMetadata } from 'next';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

import {
  buildLocaleMetadata,
  DocumentShell,
} from '@/components/layout/document-shell';
import { defaultLocale, locales } from '@/i18n/config';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ locale: string }> },
  parent: Promise<ResolvedMetadata>,
): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = hasLocale(locales, locale) ? locale : defaultLocale;
  return buildLocaleMetadata(resolvedLocale, await parent);
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  setRequestLocale(locale);

  return <DocumentShell locale={locale}>{children}</DocumentShell>;
}
