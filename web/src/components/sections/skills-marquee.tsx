'use client';

/* eslint-disable @next/next/no-img-element */
import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { Pause, Play } from 'lucide-react';

import type { Skill } from '@/content/portfolio';
import usePrefersReducedMotion from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/lib/utils';

function SkillPill({ skill }: { skill: Skill }) {
  return (
    <div className="border-border bg-card hover-brand-border elev-sm group/pill flex shrink-0 items-center gap-3 rounded-full border py-2.5 ps-2.5 pe-5 transition-colors">
      <span className="hairline-dark grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1.5">
        <img
          src={skill.logo}
          alt=""
          width={20}
          height={20}
          loading="lazy"
          decoding="async"
          className="size-full object-contain transition-transform duration-300 group-hover/pill:scale-110"
        />
      </span>
      <span className="text-sm font-medium whitespace-nowrap">
        {skill.name}
      </span>
    </div>
  );
}

function MarqueeRow({
  items,
  direction = 'left',
  duration = 40,
}: {
  items: readonly Skill[];
  direction?: 'left' | 'right';
  duration?: number;
}) {
  return (
    <div className="marquee-group relative overflow-hidden py-1">
      <div
        className={cn(
          'marquee-track',
          direction === 'right' && 'marquee-track-reverse',
        )}
        style={{ '--marquee-duration': `${duration}s` } as CSSProperties}
      >
        <div className="flex shrink-0 gap-4">
          {items.map((skill) => (
            <SkillPill key={skill.name} skill={skill} />
          ))}
        </div>
        <div aria-hidden="true" className="flex shrink-0 gap-4">
          {items.map((skill) => (
            <SkillPill key={`${skill.name}-dup`} skill={skill} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkillsMarquee({
  skills,
  pauseLabel,
  playLabel,
}: {
  skills: readonly Skill[];
  pauseLabel: string;
  playLabel: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  // Warm horizontally offscreen marquee clones once #skills nears the viewport
  // and pause CSS marquee ticks whenever #skills is scrolled completely offscreen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let warmed = false;
    const warm = () => {
      if (warmed) return;
      warmed = true;
      el.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        if (img.complete && img.naturalWidth > 0) return;
        img.loading = 'eager';
        img
          .decode()
          .catch(() => {})
          .finally(() => {
            img.setAttribute('loading', 'lazy');
          });
      });
    };
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setInView(visible);
        if (visible) warm();
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div ref={rootRef}>
        <ul className="container mt-12 flex flex-wrap justify-center gap-3 md:mt-16">
          {skills.map((skill) => (
            <li key={skill.name}>
              <SkillPill skill={skill} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const half = Math.ceil(skills.length / 2);
  const row1 = skills.slice(0, half);
  const row2 = skills.slice(half);

  return (
    <div ref={rootRef} className="mt-10 md:mt-14">
      <div className="container mb-5 flex justify-center">
        <button
          type="button"
          aria-pressed={paused}
          aria-label={paused ? playLabel : pauseLabel}
          onClick={() => setPaused((p) => !p)}
          className="border-border bg-card hover-brand-border hover:text-brand text-muted-foreground focus-ring elev-sm inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] uppercase transition-colors outline-none"
        >
          {paused ? (
            <Play className="size-3.5" aria-hidden="true" />
          ) : (
            <Pause className="size-3.5" aria-hidden="true" />
          )}
          <span>{paused ? playLabel : pauseLabel}</span>
        </button>
      </div>

      <div
        data-paused={paused ? 'true' : undefined}
        className={cn(
          'relative flex flex-col gap-4',
          (paused || !inView) && 'marquee-paused',
        )}
      >
        {/* edge fades */}
        <div className="grad-fade-l pointer-events-none absolute inset-y-0 left-0 z-10 w-16 md:w-32" />
        <div className="grad-fade-r pointer-events-none absolute inset-y-0 right-0 z-10 w-16 md:w-32" />
        <MarqueeRow items={row1} direction="left" duration={38} />
        <MarqueeRow items={row2} direction="right" duration={44} />
      </div>
    </div>
  );
}
