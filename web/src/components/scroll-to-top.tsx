'use client';

import { useEffect, useRef, useState } from 'react';

import { ArrowUp } from 'lucide-react';

import { cn } from '@/lib/utils';

export function ScrollToTop({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-[600px] w-px"
      />
      <a
        href="/#top"
        aria-label={label}
        title={label}
        aria-hidden={!visible}
        tabIndex={visible ? undefined : -1}
        className={cn(
          'scroll-top-btn bg-brand text-brand-foreground focus-ring elev-lg fixed right-5 bottom-5 z-40 grid size-11 place-items-center rounded-full outline-none md:right-7 md:bottom-6',
          visible
            ? 'pointer-events-auto visible translate-y-0 scale-100 opacity-100 hover:-translate-y-0.5'
            : 'pointer-events-none invisible translate-y-3 scale-75 opacity-0',
        )}
      >
        <ArrowUp className="size-5" aria-hidden="true" />
      </a>
    </>
  );
}
