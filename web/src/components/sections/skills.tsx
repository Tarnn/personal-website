'use client';

/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from 'react';

import { useTranslations } from 'next-intl';

import { em, SectionHeading } from '../section-heading';

import { SKILLS, type Skill } from '@/content/portfolio';
import usePrefersReducedMotion from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/lib/utils';

function SkillPill({ skill }: { skill: Skill }) {
  return (
    <div className="border-border bg-card/75 hover:border-brand/50 group/pill flex shrink-0 items-center gap-3 rounded-full border py-2.5 ps-2.5 pe-5 shadow-sm backdrop-blur-sm transition-colors">
      <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1.5 ring-1 ring-black/8">
        <img
          src={skill.logo}
          alt=""
          width={20}
          height={20}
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

function Marquee({
  items,
  direction = 'left',
  duration = 40,
}: {
  items: Skill[];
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

export default function Skills() {
  const t = useTranslations('skills');
  const reducedMotion = usePrefersReducedMotion();
  const half = Math.ceil(SKILLS.length / 2);
  const row1 = SKILLS.slice(0, half);
  const row2 = SKILLS.slice(half);

  return (
    <section id="skills" className="section-padding scroll-mt-24">
      <div className="container">
        <SectionHeading
          index="02"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          subtitle={t('subtitle')}
        />
      </div>

      {reducedMotion ? (
        <ul className="container mt-12 flex flex-wrap justify-center gap-3 md:mt-16">
          {SKILLS.map((skill) => (
            <li key={skill.name}>
              <SkillPill skill={skill} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="relative mt-12 flex flex-col gap-4 md:mt-16">
          {/* edge fades */}
          <div className="from-background pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r to-transparent md:w-32" />
          <div className="from-background pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l to-transparent md:w-32" />
          <Marquee items={row1} direction="left" duration={38} />
          <Marquee items={row2} direction="right" duration={44} />
        </div>
      )}
    </section>
  );
}
