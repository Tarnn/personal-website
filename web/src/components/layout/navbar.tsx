'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { usePathname } from 'next/navigation';

import { LanguageSwitcher } from '../language-switcher';
import { pauseSmoothScroll, resumeSmoothScroll } from '../smooth-scroll';
import { TimeOfDayButton, type TodLabels } from '../time-of-day-switch';
import { Wordmark } from '../ui/wordmark';

import { NAV_LINKS } from '@/content/portfolio';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

type NavLinkId = (typeof NAV_LINKS)[number]['id'];

export type NavbarLabels = Record<NavLinkId, string> & {
  primaryLabel: string;
  mobileLabel: string;
  openMenu: string;
  closeMenu: string;
};

const toRootHref = (href: string) => (href.startsWith('#') ? `/${href}` : href);

export default function Navbar({
  locale,
  labels,
  todLabels,
  languageLabel,
}: {
  locale: Locale;
  labels: NavbarLabels;
  todLabels: TodLabels;
  languageLabel: string;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const closeMenu = useCallback((restoreFocus = false) => {
    document.body.style.overflow = '';
    resumeSmoothScroll();
    setMenuOpen(false);
    if (restoreFocus) {
      menuButtonRef.current?.focus();
    }
  }, []);

  // Zero-scroll-listener header elevation via document-top 24px sentinel.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const atTop = entry.isIntersecting;
        setScrolled(!atTop);
        if (atTop) setActive('');
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Scrollspy (observes #top too so returning to the hero clears active state;
  // re-binds on pathname change for clean recovery from 404 routes).
  useEffect(() => {
    setActive('');
    const topSection = document.getElementById('top');
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      Boolean,
    ) as HTMLElement[];
    const targets = topSection ? [topSection, ...sections] : sections;
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          setActive(entry.target.id === 'top' ? '' : entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
    );
    targets.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [pathname]);

  // Accessible mobile menu: lock body + pause Lenis, focus first item once
  // visible, trap Tab/Shift+Tab, handle Escape focus restore, and auto-close
  // if viewport expands to desktop.
  useEffect(() => {
    if (!menuOpen) return;

    document.body.style.overflow = 'hidden';
    pauseSmoothScroll();

    const raf = requestAnimationFrame(() => {
      const first = menuRef.current?.querySelector<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      first?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
        return;
      }
      if (e.key !== 'Tab') return;

      const menuItems = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        ) ?? [],
      );
      const focusables = menuButtonRef.current
        ? [menuButtonRef.current, ...menuItems]
        : menuItems;
      if (focusables.length === 0) return;

      e.preventDefault();
      const current = document.activeElement as HTMLElement | null;
      const idx = current ? focusables.indexOf(current) : -1;
      const len = focusables.length;

      if (idx === -1) {
        (e.shiftKey ? focusables[len - 1] : focusables[0]).focus();
        return;
      }

      const step = e.shiftKey ? -1 : 1;
      focusables[(idx + step + len) % len].focus();
    };

    const desktopMedia = window.matchMedia('(min-width: 1024px)');
    const onDesktopChange = (e: MediaQueryListEvent) => {
      if (e.matches) closeMenu(false);
    };

    window.addEventListener('keydown', onKeyDown);
    desktopMedia.addEventListener('change', onDesktopChange);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      desktopMedia.removeEventListener('change', onDesktopChange);
      document.body.style.overflow = '';
      resumeSmoothScroll();
    };
  }, [menuOpen, closeMenu]);

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-6 w-px"
      />
      <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3 md:pt-4">
        <div
          className={cn(
            // z-50 keeps the bar (and its close button) above the menu overlay.
            'relative z-50 flex w-full max-w-6xl items-center justify-between gap-4 rounded-full border px-4 py-2.5 transition-colors duration-300 md:px-6',
            scrolled
              ? 'border-border bg-glass-strong glass-xl elev-lg'
              : 'border-subtle bg-glass glass-md',
          )}
        >
          <Wordmark />

          <nav
            aria-label={labels.primaryLabel}
            className="nav-scrollspy hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((link) => {
              const isActive = active === link.id;
              return (
                <a
                  key={link.id}
                  href={toRootHref(link.href)}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    'focus-ring rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors outline-none',
                    isActive
                      ? 'nav-pill-active'
                      : 'text-ink-soft hover:text-foreground',
                  )}
                >
                  {labels[link.id]}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <TimeOfDayButton labels={todLabels} />
            <LanguageSwitcher locale={locale} label={languageLabel} />
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <TimeOfDayButton labels={todLabels} />
            <LanguageSwitcher locale={locale} label={languageLabel} />
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={menuOpen ? labels.closeMenu : labels.openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => (menuOpen ? closeMenu(true) : setMenuOpen(true))}
              className="focus-ring relative flex size-10 items-center justify-center rounded-full outline-none"
            >
              <div className="relative h-4 w-6">
                <span
                  className={cn(
                    'bg-foreground absolute top-[7px] left-0 block h-0.5 w-full rounded-full transition-transform duration-300',
                    menuOpen ? 'rotate-45' : '-translate-y-[7px]',
                  )}
                />
                <span
                  className={cn(
                    'bg-foreground absolute top-[7px] left-0 block h-0.5 w-full rounded-full transition-opacity duration-300',
                    menuOpen ? 'opacity-0' : 'opacity-100',
                  )}
                />
                <span
                  className={cn(
                    'bg-foreground absolute top-[7px] left-0 block h-0.5 w-full rounded-full transition-transform duration-300',
                    menuOpen ? '-rotate-45' : 'translate-y-[7px]',
                  )}
                />
              </div>
            </button>
          </div>
        </div>

        {/* Mobile menu overlay */}
        <div
          ref={menuRef}
          id="mobile-menu"
          aria-hidden={!menuOpen}
          className={cn(
            'fixed inset-0 top-0 z-40 lg:hidden',
            menuOpen ? 'visible' : 'pointer-events-none invisible',
          )}
        >
          <div
            className={cn(
              'bg-glass-strong glass-xl absolute inset-0 transition-opacity duration-300',
              menuOpen ? 'opacity-100' : 'opacity-0',
            )}
            onClick={() => closeMenu(true)}
          />
          <nav
            aria-label={labels.mobileLabel}
            className={cn(
              'mobile-nav-panel pointer-events-none relative flex h-full flex-col items-center justify-center gap-2',
              menuOpen
                ? 'translate-y-0 opacity-100'
                : '-translate-y-4 opacity-0',
            )}
          >
            {NAV_LINKS.map((link) => {
              const isActive = active === link.id;
              return (
                <a
                  key={link.id}
                  href={toRootHref(link.href)}
                  tabIndex={menuOpen ? undefined : -1}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => closeMenu(false)}
                  className={cn(
                    'focus-ring pointer-events-auto rounded-full px-5 py-2 text-2xl font-semibold transition-colors outline-none',
                    isActive ? 'text-brand' : 'text-foreground',
                  )}
                >
                  {labels[link.id]}
                </a>
              );
            })}
          </nav>
        </div>
      </header>
    </>
  );
}
