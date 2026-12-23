/* eslint-disable @next/next/no-img-element */
import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Reveal } from '../reveal';
import { em, SectionHeading } from '../section-heading';
import { ServerImage } from '../server-image';

import { STUDIO, STUDIO_APPS, type StudioApp } from '@/content/portfolio';

function AppCard({
  app,
  index,
  copy,
}: {
  app: StudioApp;
  index: number;
  copy: {
    status: string;
    tagline: string;
    description: string;
    features: string[];
    platforms: string;
  };
}) {
  const isActive = app.stage === 'live' || app.stage === 'beta';

  return (
    <Reveal
      as="article"
      delay={index}
      className="editorial-card group border-border bg-card hover-brand-border elev-sm relative flex flex-col overflow-hidden rounded-[1.75rem] border transition-colors"
    >
      <div className="relative aspect-[5/4] overflow-hidden">
        <ServerImage
          src={app.image}
          alt=""
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
        />
        <div className="grad-scrim-b absolute inset-0" />

        <span className="badge-dark absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase">
          <span className="relative flex size-1.5" aria-hidden="true">
            {isActive && (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={
                isActive
                  ? 'relative inline-flex size-1.5 rounded-full bg-emerald-400'
                  : 'relative inline-flex size-1.5 rounded-full bg-amber-300'
              }
            />
          </span>
          {copy.status}
        </span>

        <div className="absolute inset-x-5 bottom-5 flex items-end gap-3.5">
          {/* Bespoke continuous Apple superellipse SVG icon — no extra double-clip */}
          <img
            src={app.icon}
            alt=""
            width={56}
            height={56}
            decoding="async"
            className="icon-shadow size-14 shrink-0 transition-transform duration-500 group-hover:-rotate-6"
          />
          <div className="min-w-0 text-white">
            <h3 className="font-display text-3xl leading-none font-light tracking-tight">
              {app.name}
            </h3>
            <p className="font-display text-white-soft mt-1.5 truncate text-[0.95rem] font-light italic">
              {copy.tagline}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <p className="text-muted-foreground text-[0.95rem]/relaxed">
          {copy.description}
        </p>
        <ul className="flex flex-wrap gap-2">
          {copy.features.map((f) => (
            <li
              key={f}
              className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs font-medium"
            >
              {f}
            </li>
          ))}
        </ul>
        <div className="border-border text-muted-foreground mt-auto flex min-h-12 items-center justify-between gap-3 border-t pt-4 font-mono text-[10.5px] leading-snug tracking-[0.14em] uppercase">
          <span>{copy.platforms}</span>
          <ArrowUpRight
            className="group-hover:text-brand size-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Whole card is the link; kept last so it sits above the content. */}
      <a
        href={app.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${app.name}: ${copy.tagline}`}
        className="focus-ring absolute inset-0 rounded-[1.75rem] outline-none"
      />
    </Reveal>
  );
}

export default async function Studio() {
  const t = await getTranslations('studio');

  return (
    <section id="studio" className="section-padding section-cv scroll-mt-24">
      <div className="container">
        <SectionHeading
          index="04"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          subtitle={t('subtitle')}
        />

        {/* Studio plate */}
        <Reveal delay={2}>
          <div className="border-border bg-card elev-sm mx-auto mt-12 flex max-w-4xl flex-col items-center justify-between gap-4 rounded-3xl border px-5 py-5 text-center sm:flex-row sm:rounded-full sm:py-2.5 sm:ps-6 sm:pe-2.5 sm:text-left md:mt-14">
            <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:gap-3">
              {/* Geometric nexus-logo.svg as a mask so it inherits foreground color */}
              <span
                role="img"
                aria-label={STUDIO.legalName}
                className="text-foreground block h-7 w-[90px] bg-current"
                style={{
                  maskImage: `url(${STUDIO.logo})`,
                  WebkitMaskImage: `url(${STUDIO.logo})`,
                  maskRepeat: 'no-repeat',
                  WebkitMaskRepeat: 'no-repeat',
                  maskSize: 'contain',
                  WebkitMaskSize: 'contain',
                  maskPosition: 'center',
                  WebkitMaskPosition: 'center',
                }}
              />
              <span
                aria-hidden
                className="bg-border hidden h-5 w-px sm:block"
              />
              <span className="text-muted-foreground font-mono text-[10.5px] tracking-[0.14em] uppercase">
                {t('studioLine')}
              </span>
            </div>
            <a
              href={STUDIO.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-brand text-brand-foreground focus-ring inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-transform outline-none hover:scale-[1.03] active:scale-95"
            >
              {t('visit')}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
          {STUDIO_APPS.map((app, i) => (
            <AppCard
              key={app.id}
              app={app}
              index={i}
              copy={{
                status: t(`apps.${app.id}.status`),
                tagline: t(`apps.${app.id}.tagline`),
                description: t(`apps.${app.id}.description`),
                features: t.raw(`apps.${app.id}.features`) as string[],
                platforms: t(`apps.${app.id}.platforms`),
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
