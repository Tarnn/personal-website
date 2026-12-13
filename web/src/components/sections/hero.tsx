import { ArrowDown, Hand, Mail, MapPin } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { HeroMeadow, HeroTypewriter, LocalClock } from './hero-islands';
import { TimeOfDaySwitch } from '../time-of-day-switch';
import { Button } from '../ui/button';

const chip =
  'border-subtle bg-glass text-ink-soft glass-md rounded-full border px-3 py-1.5';

export default async function Hero() {
  const t = await getTranslations('hero');
  const roles = t.raw('roles') as string[];
  const [first, ...rest] = t('name').split(' ');
  const todLabels = {
    label: t('tod.label'),
    cycle: t('tod.cycle'),
    morning: t('tod.morning'),
    golden: t('tod.golden'),
    night: t('tod.night'),
  };

  return (
    <section
      id="top"
      className="cursor-hand relative isolate h-svh min-h-[640px] w-full overflow-hidden"
    >
      {/* CSS sky — under the meadow, and the fallback without WebGL */}
      <div aria-hidden className="hero-sky absolute inset-0 -z-30" />
      <div aria-hidden className="hero-poster absolute inset-0 -z-30" />
      <div className="absolute inset-0 -z-20">
        <HeroMeadow />
      </div>
      <div
        aria-hidden
        className="hero-scrim pointer-events-none absolute inset-0 -z-10"
      />
      <div
        aria-hidden
        className="grad-hero-b pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28"
      />

      <div className="container flex h-full flex-col pt-28 md:pt-36 lg:pt-40">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center md:mx-0 md:items-start md:text-left">
          <h1 className="font-display mt-6 text-[clamp(4.1rem,13vw,9.25rem)] leading-[0.9] font-light tracking-[-0.035em] text-balance">
            <span className="inline-block">{first}</span>{' '}
            <em className="inline-block pr-[0.06em]">{rest.join(' ')}</em>
          </h1>

          <p className="text-ink-soft mt-5 flex h-6 items-center font-mono text-xs tracking-[0.16em] uppercase sm:text-sm">
            <span aria-hidden="true" className="text-brand mr-2">
              ◆
            </span>
            <HeroTypewriter roles={roles} />
          </p>

          <p className="text-ink-soft mt-6 hidden max-w-xl text-base/relaxed text-pretty sm:block md:text-lg/relaxed">
            {t('tagline')}
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-2.5 sm:mt-8 sm:gap-3 md:justify-start">
            <Button
              asChild
              size="lg"
              className="elev-lg rounded-full px-5 text-[15px] sm:px-6 sm:text-base"
            >
              <a href="#contact">
                <Mail className="size-4" aria-hidden="true" />
                {t('ctaContact')}
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="bg-glass border-subtle glass-md rounded-full px-5 text-[15px] sm:px-6 sm:text-base"
            >
              <a href="#experience">
                <ArrowDown className="size-4" aria-hidden="true" />
                {t('ctaWork')}
              </a>
            </Button>
          </div>
        </div>

        {/* HUD — location + clock · time of day · how to play */}
        <div className="mt-auto grid grid-cols-1 items-end gap-3 pb-5 font-mono text-[10.5px] tracking-[0.14em] uppercase md:grid-cols-[1fr_auto_1fr] md:pb-7">
          <div className="hidden md:flex">
            <span className={`${chip} inline-flex items-center gap-2`}>
              <MapPin className="text-brand size-3.5" aria-hidden="true" />
              {t('basedIn')}
              <LocalClock />
            </span>
          </div>
          <div className="flex flex-col items-center gap-2.5">
            <TimeOfDaySwitch
              labels={todLabels}
              className="font-sans tracking-normal normal-case"
            />
            <span className="text-muted-foreground md:hidden">
              {t('hintTouch')}
            </span>
          </div>
          <div className="hidden justify-end md:flex">
            <span className={`${chip} inline-flex items-center gap-2`}>
              <Hand className="text-brand size-3.5" aria-hidden="true" />
              {t('hint')}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
