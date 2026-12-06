import { SPEAKER_BIOS } from '../content/bios.content';
import { CERTIFICATIONS, CORE_STACK } from '../content/engineering.content';
import { KEYNOTES } from '../content/keynotes.content';
import { CONSULTING_INTRO, OFFERS } from '../content/offers.content';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  OG_IMAGE,
  OG_IMAGE_ALT,
  PERSON_PROFILE,
  SERVICE_PROFILE,
  SITE_URL
} from '../content/site-profile.content';
import { SPEAKING_ENGAGEMENTS } from '../content/speaking.content';

export { DEFAULT_DESCRIPTION, DEFAULT_TITLE, OG_IMAGE, OG_IMAGE_ALT, SITE_URL };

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
  const serviceUrl = `${SITE_URL}${SERVICE_PROFILE.path}`;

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
      name: PERSON_PROFILE.name,
      description: DEFAULT_DESCRIPTION,
      inLanguage: 'en-US',
      publisher: { '@id': PERSON_ID }
    },
    {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: PERSON_PROFILE.name,
      url: `${SITE_URL}/`,
      image: OG_IMAGE,
      email: PERSON_PROFILE.email,
      jobTitle: PERSON_PROFILE.jobTitle,
      worksFor: {
        '@type': 'Organization',
        name: PERSON_PROFILE.worksFor
      },
      description: SPEAKER_BIOS[0].paragraphs.join(' '),
      address: {
        '@type': 'PostalAddress',
        addressLocality: PERSON_PROFILE.address.addressLocality,
        addressRegion: PERSON_PROFILE.address.addressRegion,
        addressCountry: PERSON_PROFILE.address.addressCountry
      },
      knowsAbout: [...PERSON_PROFILE.knowsAbout, ...CORE_STACK],
      hasCredential: CERTIFICATIONS.map((cert) => ({
        '@type': 'EducationalOccupationalCredential',
        name: `${cert.issuer} ${cert.code} ${cert.name}`,
        credentialCategory: 'certification',
        recognizedBy: {
          '@type': 'Organization',
          name: cert.issuer
        },
        dateCreated: String(cert.year)
      })),
      sameAs: [...PERSON_PROFILE.sameAs]
    },
    {
      '@type': 'ProfessionalService',
      '@id': SERVICE_ID,
      name: SERVICE_PROFILE.name,
      url: serviceUrl,
      description: CONSULTING_INTRO,
      provider: { '@id': PERSON_ID },
      areaServed: SERVICE_PROFILE.areaServed.map((area) => ({
        '@type': area.type,
        name: area.name
      })),
      email: PERSON_PROFILE.email,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: SERVICE_PROFILE.catalogName,
        itemListElement: OFFERS.map((offer) => ({
          '@type': 'Offer',
          name: offer.title,
          description: `${offer.scope} Deliverables: ${offer.deliverables}`,
          category: offer.title,
          url: serviceUrl,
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
    for (const [index, engagement] of SPEAKING_ENGAGEMENTS.entries()) {
      if (
        !engagement.startDate ||
        !engagement.organizer ||
        !engagement.attendanceMode ||
        !engagement.location
      ) {
        continue;
      }

      const place: Record<string, unknown> = {
        '@type': 'Place',
        name: engagement.location.name,
        address: {
          '@type': 'PostalAddress',
          ...(engagement.location.addressLocality
            ? { addressLocality: engagement.location.addressLocality }
            : {}),
          ...(engagement.location.addressRegion
            ? { addressRegion: engagement.location.addressRegion }
            : {}),
          ...(engagement.location.addressCountry
            ? { addressCountry: engagement.location.addressCountry }
            : {})
        }
      };

      const eventLocation =
        engagement.attendanceMode === 'OfflineEventAttendanceMode'
          ? place
          : engagement.attendanceMode === 'OnlineEventAttendanceMode' && engagement.href
            ? { '@type': 'VirtualLocation', url: engagement.href }
            : engagement.attendanceMode === 'MixedEventAttendanceMode' && engagement.href
              ? [place, { '@type': 'VirtualLocation', url: engagement.href }]
              : place;

      const eventId = engagement.id ?? `event-${index + 1}`;
      graph.push({
        '@type': 'EducationEvent',
        '@id': `${SITE_URL}/speaking#${eventId}`,
        name: engagement.title.replace(/^"|"$/g, ''),
        description: engagement.detail,
        startDate: engagement.startDate,
        eventAttendanceMode: `https://schema.org/${engagement.attendanceMode}`,
        eventStatus: `https://schema.org/${engagement.eventStatus ?? 'EventScheduled'}`,
        location: eventLocation,
        organizer: {
          '@type': 'Organization',
          name: engagement.organizer.name,
          ...(engagement.organizer.url ? { url: engagement.organizer.url } : {})
        },
        performer: { '@id': PERSON_ID },
        ...(engagement.href ? { url: engagement.href } : {})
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
