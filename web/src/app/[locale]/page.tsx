import { notFound } from 'next/navigation';

import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

import About from '@/components/sections/about';
import Contact from '@/components/sections/contact';
import Experience from '@/components/sections/experience';
import Hero from '@/components/sections/hero';
import Projects from '@/components/sections/projects';
import Skills from '@/components/sections/skills';
import Studio from '@/components/sections/studio';
import Testimonials from '@/components/sections/testimonials';
import { locales } from '@/i18n/config';

export const dynamic = 'force-static';
export const dynamicParams = false;

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <>
      <Hero />
      <About />
      <Skills />
      <Experience />
      <Studio />
      <Projects />
      <Testimonials />
      <Contact />
    </>
  );
}
