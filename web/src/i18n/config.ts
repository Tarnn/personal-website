export const locales = ['en', 'es', 'fr', 'hi', 'pa'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

export const localeNames: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  hi: 'हिन्दी',
  pa: 'ਪੰਜਾਬੀ',
};

export const ogLocales: Record<Locale, string> = {
  en: 'en_US',
  es: 'es_ES',
  fr: 'fr_FR',
  hi: 'hi_IN',
  pa: 'pa_IN',
};

export const LOCALE_COOKIE = 'NEXT_LOCALE';
