'use client';

import { useEffect } from 'react';

import type Lenis from 'lenis';

let activeLenis: Lenis | null = null;
let rafId = 0;
let paused = false;

export function pauseSmoothScroll(): void {
  paused = true;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  activeLenis?.stop();
}

export function resumeSmoothScroll(): void {
  paused = false;
  if (activeLenis?.isStopped) {
    activeLenis.start();
    activeLenis.resize();
  }
}

export function SmoothScroll() {
  useEffect(() => {
    let destroyed = false;
    let loading = false;

    const fine = window.matchMedia('(pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const tick = (time: number) => {
      rafId = 0;
      if (!activeLenis || activeLenis.isStopped || paused) return;
      activeLenis.raf(time);
      if (activeLenis.isScrolling === 'smooth') {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!activeLenis || activeLenis.isStopped || paused || rafId !== 0) {
        return;
      }
      // Reset Lenis's internal timestamp before waking from idle so deltaTime
      // on the first frame is 0ms instead of jumping over the idle duration.
      activeLenis.time = 0;
      rafId = requestAnimationFrame(tick);
    };

    const teardownLenis = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (activeLenis) {
        activeLenis.destroy();
        activeLenis = null;
      }
    };

    const bootLenis = async () => {
      if (
        destroyed ||
        loading ||
        activeLenis ||
        reduced.matches ||
        !fine.matches
      ) {
        return;
      }
      loading = true;
      try {
        const { default: LenisCtor } = await import('lenis');
        if (destroyed || reduced.matches || !fine.matches) return;
        const instance = new LenisCtor({
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });
        activeLenis = instance;
        instance.on('virtual-scroll', wake);
        if (paused) {
          instance.stop();
        }
      } finally {
        loading = false;
      }
    };

    const armWheel = () => {
      if (fine.matches && !reduced.matches && !activeLenis) {
        window.addEventListener('wheel', bootLenis, {
          once: true,
          passive: true,
        });
      }
    };

    const onPreferenceChange = () => {
      if (reduced.matches || !fine.matches) {
        window.removeEventListener('wheel', bootLenis);
        teardownLenis();
      } else {
        armWheel();
      }
    };

    armWheel();
    reduced.addEventListener('change', onPreferenceChange);
    fine.addEventListener('change', onPreferenceChange);

    // Handle in-page #hash and /#hash links cleanly across /, direct /<locale>,
    // and 404 routes while never hijacking the #main-content skip-link.
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const link = (e.target as Element | null)?.closest<HTMLAnchorElement>(
        'a[href^="#"], a[href^="/#"]',
      );
      if (!link) return;

      const rawHref = link.getAttribute('href');
      if (!rawHref) return;
      const hash = rawHref.startsWith('/#') ? rawHref.slice(1) : rawHref;
      if (!hash || hash === '#') return;

      const id = hash.slice(1);
      const target = document.getElementById(id);

      // Skip-link: never preventDefault; ensure focus lands on <main>.
      if (id === 'main-content') {
        target?.focus({ preventScroll: false });
        return;
      }

      // Target absent (e.g., on 404 /nonexistent): let browser navigate to /#hash.
      if (!target) return;

      if (activeLenis && !activeLenis.isStopped) {
        e.preventDefault();
        if (id === 'top') {
          activeLenis.scrollTo(0);
        } else {
          const smt = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
          activeLenis.scrollTo(target, { offset: smt > 0 ? 0 : -90 });
        }
        wake();
        window.history.replaceState(null, '', hash);
        return;
      }

      // Before Lenis boots (or on touch/reduced-motion): scroll smoothly to
      // the target and update the hash without reloading or dropping query params.
      e.preventDefault();
      const behavior: ScrollBehavior = reduced.matches ? 'auto' : 'smooth';
      if (id === 'top') {
        window.scrollTo({ top: 0, behavior });
      } else {
        target.scrollIntoView({ behavior });
      }
      window.history.replaceState(null, '', hash);
    };

    document.addEventListener('click', onClick);

    return () => {
      destroyed = true;
      window.removeEventListener('wheel', bootLenis);
      reduced.removeEventListener('change', onPreferenceChange);
      fine.removeEventListener('change', onPreferenceChange);
      document.removeEventListener('click', onClick);
      teardownLenis();
    };
  }, []);

  return null;
}
