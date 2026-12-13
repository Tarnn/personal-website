'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { useTimeOfDay } from '@/hooks/useTimeOfDay';
import { setTimeOfDay, TIMES_OF_DAY, type TimeOfDay } from '@/lib/time-of-day';
import { cn } from '@/lib/utils';

export type TodLabels = {
  label: string;
  cycle: string;
  morning: string;
  golden: string;
  night: string;
};

function SwitchIcon({ tod }: { tod: TimeOfDay }) {
  if (tod === 'morning') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="relative size-3.5"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }
  if (tod === 'golden') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="relative size-3.5"
      >
        <path d="M12 10V2" />
        <path d="m4.93 10.93 1.41 1.41" />
        <path d="M2 18h2" />
        <path d="M20 18h2" />
        <path d="m19.07 10.93-1.41 1.41" />
        <path d="M22 22H2" />
        <path d="m16 6-4 4-4-4" />
        <path d="M16 18a4 4 0 0 0-8 0" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="relative size-3.5"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

/**
 * Morphing Celestial SVG icon (zero <mask>, safe for simultaneous desktop and
 * mobile navbar mounts). Smoothly transitions morning sun -> golden horizon
 * sunset -> night crescent moon + twin stars via compositor CSS transforms.
 */
function CelestialIcon({ tod }: { tod: TimeOfDay }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-tod-icon={tod}
      className="celestial-icon size-[18px] overflow-visible"
    >
      <circle className="celestial-sun" cx="12" cy="12" r="4" />
      <g className="celestial-rays-top">
        <path d="M12 2.5v2" />
        <path d="M5.28 5.28l1.42 1.42" />
        <path d="M18.72 5.28l-1.42 1.42" />
        <path d="M2.5 12h2" />
        <path d="M19.5 12h2" />
      </g>
      <g className="celestial-rays-bottom">
        <path d="M5.28 18.72l1.42-1.42" />
        <path d="M12 19.5v2" />
        <path d="M18.72 18.72l-1.42-1.42" />
      </g>
      <g className="celestial-sunset">
        <path d="M7.5 16.5a4.5 4.5 0 0 1 9 0" />
        <path d="M3 16.5h18" />
        <path d="M7.5 19.75h9" />
      </g>
      <g className="celestial-moon">
        <path d="M19.5 14.5A7.25 7.25 0 0 1 9.5 4.5a7.25 7.25 0 1 0 10 10Z" />
        <circle
          cx="17.5"
          cy="6.25"
          r="0.85"
          fill="currentColor"
          stroke="none"
        />
        <circle cx="19.75" cy="9.5" r="0.6" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

/** Labeled segmented control (radiogroup) for the hero meadow. */
export function TimeOfDaySwitch({
  labels,
  className,
}: {
  labels: TodLabels;
  className?: string;
}) {
  const tod = useTimeOfDay();
  const groupRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(false);
  const refs = useRef<Record<TimeOfDay, HTMLButtonElement | null>>({
    morning: null,
    golden: null,
    night: null,
  });

  const labelsKey = `${labels.morning}|${labels.golden}|${labels.night}`;

  const positionPill = useCallback(() => {
    const pill = pillRef.current;
    const btn = tod ? refs.current[tod] : null;
    if (!pill || !btn) return;
    pill.style.transform = `translate3d(${btn.offsetLeft}px, 0, 0)`;
    pill.style.width = `${btn.offsetWidth}px`;
    pill.style.opacity = '1';
  }, [tod]);

  useLayoutEffect(() => {
    positionPill();
    if (!tod || readyRef.current) return;
    const raf = requestAnimationFrame(() => {
      const pill = pillRef.current;
      if (!pill) return;
      pill.setAttribute('data-ready', 'true');
      readyRef.current = true;
    });
    return () => cancelAnimationFrame(raf);
  }, [positionPill, tod, labelsKey]);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const group = groupRef.current;
    if (!group) return;
    const ro = new ResizeObserver(positionPill);
    ro.observe(group);
    TIMES_OF_DAY.forEach((key) => {
      const btn = refs.current[key];
      if (btn) ro.observe(btn);
    });
    return () => ro.disconnect();
  }, [positionPill]);

  const select = (next: TimeOfDay) => {
    const rect = refs.current[next]?.getBoundingClientRect();
    setTimeOfDay(next, {
      origin: rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : undefined,
    });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const current = tod ?? 'morning';
    let next: TimeOfDay | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      const i = TIMES_OF_DAY.indexOf(current);
      next = TIMES_OF_DAY[(i + 1) % TIMES_OF_DAY.length];
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      const i = TIMES_OF_DAY.indexOf(current);
      next = TIMES_OF_DAY[(i - 1 + TIMES_OF_DAY.length) % TIMES_OF_DAY.length];
    } else if (e.key === 'Home') {
      next = TIMES_OF_DAY[0];
    } else if (e.key === 'End') {
      next = TIMES_OF_DAY[TIMES_OF_DAY.length - 1];
    }
    if (!next) return;
    e.preventDefault();
    select(next);
    refs.current[next]?.focus();
  };

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label={labels.label}
      className={cn(
        'border-subtle bg-glass glass-xl elev-lg relative inline-flex items-center gap-0.5 rounded-full border p-1',
        className,
      )}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className="tod-pill bg-background elev-sm pointer-events-none absolute top-1 bottom-1 left-0 rounded-full opacity-0"
      />
      {TIMES_OF_DAY.map((value) => {
        const active = tod === value;
        return (
          <button
            key={value}
            ref={(el) => {
              refs.current[value] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active || (!tod && value === 'morning') ? 0 : -1}
            onClick={() => select(value)}
            onKeyDown={onKeyDown}
            className={cn(
              'focus-ring relative flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors outline-none sm:px-3.5',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <SwitchIcon tod={value} />
            <span className="relative">{labels[value]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Compact circular time-of-day cycler for the navbar. */
export function TimeOfDayButton({
  labels,
  className,
}: {
  labels: TodLabels;
  className?: string;
}) {
  const tod = useTimeOfDay();
  const btnRef = useRef<HTMLButtonElement>(null);

  const current: TimeOfDay = tod ?? 'morning';
  const next =
    TIMES_OF_DAY[(TIMES_OF_DAY.indexOf(current) + 1) % TIMES_OF_DAY.length];

  const cycle = () => {
    const rect = btnRef.current?.getBoundingClientRect();
    setTimeOfDay(next, {
      origin: rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : undefined,
    });
  };

  return (
    <button
      ref={btnRef}
      type="button"
      data-theme-toggle
      onClick={cycle}
      aria-label={`${labels.cycle}: ${labels[current]}`}
      title={`${labels.label}: ${labels[current]}`}
      className={cn(
        'hover-brand-border hover:text-brand border-subtle text-muted-foreground focus-ring flex size-10 items-center justify-center rounded-full border transition-colors outline-none',
        className,
      )}
    >
      <CelestialIcon tod={current} />
    </button>
  );
}
