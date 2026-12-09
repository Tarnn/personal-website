'use client';

import { useEffect, useRef, useState, useTransition } from 'react';

import { Check, Globe } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { locales, localeNames, type Locale } from '@/i18n/config';
import { setUserLocale } from '@/i18n/locale';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations('language');
  const activeLocale = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function select(locale: Locale) {
    setOpen(false);
    if (locale === activeLocale) return;
    startTransition(() => {
      setUserLocale(locale);
    });
  }

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={t('label')}
        title={t('label')}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'hover:border-brand/50 hover:text-brand border-foreground/15 text-foreground/70 focus-visible:ring-ring flex size-10 items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2',
          isPending && 'opacity-60',
        )}
      >
        <Globe className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t('label')}
          className="bg-popover text-popover-foreground border-border absolute end-0 z-50 mt-2 min-w-44 overflow-hidden rounded-xl border p-1 shadow-xl"
        >
          {locales.map((locale) => (
            <li key={locale}>
              <button
                type="button"
                role="option"
                aria-selected={locale === activeLocale}
                onClick={() => select(locale)}
                className={cn(
                  'hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2',
                  locale === activeLocale && 'text-brand font-medium',
                )}
              >
                {localeNames[locale]}
                {locale === activeLocale && (
                  <Check className="size-4" aria-hidden="true" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
