'use client';

/* eslint-disable @next/next/no-img-element */
import { type KeyboardEvent, useRef, useState } from 'react';

import Image from 'next/image';

import { Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';

import { Reveal } from '../reveal';
import { em, SectionHeading } from '../section-heading';

import { EXPERIENCE } from '@/content/portfolio';
import { cn } from '@/lib/utils';

export default function Experience() {
  const t = useTranslations('experience');
  const impact = t.raw('impact') as { value: string; label: string }[];
  const [selected, setSelected] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const detailRef = useRef<HTMLDivElement>(null);
  const active = EXPERIENCE[selected];

  const selectCompany = (index: number, { fromPointer = false } = {}) => {
    setSelected(index);
    if (fromPointer && window.innerWidth < 768) {
      detailRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  };

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = EXPERIENCE.length;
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
    <section
      id="experience"
      className="section-padding bg-muted/30 border-border scroll-mt-24 border-y"
    >
      <div className="container">
        <SectionHeading
          index="03"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          subtitle={t('subtitle')}
        />

        {/* Impact highlights — the headline outcomes, before the timeline */}
        <ul className="mt-12 grid gap-4 md:mt-14 md:grid-cols-3">
          {impact.map((item, i) => (
            <Reveal key={item.value} as="li" delay={i}>
              <div className="border-border bg-card/75 h-full rounded-3xl border p-6 backdrop-blur-sm md:p-7">
                <p className="font-display text-gradient-brand text-5xl leading-none font-light tracking-tight">
                  {item.value}
                </p>
                <p className="text-muted-foreground mt-3 text-sm/relaxed md:text-[0.95rem]/relaxed">
                  {item.label}
                </p>
              </div>
            </Reveal>
          ))}
        </ul>

        <div className="mt-10 grid gap-8 md:mt-12 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12">
          {/* Timeline tablist */}
          <Reveal>
            <div
              role="tablist"
              aria-label={t('companiesLabel')}
              aria-orientation="vertical"
              className="before:bg-border relative flex flex-col gap-1 before:absolute before:top-2 before:bottom-2 before:left-[19px] before:w-px md:before:left-[23px]"
            >
              {EXPERIENCE.map((exp, i) => {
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
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => selectCompany(i, { fromPointer: true })}
                    onKeyDown={(e) => onTabKeyDown(e, i)}
                    className={cn(
                      'group focus-visible:ring-ring relative flex w-full items-start gap-4 rounded-2xl p-3 text-left transition-colors outline-none focus-visible:ring-2 md:p-4',
                      isActive
                        ? 'bg-card ring-border shadow-sm ring-1'
                        : 'hover:bg-card/60',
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
                        'relative z-10 mt-0.5 grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border bg-white transition-colors md:size-12',
                        isActive
                          ? 'border-brand ring-brand/20 ring-2'
                          : 'border-border',
                      )}
                    >
                      <img
                        src={exp.logo}
                        alt=""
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
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-semibold text-green-600 dark:text-green-400">
                              <span className="size-1.5 rounded-full bg-green-500" />
                              {t('present')}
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
              className="border-border bg-card focus-visible:ring-ring sticky top-24 scroll-mt-24 overflow-hidden rounded-3xl border shadow-sm outline-none focus-visible:ring-2"
            >
              {/* Visual: bespoke editorial artwork, framed product screenshot, or branded fallback */}
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="absolute inset-0"
                  >
                    {active.artwork ? (
                      <div className="relative size-full">
                        <Image
                          src={active.artwork}
                          alt=""
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
                        <div className="absolute inset-x-5 bottom-5 flex items-center gap-3.5 md:inset-x-6 md:bottom-6">
                          <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/95 p-2.5 shadow-xl ring-1 ring-white/30 backdrop-blur">
                            <img
                              src={active.logo}
                              alt=""
                              className="size-full object-contain"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 font-mono text-[10.5px] tracking-[0.12em] text-white/90 uppercase ring-1 ring-white/15 backdrop-blur-md">
                              <Sparkles
                                className="size-3 shrink-0 text-amber-300"
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {active.highlight}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : active.image ? (
                      <div
                        className="relative flex size-full items-center justify-center p-4 md:p-6"
                        style={{
                          background: `radial-gradient(ellipse 85% 80% at 50% 0%, ${active.accent}24, transparent 70%), linear-gradient(160deg, ${active.accent}12, transparent)`,
                        }}
                      >
                        <div className="bg-background/95 ring-foreground/10 relative size-full overflow-hidden rounded-2xl shadow-xl ring-1">
                          <Image
                            src={active.image}
                            alt={`${active.company} product`}
                            fill
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="object-contain p-2.5 md:p-3"
                          />
                        </div>
                      </div>
                    ) : (
                      <div
                        className="absolute inset-0 flex flex-col items-center justify-center gap-5"
                        style={{
                          background: `radial-gradient(ellipse 90% 90% at 50% 0%, ${active.accent}22, transparent 70%), linear-gradient(160deg, ${active.accent}14, transparent)`,
                        }}
                      >
                        <div className="bg-background/80 ring-border grid size-24 place-items-center rounded-3xl shadow-lg ring-1 backdrop-blur">
                          <img
                            src={active.logo}
                            alt=""
                            className="size-14 object-contain"
                          />
                        </div>
                        <div className="text-muted-foreground flex items-center gap-1.5 text-sm font-medium">
                          <Sparkles className="size-4" aria-hidden="true" />
                          {active.highlight}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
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

                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <p className="text-muted-foreground text-sm/relaxed md:text-base/relaxed">
                      {t(`items.${active.id}`)}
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
                  </motion.div>
                </AnimatePresence>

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
      </div>
    </section>
  );
}
