'use client';

import { useEffect, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';

import { LanguageSwitcher } from '../language-switcher';
import { TimeOfDayButton } from '../time-of-day-switch';
import { Wordmark } from '../ui/wordmark';

import { NAV_LINKS } from '@/content/portfolio';
import { cn } from '@/lib/utils';

export default function Navbar() {
  const t = useTranslations('nav');
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (y < 160) setActive('');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scrollspy (observes #top too so returning to the hero clears active state)
  useEffect(() => {
    const topSection = document.getElementById('top');
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      Boolean,
    ) as HTMLElement[];
    const targets = topSection ? [topSection, ...sections] : sections;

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
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3 md:pt-4">
      <div
        className={cn(
          // z-50 keeps the bar (and its close button) above the menu overlay.
          'relative z-50 flex w-full max-w-6xl items-center justify-between gap-4 rounded-full border px-4 py-2.5 transition-colors duration-300 md:px-6',
          scrolled
            ? 'border-border bg-background/75 shadow-lg backdrop-blur-xl'
            : 'border-foreground/10 bg-background/35 backdrop-blur-md',
        )}
      >
        <Wordmark />

        <nav
          aria-label={t('primaryLabel')}
          className="nav-scrollspy hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const isActive = active === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className={cn(
                  'focus-visible:ring-ring rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2',
                  isActive
                    ? 'text-brand bg-brand/10 ring-brand/25 ring-1'
                    : 'text-foreground/75 hover:text-foreground',
                )}
              >
                {t(link.id)}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <TimeOfDayButton />
          <LanguageSwitcher />
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <TimeOfDayButton />
          <LanguageSwitcher />
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="focus-visible:ring-ring relative flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-2"
          >
            <div className="relative h-4 w-6">
              <span
                className={cn(
                  'bg-foreground absolute left-0 block h-0.5 w-full rounded-full transition-all duration-300',
                  menuOpen ? 'top-1/2 rotate-45' : 'top-0',
                )}
              />
              <span
                className={cn(
                  'bg-foreground absolute top-1/2 left-0 block h-0.5 w-full -translate-y-1/2 rounded-full transition-all duration-300',
                  menuOpen && 'opacity-0',
                )}
              />
              <span
                className={cn(
                  'bg-foreground absolute left-0 block h-0.5 w-full rounded-full transition-all duration-300',
                  menuOpen ? 'top-1/2 -rotate-45' : 'bottom-0',
                )}
              />
            </div>
          </button>
        </div>
      </div>

      {/* Mobile menu overlay */}
      <div
        id="mobile-menu"
        aria-hidden={!menuOpen}
        className={cn(
          'fixed inset-0 top-0 z-40 lg:hidden',
          menuOpen ? 'visible' : 'pointer-events-none invisible',
        )}
      >
        <div
          className={cn(
            'bg-background/95 absolute inset-0 backdrop-blur-xl transition-opacity duration-300',
            menuOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setMenuOpen(false)}
        />
        <nav
          aria-label={t('mobileLabel')}
          className={cn(
            'pointer-events-none relative flex h-full flex-col items-center justify-center gap-2 transition-all duration-300',
            menuOpen ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0',
          )}
        >
          {NAV_LINKS.map((link) => {
            const isActive = active === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                tabIndex={menuOpen ? undefined : -1}
                aria-current={isActive ? 'location' : undefined}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  'focus-visible:ring-ring pointer-events-auto rounded-full px-5 py-2 text-2xl font-semibold transition-colors outline-none focus-visible:ring-2',
                  isActive ? 'text-brand' : 'text-foreground',
                )}
              >
                {t(link.id)}
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
