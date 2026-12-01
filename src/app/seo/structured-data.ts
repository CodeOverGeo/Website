import { SPEAKER_BIOS } from '../content/bios.content';
import { CONTACT_EMAIL } from '../content/contact.content';
import { CERTIFICATIONS, CORE_STACK } from '../content/engineering.content';
import { KEYNOTES } from '../content/keynotes.content';
import { CONSULTING_INTRO, OFFERS } from '../content/offers.content';
import { SPEAKING_ENGAGEMENTS } from '../content/speaking.content';
import { DEVTO_PROFILE_URL } from '../content/writing.content';

export const SITE_URL = 'https://georufino.com';

export const DEFAULT_TITLE = 'Giovanni Rufino | Practical AI Keynotes & Workshops';

export const DEFAULT_DESCRIPTION =
  'Practical AI keynotes, business workshops, and one-on-one walkthroughs taught by Giovanni Rufino, a software engineer and AI Chapter Lead at Relias.';

export const OG_IMAGE = `${SITE_URL}/og-image.png`;

export const OG_IMAGE_ALT = 'Giovanni Rufino — Practical AI Keynotes, Workshops & Walkthroughs';

const WEBSITE_ID = `${SITE_URL}/#website`;
const PERSON_ID = `${SITE_URL}/#person`;
const SERVICE_ID = `${SITE_URL}/#service`;

const PAGE_TYPE_BY_PATH: Readonly<Record<string, string>> = {
  '/speaking': 'ProfilePage',
  '/engineering': 'ProfilePage',
  '/contact': 'ContactPage',
  '/writing': 'CollectionPage'
};

/** Normalizes a router URL to a canonical pathname without query, fragment, or trailing slash (except `/`). */
export function normalizeSeoPath(url: string): string {
  const raw = url.split(/[?#]/)[0] || '/';
  if (raw === '/') return '/';
  const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeadingSlash.length > 1 && withLeadingSlash.endsWith('/')
    ? withLeadingSlash.slice(0, -1)
    : withLeadingSlash;
}

/**
 * Builds route-aware Schema.org `@graph` JSON-LD directly from `src/app/content/`
 * constants so rendered copy and structured data stay synchronized.
 */
export function buildStructuredData(
  path: string,
  title: string,
  description: string,
  canonical: string
): Record<string, unknown> {
  const normalizedPath = normalizeSeoPath(path);
  const pageType = PAGE_TYPE_BY_PATH[normalizedPath] ?? 'WebPage';

  const pageNode: Record<string, unknown> = {
    '@type': pageType,
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: 'en-US',
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': PERSON_ID }
  };

  if (pageType === 'ProfilePage') {
    pageNode['mainEntity'] = { '@id': PERSON_ID };
  }

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      url: `${SITE_URL}/`,
      name: 'Giovanni Rufino',
      description: DEFAULT_DESCRIPTION,
      inLanguage: 'en-US',
      publisher: { '@id': PERSON_ID }
    },
    {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: 'Giovanni Rufino',
      url: `${SITE_URL}/`,
      image: OG_IMAGE,
      email: CONTACT_EMAIL,
      jobTitle: 'Software Engineer & AI Chapter Lead',
      worksFor: {
        '@type': 'Organization',
        name: 'Relias'
      },
      description: SPEAKER_BIOS[0].paragraphs.join(' '),
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Raleigh-Durham-Chapel Hill',
        addressRegion: 'NC',
        addressCountry: 'US'
      },
      knowsAbout: [
        'Practical AI Adoption',
        'AI Keynotes & Workshops',
        'Prompt Engineering',
        'AI Safety & Governance',
        'Software Engineering',
        ...CORE_STACK
      ],
      hasCredential: CERTIFICATIONS.map((cert) => ({
        '@type': 'EducationalOccupationalCredential',
        name: `Microsoft ${cert.code} ${cert.name}`,
        credentialCategory: 'certification',
        recognizedBy: {
          '@type': 'Organization',
          name: 'Microsoft'
        },
        dateCreated: String(cert.year)
      })),
      sameAs: [
        'https://linkedin.com/in/giovannirufino',
        'https://x.com/CodeOverGeo',
        'https://github.com/CodeOverGeo',
        DEVTO_PROFILE_URL
      ]
    },
    {
      '@type': 'ProfessionalService',
      '@id': SERVICE_ID,
      name: 'Giovanni Rufino — AI Keynotes, Workshops & Walkthroughs',
      url: `${SITE_URL}/consulting`,
      description: CONSULTING_INTRO,
      provider: { '@id': PERSON_ID },
      areaServed: [
        { '@type': 'State', name: 'North Carolina' },
        { '@type': 'Country', name: 'United States' }
      ],
      email: CONTACT_EMAIL,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'AI Keynotes, Workshops & Walkthroughs',
        itemListElement: OFFERS.map((offer) => ({
          '@type': 'Offer',
          name: offer.title,
          description: `${offer.scope} Deliverables: ${offer.deliverables}`,
          category: offer.title,
          url: `${SITE_URL}/consulting`,
          audience: {
            '@type': 'Audience',
            audienceType: offer.idealClient
          }
        }))
      }
    },
    pageNode
  ];

  if (normalizedPath === '/speaking') {
    const mitchellKeynote = SPEAKING_ENGAGEMENTS.find((engagement) =>
      engagement.href?.includes('ncsbc.net')
    );
    if (mitchellKeynote) {
      graph.push({
        '@type': 'EducationEvent',
        '@id': `${SITE_URL}/speaking#event-putting-ai-to-work`,
        name: mitchellKeynote.title.replace(/^"|"$/g, ''),
        description: mitchellKeynote.detail,
        startDate: '2026-10-30',
        eventAttendanceMode: 'https://schema.org/MixedEventAttendanceMode',
        eventStatus: 'https://schema.org/EventScheduled',
        location: [
          {
            '@type': 'Place',
            name: 'Mitchell Community College Small Business Center',
            address: {
              '@type': 'PostalAddress',
              addressRegion: 'NC',
              addressCountry: 'US'
            }
          },
          {
            '@type': 'VirtualLocation',
            url: mitchellKeynote.href
          }
        ],
        organizer: {
          '@type': 'Organization',
          name: 'Mitchell Community College Small Business Center'
        },
        performer: { '@id': PERSON_ID },
        url: mitchellKeynote.href
      });
    }

    graph.push({
      '@type': 'ItemList',
      '@id': `${SITE_URL}/speaking#keynotes`,
      name: 'AI Keynote Topics',
      numberOfItems: KEYNOTES.length,
      itemListElement: KEYNOTES.map((keynote, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'CreativeWork',
          '@id': `${SITE_URL}/speaking#${keynote.id}`,
          name: keynote.title,
          abstract: keynote.abstract,
          audience: {
            '@type': 'Audience',
            audienceType: keynote.idealAudience
          },
          teaches: [...keynote.takeaways],
          creator: { '@id': PERSON_ID }
        }
      }))
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph
  };
}
