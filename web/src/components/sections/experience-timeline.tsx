'use client';

/* eslint-disable @next/next/no-img-element */
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

import { Maximize2, Sparkles, X } from 'lucide-react';

import { Reveal } from '../reveal';

import type { Experience } from '@/content/portfolio';
import { cn } from '@/lib/utils';

export type ExperienceVisualProps = {
  src: string;
  srcSet?: string;
  sizes?: string;
};

type ExperienceTimelineProps = {
  items: readonly Experience[];
  descriptions: Record<Experience['id'], string>;
  visuals: Record<Experience['id'], ExperienceVisualProps | undefined>;
  labels: {
    present: string;
    companiesLabel: string;
    viewScreenshot: string;
    closeLightbox: string;
  };
};

export function ExperienceTimeline({
  items,
  descriptions,
  visuals,
  labels,
}: ExperienceTimelineProps) {
  const [selected, setSelected] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const active = items[selected];
  const activeVisual = visuals[active.id];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxOpen && active.image) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [lightboxOpen, active.image]);

  // Pre-warm remaining employer visuals during idle time once #experience nears
  // the viewport, staggered so immediate tab clicks keep < 50ms INP.
  useEffect(() => {
    const el = detailRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const warmAll = () => {
      const conn = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
      ).connection;
      if (cancelled || conn?.saveData) return;
      const queue: Array<() => void> = [];
      for (const item of items) {
        const v = visuals[item.id];
        if (v?.src) {
          queue.push(() => {
            const img = new Image();
            img.decoding = 'async';
            if (v.srcSet) img.srcset = v.srcSet;
            if (v.sizes) img.sizes = v.sizes;
            img.src = v.src;
          });
        }
        if (item.image) {
          queue.push(() => {
            const full = new Image();
            full.decoding = 'async';
            full.src = item.image!;
          });
        }
      }
      const step = (i: number) => {
        if (cancelled || i >= queue.length) return;
        queue[i]();
        timer = setTimeout(() => step(i + 1), 60);
      };
      step(0);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        timer = setTimeout(warmAll, 200);
      },
      { rootMargin: '250px 0px' },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      if (timer !== undefined) clearTimeout(timer);
      io.disconnect();
    };
  }, [items, visuals]);

  const closeLightbox = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    setLightboxOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const selectCompany = (index: number, { fromPointer = false } = {}) => {
    setSelected(index);
    setLightboxOpen(false);
    if (fromPointer && window.innerWidth < 768) {
      detailRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  };

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = items.length;
    let next: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      next = (index + 1) % count;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      next = (index - 1 + count) % count;
    } else if (e.key === 'Home') {
      next = 0;
    } else if (e.key === 'End') {
      next = count - 1;
    }
    if (next === null) return;
    e.preventDefault();
    selectCompany(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <>
      <div className="mt-10 grid gap-8 md:mt-12 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12">
        {/* Timeline tablist */}
        <Reveal>
          <div
            role="tablist"
            aria-label={labels.companiesLabel}
            aria-orientation="vertical"
            className="exp-rail relative flex flex-col gap-1"
          >
            {items.map((exp, i) => {
              const isActive = i === selected;
              return (
                <button
                  key={exp.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  id={`exp-tab-${exp.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="experience-detail"
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => selectCompany(i, { fromPointer: true })}
                  onKeyDown={(e) => onTabKeyDown(e, i)}
                  className={cn(
                    'group focus-ring relative flex w-full items-start gap-4 rounded-2xl p-3 text-left transition-colors outline-none md:p-4',
                    isActive ? 'bg-card hairline elev-sm' : 'hover:bg-card',
                  )}
                >
                  {/* Non-color shape indicator for the selected tab */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="bg-brand absolute inset-y-3 right-0 w-[3px] rounded-full"
                    />
                  )}
                  <span
                    className={cn(
                      'relative z-10 mt-0.5 grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-white transition-colors md:size-12',
                      isActive ? 'border-brand' : 'border-border',
                    )}
                  >
                    <img
                      src={exp.logo}
                      alt=""
                      width={28}
                      height={28}
                      loading="lazy"
                      decoding="async"
                      className="size-6 object-contain md:size-7"
                    />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            'font-semibold transition-colors md:text-lg',
                            isActive ? 'text-brand' : 'text-foreground',
                          )}
                        >
                          {exp.company}
                        </span>
                        {exp.current && (
                          <span className="present-pill inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                            <span
                              aria-hidden="true"
                              className="size-1.5 rounded-full bg-emerald-500"
                            />
                            {labels.present}
                          </span>
                        )}
                      </span>
                      <span className="text-muted-foreground text-xs font-medium md:text-sm">
                        {exp.period}
                      </span>
                    </span>
                    <span className="text-muted-foreground text-sm">
                      {exp.role}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Detail panel */}
        <Reveal delay={1}>
          <div
            ref={detailRef}
            id="experience-detail"
            role="tabpanel"
            aria-labelledby={`exp-tab-${active.id}`}
            tabIndex={0}
            className="editorial-card border-border bg-card focus-ring elev-sm sticky top-24 scroll-mt-24 overflow-hidden rounded-3xl border outline-none"
          >
            {/* Visual: bespoke editorial artwork or interactive framed product screenshot */}
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <div key={active.id} className="tab-panel-enter absolute inset-0">
                {active.artwork && activeVisual ? (
                  <div className="relative size-full">
                    <img
                      src={activeVisual.src}
                      srcSet={activeVisual.srcSet}
                      sizes={activeVisual.sizes}
                      alt=""
                      decoding="async"
                      className="absolute inset-0 size-full object-cover"
                    />
                    <div className="grad-scrim-b absolute inset-0" />
                    <div className="absolute inset-x-5 bottom-5 flex items-center gap-3.5 md:inset-x-6 md:bottom-6">
                      <span className="hairline-light elev-lg grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white p-2.5">
                        <img
                          src={active.logo}
                          alt=""
                          width={32}
                          height={32}
                          className="size-full object-contain"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="badge-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10.5px] tracking-[0.12em] uppercase">
                          <Sparkles
                            className="size-3 shrink-0 text-amber-300"
                            aria-hidden="true"
                          />
                          <span className="truncate">{active.highlight}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                ) : active.image && activeVisual ? (
                  <div
                    className="relative flex size-full items-center justify-center p-4 md:p-6"
                    style={{
                      background: `radial-gradient(ellipse 85% 80% at 50% 0%, ${active.accent}24, transparent 70%), linear-gradient(160deg, ${active.accent}12, transparent)`,
                    }}
                  >
                    <button
                      ref={triggerRef}
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`${labels.viewScreenshot}: ${active.company}`}
                      onClick={() => setLightboxOpen(true)}
                      className="group/shot bg-glass-strong border-subtle hover-brand-border focus-ring elev-lg relative size-full cursor-zoom-in overflow-hidden rounded-2xl border transition-colors outline-none"
                    >
                      <img
                        src={activeVisual.src}
                        srcSet={activeVisual.srcSet}
                        sizes={activeVisual.sizes}
                        alt={`${active.company} product`}
                        decoding="async"
                        className="absolute inset-0 size-full object-contain p-2.5 transition-transform duration-500 ease-out group-hover/shot:scale-[1.02] md:p-3"
                      />
                      <span
                        aria-hidden="true"
                        className="bg-glass-strong text-foreground hairline elev-sm absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase transition-transform group-hover/shot:scale-105"
                      >
                        <Maximize2 className="size-3" />
                        {labels.viewScreenshot}
                      </span>
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="border-border border-t p-6 md:p-8">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-display text-3xl font-light tracking-tight md:text-4xl">
                  {active.company}
                </h3>
                <span className="text-muted-foreground font-mono text-[11px] tracking-[0.14em] uppercase">
                  {active.location}
                </span>
              </div>

              <div key={active.id} className="tab-panel-enter">
                <p className="text-muted-foreground text-sm/relaxed md:text-base/relaxed">
                  {descriptions[active.id]}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {active.stack.map((tech) => (
                    <span
                      key={tech}
                      className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs font-medium"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-brand mt-5 inline-flex items-center gap-2 text-sm font-medium">
                <span
                  aria-hidden="true"
                  className="bg-brand size-1.5 rounded-full"
                />
                <span>
                  {active.role} · {active.period}
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Native modal <dialog> screenshot lightbox with Escape + backdrop light-dismiss */}
      <dialog
        ref={dialogRef}
        aria-label={`${active.company} — ${active.highlight}`}
        className="exp-lightbox"
        onCancel={(e) => {
          e.preventDefault();
          closeLightbox();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeLightbox();
          }
        }}
      >
        {lightboxOpen && active.image && (
          <div className="bg-card hairline elev-2xl relative flex flex-col overflow-hidden rounded-3xl">
            <div className="border-border flex items-center justify-between gap-4 border-b px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="hairline-dark block size-8 shrink-0 rounded-lg bg-white p-1"
                  style={{
                    backgroundImage: `url(${active.logo})`,
                    backgroundOrigin: 'content-box',
                    backgroundSize: 'contain',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                  }}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {active.company}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {active.highlight}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={labels.closeLightbox}
                onClick={closeLightbox}
                className="border-border text-muted-foreground hover-brand-border hover:text-foreground focus-ring grid size-9 shrink-0 place-items-center rounded-full border transition-colors outline-none"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-glass-strong flex min-h-[260px] items-center justify-center p-4 md:p-6">
              <img
                src={active.image}
                alt={`${active.company} product`}
                width={1200}
                height={750}
                className="max-h-[75vh] max-w-[85vw] rounded-xl object-contain"
              />
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
