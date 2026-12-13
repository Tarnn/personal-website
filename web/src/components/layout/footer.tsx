import type { SVGProps } from 'react';

import { Github, Linkedin } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Wordmark } from '../ui/wordmark';

import { NAV_LINKS, PROFILE, SOCIALS } from '@/content/portfolio';

const toRootHref = (href: string) => (href.startsWith('#') ? `/${href}` : href);

function XIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default async function Footer() {
  const t = await getTranslations();
  const year = new Date().getFullYear();

  const socials = [
    { href: SOCIALS.github, label: 'GitHub', icon: Github },
    { href: SOCIALS.linkedin, label: 'LinkedIn', icon: Linkedin },
    { href: SOCIALS.x, label: 'X (Twitter)', icon: XIcon },
  ];

  return (
    <footer className="bg-footer-background text-background dark:text-foreground border-faint border-t">
      <div className="container py-14 md:py-16">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Wordmark tone="light" />
            <p className="mt-4 text-sm/relaxed opacity-75">
              {t('footer.tagline')}
            </p>
            <a
              href={`mailto:${PROFILE.email}`}
              className="hover:text-brand focus-ring mt-4 inline-block rounded-sm text-sm opacity-90 transition-colors outline-none"
            >
              {PROFILE.email}
            </a>
          </div>

          <div className="flex flex-col gap-6">
            <nav
              aria-label={t('footer.navLabel')}
              className="flex flex-wrap gap-x-6 gap-y-2"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={toRootHref(link.href)}
                  className="hover:text-brand focus-ring rounded-sm text-sm opacity-80 transition-colors outline-none"
                >
                  {t(`nav.${link.id}`)}
                </a>
              ))}
            </nav>
            <div className="flex gap-3 md:justify-end">
              {socials.map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="border-faint hover:border-brand hover:text-brand focus-ring grid size-10 place-items-center rounded-full border transition-colors outline-none"
                >
                  <Icon className="size-[18px]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="border-faint mt-12 flex flex-col items-center justify-between gap-3 border-t pt-6 text-xs opacity-65 md:flex-row md:pe-16">
          <p>
            © {year} {PROFILE.name}. {t('footer.rights')}
          </p>
          <p>{t('footer.builtWith')}</p>
        </div>
      </div>
    </footer>
  );
}
