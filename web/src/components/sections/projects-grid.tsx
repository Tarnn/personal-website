import { ArrowUpRight, Github } from 'lucide-react';

import { Reveal } from '../reveal';
import { ServerImage } from '../server-image';

export type ProjectCard = {
  name: string;
  description: string;
  url: string; // the live site, or the repo of an open-source project
  image: string; // bespoke editorial cover artwork
  tags: string[];
  source?: string; // the public repo, if there is one
  openSource?: boolean; // nothing deployed: the badge says so instead of "Live"
};

export type ProjectsGridLabels = {
  openSource: string;
  liveDemo: string;
  viewRepo: string;
  viewAll: string;
};

export function ProjectsGrid({
  projects,
  profileUrl,
  labels,
}: {
  projects: ProjectCard[];
  profileUrl: string;
  labels: ProjectsGridLabels;
}) {
  return (
    <>
      {/* Three to a row on desktop, two on tablets. A flex row rather than a
          grid so a last row that is not full sits centred. */}
      <div className="mt-14 flex flex-wrap justify-center gap-5 md:mt-16">
        {/* The project name is the card's link and covers the whole card; the
            link to the source sits above it. */}
        {projects.map((p, i) => (
          <Reveal
            key={p.name}
            as="article"
            delay={i % 3}
            className="editorial-card card-lift group border-border bg-card hover-brand-border elev-sm relative flex w-full flex-col overflow-hidden rounded-3xl border md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
          >
            {/* Editorial cover artwork */}
            <div className="bg-muted relative aspect-[16/10] w-full overflow-hidden">
              <ServerImage
                src={p.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
              />
              <div className="grad-scrim-b absolute inset-0" />

              <span className="badge-dark absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase">
                {p.openSource ? (
                  <Github className="size-3" aria-hidden="true" />
                ) : (
                  <span className="relative flex size-1.5" aria-hidden="true">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
                  </span>
                )}
                {p.openSource ? labels.openSource : labels.liveDemo}
              </span>
            </div>

            {/* Card body */}
            <div className="flex flex-1 flex-col p-6">
              <h3 className="font-display group-hover:text-brand text-[1.6rem] leading-[1.15] font-light tracking-[-0.015em] transition-colors">
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stretched-link outline-none"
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
                      aria-label={`${p.name}: ${labels.viewRepo}`}
                      title={labels.viewRepo}
                      className="text-muted-foreground hover-brand-tint hover:text-brand focus-ring relative z-10 -my-1 grid size-8 place-items-center rounded-full transition-colors outline-none"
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
          </Reveal>
        ))}
      </div>

      <div className="mt-10 flex justify-center">
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border-border hover:border-brand hover:text-brand focus-ring inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors outline-none"
        >
          <Github className="size-4" aria-hidden="true" />
          {labels.viewAll}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </div>
    </>
  );
}
