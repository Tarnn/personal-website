/* eslint-disable @next/next/no-img-element */
import { Linkedin } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Reveal } from '../reveal';
import { em, SectionHeading } from '../section-heading';

import { TESTIMONIALS } from '@/content/portfolio';

export default async function Testimonials() {
  const t = await getTranslations('testimonials');

  return (
    <section
      id="testimonials"
      className="section-padding section-cv scroll-mt-24"
    >
      <div className="container">
        <SectionHeading
          index="06"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          subtitle={t('subtitle')}
        />

        <div className="mt-14 grid gap-5 md:mt-16 md:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((item, i) => (
            <Reveal
              key={item.name}
              as="figure"
              delay={i % 3}
              className="editorial-card border-border bg-card hover-brand-border elev-sm flex flex-col rounded-3xl border p-6 transition-colors md:p-7"
            >
              <span
                aria-hidden="true"
                className="font-display text-brand block h-10 text-7xl leading-none font-light italic"
              >
                &ldquo;
              </span>
              <blockquote className="text-ink-soft mt-3 flex-1 text-[0.95rem]/relaxed">
                {item.quote}
              </blockquote>
              <figcaption className="border-border mt-5 flex items-center gap-3 border-t pt-4">
                <img
                  src={item.avatar}
                  alt={item.name}
                  width={44}
                  height={44}
                  loading="lazy"
                  decoding="async"
                  className="size-11 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">
                    {item.name}
                  </div>
                  <div className="text-muted-foreground truncate text-xs">
                    {item.occupation}
                  </div>
                </div>
                <a
                  href={item.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('linkedinLabel', { name: item.name })}
                  className="text-muted-foreground hover:text-brand hover:border-brand border-border focus-ring grid size-9 shrink-0 place-items-center rounded-full border transition-colors outline-none"
                >
                  <Linkedin className="size-4" aria-hidden="true" />
                </a>
              </figcaption>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
