/* eslint-disable @next/next/no-img-element */
import { MapPin } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { CountUp } from '../count-up';
import { GrassSilhouette } from '../grass-silhouette';
import { Reveal } from '../reveal';
import { em, SectionHeading } from '../section-heading';
import { ServerImage } from '../server-image';

import { EXPERIENCE, PROFILE } from '@/content/portfolio';
import { TIMES_OF_DAY } from '@/lib/time-of-day';

// Numeric values animate; `null` means a localized word (about.statValues).
const STATS = [
  { key: 'years', value: '10+' },
  { key: 'companies', value: '6' },
  { key: 'industries', value: '4' },
  { key: 'users', value: null },
] as const;

/** Arched "window" onto the current sky, with Tarn standing in the meadow. */
function PortraitWindow({
  currentlyAt,
  location,
}: {
  currentlyAt: string;
  location: string;
}) {
  const current = EXPERIENCE[0]; // most recent role

  return (
    <div className="group relative w-fit">
      {/* Ambient glow keyed to the time of day */}
      <div
        aria-hidden
        className="orb-blur absolute inset-x-6 top-10 bottom-0 rounded-full opacity-70"
        style={{ background: 'var(--sun-glow)' }}
      />

      <div className="border-subtle elev-2xl relative aspect-[4/5] w-[17.5rem] overflow-hidden rounded-t-[999px] rounded-b-[2.25rem] border md:w-[21rem]">
        <div aria-hidden className="hero-sky absolute inset-0" />
        {/* Sun / moon orb with gentle CSS float + subtle scroll-driven parallax */}
        <div
          aria-hidden
          className="diorama-parallax-orb absolute top-[15%] left-[17%]"
        >
          <div
            className="diorama-float-orb size-11 rounded-full md:size-14"
            style={{
              background: 'var(--sun-disc)',
              boxShadow: '0 0 60px 22px var(--sun-glow)',
            }}
          />
        </div>
        {/* One graded portrait per time of day. Inactive ones are
            display:none and lazy, so only the current grade downloads. */}
        <div className="absolute bottom-0 left-1/2 aspect-square w-[94%] -translate-x-1/2 transition-transform duration-700 ease-out group-hover:scale-[1.03]">
          {TIMES_OF_DAY.map((tod) => (
            <ServerImage
              key={tod}
              src={PROFILE.portrait[tod]}
              alt={PROFILE.name}
              fill
              sizes="(max-width: 768px) 264px, 316px"
              className={`tod-${tod} object-contain`}
            />
          ))}
          {/* Rim light from the sun, masked in CSS to the active TOD portrait */}
          <div aria-hidden className="portrait-rim absolute inset-0" />
        </div>
        {/* Grass in front, so he's standing in the meadow */}
        <GrassSilhouette className="absolute inset-x-0 -bottom-px h-[22%] w-full" />
      </div>

      {/* Floating "currently at" badge using crisp standalone Adobe mark */}
      <div className="diorama-float-badge bg-glass-strong hairline elev-lg absolute top-[22%] -right-4 flex items-center gap-2 rounded-2xl px-3 py-2 md:-right-10">
        <span className="grid size-7 place-items-center rounded-lg bg-white">
          <img
            src={current.badgeLogo ?? current.logo}
            alt={current.company}
            width={20}
            height={20}
            loading="lazy"
            decoding="async"
            className="size-5 object-contain"
          />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-muted-foreground text-[10px]">
            {currentlyAt}
          </span>
          <span className="text-xs font-semibold">{current.company}</span>
        </span>
      </div>

      {/* Location badge */}
      <div className="bg-glass-strong hairline glass-md elev-lg absolute -bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap">
        <MapPin className="text-brand size-4" aria-hidden="true" />
        {location}
      </div>
    </div>
  );
}

export default async function About() {
  const t = await getTranslations('about');

  return (
    <section id="about" className="section-padding section-cv scroll-mt-24">
      <div className="container">
        <SectionHeading
          index="01"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          align="center"
        />

        <div className="mt-16 grid items-center gap-16 md:mt-20 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Reveal className="flex justify-center md:justify-start">
            <PortraitWindow
              currentlyAt={t('currentlyAt')}
              location={t('location')}
            />
          </Reveal>

          <div className="flex flex-col gap-5">
            {(['p1', 'p2', 'p3', 'p4'] as const).map((p, i) => (
              <Reveal key={p} delay={i}>
                <p
                  className={
                    i === 0
                      ? 'text-ink-soft text-lg/relaxed md:text-xl/relaxed'
                      : 'text-muted-foreground text-base/relaxed md:text-lg/relaxed'
                  }
                >
                  {t(p)}
                </p>
              </Reveal>
            ))}

            <Reveal delay={4}>
              <dl className="border-border mt-4 grid grid-cols-2 gap-x-4 gap-y-7 border-t pt-8 sm:grid-cols-4">
                {STATS.map((stat) => (
                  // dt before dd for valid markup; column-reverse puts the
                  // number on top visually.
                  <div key={stat.key} className="flex flex-col-reverse">
                    <dt className="text-muted-foreground mt-2 font-mono text-[10.5px] tracking-[0.14em] uppercase">
                      {t(`stats.${stat.key}`)}
                    </dt>
                    <dd className="font-display text-gradient-brand text-[2.6rem] leading-none font-light md:text-5xl">
                      <CountUp
                        value={
                          stat.value === null
                            ? t(`statValues.${stat.key}`)
                            : stat.value
                        }
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
