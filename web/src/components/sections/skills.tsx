import { getTranslations } from 'next-intl/server';

import { SkillsMarquee } from './skills-marquee';
import { em, SectionHeading } from '../section-heading';

import { SKILLS } from '@/content/portfolio';

export default async function Skills() {
  const t = await getTranslations('skills');

  return (
    <section id="skills" className="section-padding section-cv scroll-mt-24">
      <div className="container">
        <SectionHeading
          index="02"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          subtitle={t('subtitle')}
        />
      </div>

      <SkillsMarquee
        skills={SKILLS}
        pauseLabel={t('pause')}
        playLabel={t('play')}
      />
    </section>
  );
}
