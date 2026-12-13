'use client';

import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

// Animates the numeric part of a value (e.g. "10+", "4"). Non-numeric values
// like "Millions" render as-is.
export function CountUp({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState<string>(value);

  const match = value.match(/^(\d+)(.*)$/);
  const target = match ? parseInt(match[1], 10) : null;
  const suffix = match ? match[2] : '';

  useEffect(() => {
    if (target === null) return;
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setDisplay(value);
      return;
    }

    const el = ref.current;
    if (!el) return;

    let raf = 0;
    let started = false;
    const duration = 1200;

    const startAnimation = () => {
      if (started) return;
      started = true;
      let startTs: number | null = null;
      const tick = (ts: number) => {
        if (startTs === null) startTs = ts;
        const p = Math.min(1, (ts - startTs) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(`${Math.round(eased * target)}${suffix}`);
        if (p < 1) {
          raf = requestAnimationFrame(tick);
        }
      };
      setDisplay(`0${suffix}`);
      raf = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startAnimation();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [value, target, suffix]);

  return (
    <span ref={ref} className={cn('tnum', className)}>
      {target === null ? value : display}
    </span>
  );
}
