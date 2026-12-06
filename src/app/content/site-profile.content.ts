import type { SocialLinks } from './content.models';
import { CONTACT_EMAIL } from './contact.content';
import { DEVTO_PROFILE_URL } from './writing.content';

export type { SocialLinks } from './content.models';

export const SITE_URL = 'https://georufino.com';

export const DEFAULT_TITLE = 'Giovanni Rufino | Practical AI Keynotes & Workshops';

export const DEFAULT_DESCRIPTION =
  'Practical AI keynotes, business workshops, and one-on-one walkthroughs taught by Giovanni Rufino, a software engineer and AI Chapter Lead at Relias.';

export const OG_IMAGE = `${SITE_URL}/og-image.png`;

export const OG_IMAGE_ALT = 'Giovanni Rufino: Practical AI Keynotes, Workshops & Walkthroughs';

export const PLAYBOOK_PDF_PATH = '/ai-without-the-hype-starter-playbook.pdf';

export const SOCIAL_LINKS: SocialLinks = {
  linkedin: 'https://linkedin.com/in/giovannirufino',
  x: 'https://x.com/CodeOverGeo',
  github: 'https://github.com/CodeOverGeo',
  email: `mailto:${CONTACT_EMAIL}`
};

export interface PostalAddressProfile {
  readonly addressLocality: string;
  readonly addressRegion: string;
  readonly addressCountry: string;
}

export interface PersonProfile {
  readonly name: string;
  readonly jobTitle: string;
  readonly worksFor: string;
  readonly email: string;
  readonly address: PostalAddressProfile;
  readonly knowsAbout: readonly string[];
  readonly sameAs: readonly string[];
  readonly resumePath: string;
}

export interface ServiceArea {
  readonly type: 'State' | 'Country';
  readonly name: string;
}

export interface ServiceProfile {
  readonly name: string;
  readonly catalogName: string;
  /** Phase 1 retains `/consulting`; Phase 2 (#83) renames this to `/workshops`. */
  readonly path: string;
  readonly scopeSummary: string;
  readonly areaServed: readonly ServiceArea[];
}

export const PERSON_PROFILE: PersonProfile = {
  name: 'Giovanni Rufino',
  jobTitle: 'Software Engineer & AI Chapter Lead',
  worksFor: 'Relias',
  email: CONTACT_EMAIL,
  address: {
    addressLocality: 'Raleigh-Durham-Chapel Hill',
    addressRegion: 'NC',
    addressCountry: 'US'
  },
  knowsAbout: [
    'Practical AI Adoption',
    'AI Keynotes & Workshops',
    'Prompt Engineering',
    'AI Safety & Governance',
    'Software Engineering'
  ],
  sameAs: [
    SOCIAL_LINKS.linkedin,
    SOCIAL_LINKS.x,
    SOCIAL_LINKS.github,
    DEVTO_PROFILE_URL
  ],
  resumePath: '/Giovanni_Rufino_Resume.pdf'
};

export const SERVICE_PROFILE: ServiceProfile = {
  name: 'Giovanni Rufino: AI Keynotes, Workshops & Walkthroughs',
  catalogName: 'AI Keynotes, Workshops & Walkthroughs',
  path: '/consulting',
  scopeSummary:
    'Talks and teaching only (keynote speeches, business workshops, and one-on-one walkthroughs). Giovanni does not take on client software building, prototyping, or implementation projects.',
  areaServed: [
    { type: 'State', name: 'North Carolina' },
    { type: 'Country', name: 'United States' }
  ]
};
