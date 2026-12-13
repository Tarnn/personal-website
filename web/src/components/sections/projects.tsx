import { getTranslations } from 'next-intl/server';

import { ProjectsGrid, type ProjectCard } from './projects-grid';
import { em, SectionHeading } from '../section-heading';

import { FEATURED_PROJECTS, SOCIALS } from '@/content/portfolio';

export default async function Projects() {
  const t = await getTranslations('projects');

  const cards: ProjectCard[] = FEATURED_PROJECTS.map((p) => ({
    name: p.name,
    description: p.description,
    url: p.url,
    image: p.image,
    tags: p.tags,
    source: p.repo ? `${SOCIALS.github}/${p.repo}` : undefined,
    openSource: p.openSource,
  }));

  return (
    <section id="projects" className="section-padding section-cv scroll-mt-24">
      <div className="container">
        <SectionHeading
          index="05"
          eyebrow={t('eyebrow')}
          title={t.rich('title', { em })}
          subtitle={t('subtitle')}
        />
        <ProjectsGrid
          projects={cards}
          profileUrl={SOCIALS.github}
          labels={{
            openSource: t('openSource'),
            liveDemo: t('liveDemo'),
            viewRepo: t('viewRepo'),
            viewAll: t('viewAll'),
          }}
        />
      </div>
    </section>
  );
}
