'use client';

/* eslint-disable @next/next/no-img-element */
import { Linkedin } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';

import { em, SectionHeading } from '../section-heading';

import { TESTIMONIALS } from '@/content/portfolio';

export default function Testimonials() {
  const t = useTranslations('testimonials');

  return (
    <section id="testimonials" className="section-padding scroll-mt-24">
      <div className="container">
        <SectionHeading
          index="06"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          subtitle={t('subtitle')}
        />

        <div className="mt-14 grid gap-5 md:mt-16 md:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((item, i) => (
            <motion.figure
              key={item.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.08 }}
              className="border-border bg-card/75 hover:border-brand/40 flex flex-col rounded-3xl border p-6 shadow-sm backdrop-blur-sm transition-colors md:p-7"
            >
              <span
                aria-hidden
                className="font-display text-brand block h-10 text-7xl leading-none italic"
              >
                &ldquo;
              </span>
              <blockquote className="text-foreground/80 mt-3 flex-1 text-[0.95rem]/relaxed">
                {item.quote}
              </blockquote>
              <figcaption className="border-border mt-5 flex items-center gap-3 border-t pt-4">
                <img
                  src={item.avatar}
                  alt={item.name}
                  loading="lazy"
                  className="size-11 rounded-full object-cover"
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
                  aria-label={`${item.name} on LinkedIn`}
                  className="text-muted-foreground hover:text-brand hover:border-brand border-border focus-visible:ring-ring grid size-9 shrink-0 place-items-center rounded-full border transition-colors outline-none focus-visible:ring-2"
                >
                  <Linkedin className="size-4" aria-hidden="true" />
                </a>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
