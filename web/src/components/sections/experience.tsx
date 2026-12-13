import { getTranslations } from 'next-intl/server';

import {
  ExperienceTimeline,
  type ExperienceVisualProps,
} from './experience-timeline';
import { Reveal } from '../reveal';
import { em, SectionHeading } from '../section-heading';
import { getOptimizedImageProps } from '../server-image';

import {
  EXPERIENCE,
  type Experience as ExperienceItem,
} from '@/content/portfolio';

export default async function Experience() {
  const t = await getTranslations('experience');
  const impact = t.raw('impact') as { value: string; label: string }[];

  const descriptions = Object.fromEntries(
    EXPERIENCE.map((exp) => [exp.id, t(`items.${exp.id}`)]),
  ) as Record<ExperienceItem['id'], string>;

  // Pre-compute optimized AVIF/WebP image props on the server so ExperienceTimeline
  // ships zero `next/image` client runtime to the browser.
  const visuals = Object.fromEntries(
    EXPERIENCE.map((exp) => {
      const source = exp.artwork ?? exp.image;
      if (!source) return [exp.id, undefined];
      const props = getOptimizedImageProps({
        src: source,
        sizes: '(max-width: 768px) 100vw, 50vw',
      });
      return [exp.id, props];
    }),
  ) as Record<ExperienceItem['id'], ExperienceVisualProps | undefined>;

  return (
    <section
      id="experience"
      className="section-padding section-cv bg-surface-muted border-border scroll-mt-24 border-y"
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
              <div className="editorial-card border-border bg-card elev-sm h-full rounded-3xl border p-6 md:p-7">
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

        <ExperienceTimeline
          items={EXPERIENCE}
          descriptions={descriptions}
          visuals={visuals}
          labels={{
            present: t('present'),
            companiesLabel: t('companiesLabel'),
            viewScreenshot: t('viewScreenshot'),
            closeLightbox: t('closeLightbox'),
          }}
        />
      </div>
    </section>
  );
}
