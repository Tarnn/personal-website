import { ArrowUpRight, Linkedin, Mail } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { ContactForm, type ContactFormLabels } from './contact-form';
import { CopyEmailButton } from './copy-email-button';
import { Reveal } from '../reveal';
import { em } from '../section-heading';

import { PROFILE, SOCIALS } from '@/content/portfolio';
import type { Locale } from '@/i18n/config';

export default async function Contact() {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations('contact'),
  ]);

  const formLabels: ContactFormLabels = {
    name: t('form.name'),
    email: t('form.email'),
    message: t('form.message'),
    namePlaceholder: t('form.namePlaceholder'),
    emailPlaceholder: t('form.emailPlaceholder'),
    messagePlaceholder: t('form.messagePlaceholder'),
    send: t('form.send'),
    sending: t('form.sending'),
    successTitle: t('form.successTitle'),
    success: t('form.success'),
    sendAnother: t('form.sendAnother'),
  };

  return (
    <section id="contact" className="section-padding section-cv scroll-mt-24">
      <div className="container">
        <Reveal className="border-border relative isolate overflow-hidden rounded-[2rem] border p-6 pb-20 md:p-12 md:pb-24 lg:p-16 lg:pb-28">
          {/* Glowing horizon — the meadow's sun, setting behind the card */}
          <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
            <div className="bg-surface-card absolute inset-0" />
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  'radial-gradient(ellipse 70% 55% at 50% 115%, color-mix(in srgb, var(--brand) 26%, transparent), transparent 70%)',
              }}
            />
            <div
              className="absolute top-[86%] left-1/2 aspect-square w-[160%] -translate-x-1/2 rounded-full md:top-[80%] md:w-[120%]"
              style={{
                boxShadow:
                  '0 0 0 1.5px color-mix(in srgb, var(--brand) 75%, white), 0 -4px 50px 4px color-mix(in srgb, var(--brand) 45%, transparent), inset 0 10px 90px 8px color-mix(in srgb, var(--brand) 20%, transparent)',
              }}
            />
          </div>

          <div className="grid gap-10 md:grid-cols-2 md:gap-14">
            {/* Left: pitch + quick methods */}
            <div className="flex flex-col">
              <span className="text-muted-foreground inline-flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] uppercase">
                <span className="text-brand">07</span>
                <span aria-hidden className="bg-border h-px w-8" />
                {t('eyebrow')}
              </span>
              <h2 className="font-display mt-6 max-w-md text-[2.6rem] leading-[1.02] font-light tracking-[-0.025em] text-balance md:text-6xl">
                {t.rich('title', { em })}
              </h2>
              <p className="text-muted-foreground mt-5 max-w-md text-base text-pretty md:text-lg">
                {t('subtitle')}
              </p>

              <div className="mt-8 flex flex-col gap-3">
                {/* Email card + one-click Copy email button (siblings, valid HTML) */}
                <div className="border-border bg-glass hover-brand-border flex items-center gap-2 rounded-2xl border p-2 pr-3 transition-colors">
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="group focus-ring flex min-w-0 flex-1 items-center gap-4 rounded-xl p-2 outline-none"
                  >
                    <span className="brand-tint text-brand grid size-10 shrink-0 place-items-center rounded-lg">
                      <Mail className="size-5" aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-medium">
                        {t('emailButton')}
                      </span>
                      <span className="text-muted-foreground truncate text-xs">
                        {PROFILE.email}
                      </span>
                    </span>
                  </a>
                  <CopyEmailButton
                    email={PROFILE.email}
                    copyLabel={t('copyEmail')}
                    copiedLabel={t('emailCopied')}
                  />
                </div>

                {/* LinkedIn card */}
                <a
                  href={SOCIALS.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group border-border bg-glass hover-brand-border focus-ring flex items-center gap-4 rounded-2xl border p-4 transition-colors outline-none"
                >
                  <span className="brand-tint text-brand grid size-10 shrink-0 place-items-center rounded-lg">
                    <Linkedin className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-medium">
                      {t('linkedinButton')}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      in/taranjit-kang
                    </span>
                  </span>
                  <ArrowUpRight
                    className="text-muted-foreground group-hover:text-brand size-4 transition-colors"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>

            {/* Right: working form */}
            <ContactForm locale={locale as Locale} labels={formLabels} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
