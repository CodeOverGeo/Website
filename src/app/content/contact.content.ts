/**
 * /contact intake (#53). Three tracks from DESIGN.md §6; copy is first person (site voice).
 * Calendar links come from Cal.com (checked 2026-11-28 via the Cal.com API).
 */

export type ContactTrackId = 'workshop' | 'keynote' | 'engineering';

export interface CalendarLink {
  readonly title: string;
  readonly minutes: number;
  readonly href: string;
  /** Plain-language note, e.g. "Free" or "Paid, booked on Cal.com". */
  readonly note: string;
}

export interface ContactTrack {
  readonly id: ContactTrackId;
  readonly label: string;
  readonly summary: string;
  /** Label for the shared "organization" field, worded for this track. */
  readonly organizationLabel: string;
  /** Label for the required message field. */
  readonly messageLabel: string;
  /** Heading and lead shown in the aside beside the form when this track is selected. */
  readonly asideHeading: string;
  readonly asideLead: string;
  /** Calendar options shown beside the form and again after a successful send. */
  readonly calendar: readonly CalendarLink[];
}

/**
 * Formspree form "georufino.com contact" (created 2026-11-28). Public by design: it is visible in the page.
 * Set to null to switch sending off; the form then shows the email fallback instead.
 */
export const CONTACT_FORM_ENDPOINT: string | null = 'https://formspree.io/f/mdegvdwr';

export const CONTACT_EMAIL = 'grufino@georufino.com';

const INTRO_CALL: CalendarLink = {
  title: 'Event & Workshop Intro Call',
  minutes: 30,
  href: 'https://cal.com/giovanni-rufino/intro-call',
  note: 'Free'
};

/** The paid mentoring sessions that used to sit behind the site-wide "Book a Session" button. */
export const MENTORING_SESSIONS: readonly CalendarLink[] = [
  { title: 'Quick Chat', minutes: 30, href: 'https://cal.com/giovanni-rufino/quick-chat', note: 'Paid, booked on Cal.com' },
  { title: '1:1 Mentorship', minutes: 60, href: 'https://cal.com/giovanni-rufino/mentorship', note: 'Paid, booked on Cal.com' },
  { title: 'Career Guidance', minutes: 60, href: 'https://cal.com/giovanni-rufino/career-guidance', note: 'Paid, booked on Cal.com' }
];

export const CONTACT_TRACKS: readonly ContactTrack[] = [
  {
    id: 'workshop',
    label: 'Workshops & Walkthroughs',
    summary: 'A hands-on workshop for your team, or a private one-on-one walkthrough.',
    organizationLabel: 'Company or team',
    messageLabel: 'What do you want people to be able to do afterward?',
    asideHeading: 'Prefer to talk first?',
    asideLead: 'Book a free 30-minute call to plan your workshop or walkthrough.',
    calendar: [INTRO_CALL]
  },
  {
    id: 'keynote',
    label: 'Book a Keynote',
    summary: 'A keynote for your conference, Small Business Center event, chamber or offsite.',
    organizationLabel: 'Organization or event host',
    messageLabel: 'Tell me about the event and who will be in the audience',
    asideHeading: 'Prefer to talk first?',
    asideLead: 'Book a free 30-minute call to plan your keynote.',
    calendar: [INTRO_CALL]
  },
  {
    id: 'engineering',
    label: 'Engineering & Recruiting',
    summary: 'Engineering roles, advisory conversations, or mentoring.',
    organizationLabel: 'Company',
    messageLabel: 'What would you like to talk about?',
    asideHeading: 'Mentoring sessions',
    asideLead: 'Paid one-on-one sessions for engineers, booked and paid on Cal.com.',
    calendar: MENTORING_SESSIONS
  }
];

export const AUDIENCE_SIZES = ['Under 25', '25–100', '100–500', '500+', 'Not sure yet'] as const;
export const GROUP_SIZES = ['Just me', '2–10', '11–25', '26–50', 'More than 50'] as const;
export const EVENT_FORMATS = ['In person', 'Online', 'Not sure yet'] as const;
export const SESSION_TYPES = ['Team workshop', 'One-on-one walkthrough'] as const;
export const ENGINEERING_TOPICS = ['Engineering role', 'Advisory conversation', 'Something else'] as const;
