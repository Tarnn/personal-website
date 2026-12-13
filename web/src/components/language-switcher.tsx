'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';

import { usePathname, useRouter } from 'next/navigation';

import { Check, Globe } from 'lucide-react';

import {
  LOCALE_COOKIE,
  localeNames,
  locales,
  type Locale,
} from '@/i18n/config';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({
  locale: activeLocale,
  label,
  className,
}: {
  locale: Locale;
  label: string;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const initialFocusIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;

    const targetIndex =
      initialFocusIndexRef.current ??
      Math.max(0, locales.indexOf(activeLocale));
    initialFocusIndexRef.current = null;
    optionRefs.current[targetIndex]?.focus();

    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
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
  }, [open, activeLocale]);

  useEffect(() => {
    document.documentElement.lang = activeLocale;
  }, [activeLocale]);

  function select(nextLocale: Locale) {
    setOpen(false);
    triggerRef.current?.focus();
    if (nextLocale === activeLocale) return;

    document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=31536000; samesite=lax`;

    startTransition(() => {
      const segments = pathname.split('/');
      const firstSeg = segments[1] as Locale | undefined;
      if (firstSeg && locales.includes(firstSeg)) {
        segments[1] = nextLocale;
        const suffix =
          typeof window !== 'undefined'
            ? window.location.search + window.location.hash
            : '';
        router.replace(`${segments.join('/')}${suffix}`, { scroll: false });
      } else {
        router.refresh();
      }
    });
  }

  function onTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      initialFocusIndexRef.current = Math.max(0, locales.indexOf(activeLocale));
      setOpen(true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      initialFocusIndexRef.current = locales.length - 1;
      setOpen(true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      initialFocusIndexRef.current = 0;
      setOpen(true);
    } else if (e.key === 'End') {
      e.preventDefault();
      initialFocusIndexRef.current = locales.length - 1;
      setOpen(true);
    }
  }

  function onOptionKeyDown(
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      optionRefs.current[(index + 1) % locales.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      optionRefs.current[
        (index - 1 + locales.length) % locales.length
      ]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      optionRefs.current[locales.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          'hover-brand-border hover:text-brand border-subtle text-muted-foreground focus-ring flex size-10 items-center justify-center rounded-full border transition-colors outline-none',
          isPending && 'opacity-60',
        )}
      >
        <Globe className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="bg-card text-card-foreground border-border elev-lg absolute end-0 z-50 mt-2 min-w-44 overflow-hidden rounded-xl border p-1"
        >
          {locales.map((locale, index) => (
            <li key={locale} role="none">
              <button
                ref={(el) => {
                  optionRefs.current[index] = el;
                }}
                type="button"
                role="option"
                lang={locale}
                aria-selected={locale === activeLocale}
                onClick={() => select(locale)}
                onKeyDown={(e) => onOptionKeyDown(e, index)}
                className={cn(
                  'hover:bg-accent hover:text-accent-foreground focus-ring flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors outline-none',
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
