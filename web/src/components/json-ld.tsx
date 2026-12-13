import {
  EXPERIENCE,
  PROFILE,
  SKILLS,
  SOCIALS,
  STUDIO,
} from '@/content/portfolio';
import { locales, type Locale } from '@/i18n/config';

const SITE_URL = 'https://www.tarnnn.com';
const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const DEFAULT_DESCRIPTION =
  'Senior software engineer at Adobe working in Java, Spring Boot, React and the cloud. Previously at Handshake, Intuit, RBC, NCR and Rogers.';

const KNOWS_ABOUT = Array.from(
  new Set([
    ...SKILLS.map((skill) => skill.name),
    'Next.js',
    'Ruby on Rails',
    'Microservices',
    'Cloud Architecture',
    'Full Stack Development',
  ]),
);

export function JsonLd({
  locale,
  description = DEFAULT_DESCRIPTION,
}: {
  locale?: Locale;
  description?: string;
} = {}) {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: PROFILE.name,
        alternateName: PROFILE.shortName,
        url: SITE_URL,
        image: new URL(PROFILE.photo, SITE_URL).toString(),
        email: `mailto:${PROFILE.email}`,
        jobTitle: PROFILE.title,
        worksFor: { '@type': 'Organization', name: EXPERIENCE[0].company },
        alumniOf: [
          { '@type': 'CollegeOrUniversity', name: 'Sheridan College' },
          { '@type': 'CollegeOrUniversity', name: 'University of Waterloo' },
        ],
        knowsAbout: KNOWS_ABOUT,
        sameAs: [SOCIALS.github, SOCIALS.linkedin, SOCIALS.x],
        // Independent app studio (see the Studio section).
        affiliation: {
          '@type': 'Organization',
          name: STUDIO.legalName,
          url: STUDIO.url,
        },
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: SITE_URL,
        name: PROFILE.name,
        description,
        inLanguage: locale ?? [...locales],
        author: { '@id': PERSON_ID },
        publisher: { '@id': PERSON_ID },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
