'use client';

import { useRef } from 'react';

import { Monogram } from './monogram';

import { cn } from '@/lib/utils';

/** Masthead lockup: TK ligature, hairline, "Taranjit *Kang*" in IvyPresto. */
export function Wordmark({
  className,
  tone = 'auto',
}: {
  className?: string;
  tone?: 'auto' | 'light';
}) {
  const markRef = useRef<HTMLSpanElement>(null);

  function onPointerMove(e: React.PointerEvent<HTMLAnchorElement>) {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mark = markRef.current;
    if (!mark) return;
    const r = e.currentTarget.getBoundingClientRect();
    mark.style.setProperty(
      '--mx',
      `${((e.clientX - (r.left + r.width / 2)) * 0.12).toFixed(2)}px`,
    );
    mark.style.setProperty(
      '--my',
      `${((e.clientY - (r.top + r.height / 2)) * 0.2).toFixed(2)}px`,
    );
  }

  function reset() {
    const mark = markRef.current;
    if (!mark) return;
    mark.style.setProperty('--mx', '0px');
    mark.style.setProperty('--my', '0px');
  }

  return (
    <a
      href="/#top"
      aria-label="Taranjit Kang, home"
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      className={cn(
        'group focus-ring relative inline-flex items-center gap-3 rounded-md outline-none',
        tone === 'light' ? 'text-white' : 'text-foreground',
        className,
      )}
    >
      <span ref={markRef} className="wordmark-mark block">
        <Monogram className="group-hover:text-brand h-[26px] w-auto transition-colors duration-300" />
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'h-5 w-px opacity-25',
          tone === 'light' ? 'bg-white' : 'bg-foreground',
        )}
      />
      <span className="font-display text-[1.3rem] leading-none font-light tracking-[-0.01em] whitespace-nowrap">
        Taranjit <em>Kang</em>
      </span>
    </a>
  );
}
