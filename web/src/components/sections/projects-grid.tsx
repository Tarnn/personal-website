'use client';

import Image from 'next/image';

import { ArrowUpRight, Github } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';

export type ProjectCard = {
  name: string;
  description: string;
  url: string; // the live site, or the repo of an open-source project
  image: string; // bespoke editorial cover artwork
  tags: string[];
  source?: string; // the public repo, if there is one
  openSource?: boolean; // nothing deployed: the badge says so instead of "Live"
};

const EASE = [0.22, 1, 0.36, 1] as const;

export function ProjectsGrid({
  projects,
  profileUrl,
}: {
  projects: ProjectCard[];
  profileUrl: string;
}) {
  const t = useTranslations('projects');

  return (
    <>
      {/* Three to a row on desktop, two on tablets. A flex row rather than a
          grid so a last row that is not full sits centred. */}
      <div className="mt-14 flex flex-wrap justify-center gap-5 md:mt-16">
        {/* The project name is the card's link and covers the whole card; the
            link to the source sits above it. */}
        {projects.map((p, i) => (
          <motion.article
            key={p.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: EASE }}
            className="group border-border bg-card/75 hover:border-brand/45 relative flex w-full flex-col overflow-hidden rounded-[1.5rem] border shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
          >
            {/* Editorial cover artwork */}
            <div className="bg-muted relative aspect-[16/10] w-full overflow-hidden">
              <Image
                src={p.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/15" />

              <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-white/95 uppercase ring-1 ring-white/15 backdrop-blur-md">
                {p.openSource ? (
                  <Github className="size-3" aria-hidden="true" />
                ) : (
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
                  </span>
                )}
                {p.openSource ? t('openSource') : t('liveDemo')}
              </span>
            </div>

            {/* Card body */}
            <div className="flex flex-1 flex-col p-6">
              <h3 className="font-display group-hover:text-brand text-[1.6rem] leading-[1.15] font-light tracking-[-0.015em] transition-colors">
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-visible:after:ring-ring outline-none after:absolute after:inset-0 after:rounded-[1.5rem] focus-visible:after:ring-2"
                >
                  {p.name}
                </a>
              </h3>
              <p className="text-muted-foreground mt-2.5 line-clamp-3 flex-1 text-sm/relaxed">
                {p.description}
              </p>

              <div className="border-border mt-5 flex flex-wrap items-center gap-2 border-t pt-4">
                {p.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs font-medium"
                  >
                    {tag}
                  </span>
                ))}
                <span className="ms-auto flex items-center gap-2">
                  {p.source && (
                    <a
                      href={p.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${p.name}: ${t('viewRepo')}`}
                      title={t('viewRepo')}
                      className="text-muted-foreground hover:bg-brand/10 hover:text-brand focus-visible:ring-ring relative z-10 -my-1 grid size-8 place-items-center rounded-full transition-colors outline-none focus-visible:ring-2"
                    >
                      <Github className="size-4" aria-hidden="true" />
                    </a>
                  )}
                  <ArrowUpRight
                    className="text-brand size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      <div className="mt-10 flex justify-center">
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border-border hover:border-brand hover:text-brand focus-visible:ring-ring inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
        >
          <Github className="size-4" aria-hidden="true" />
          {t('viewAll')}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </div>
    </>
  );
}
