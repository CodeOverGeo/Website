/**
 * Shapes for the site copy in `src/app/content/`.
 * Source of truth for the copy itself is the Notion "georufino.com Redesign Hub"
 * (local backup: `docs/notion-redesign-hub.md`). Change copy there first.
 */

/** One of the three paid teaching offers. Talks and teaching only, never build work. */
export interface Offer {
  readonly id: 'keynote' | 'workshop' | 'walkthrough';
  readonly title: string;
  readonly scope: string;
  readonly deliverables: string;
  readonly idealClient: string;
}

export interface Keynote {
  readonly id: string;
  readonly title: string;
  readonly idealAudience: string;
  readonly abstract: string;
  readonly takeaways: readonly [string, string, string];
}

export interface SpeakerBio {
  readonly id: 'short' | 'standard' | 'extended';
  readonly label: string;
  /** Target word count from Notion (50 / 150 / 300). */
  readonly targetWords: number;
  /** One string per paragraph. */
  readonly paragraphs: readonly string[];
}

/** A credential line. `lead` renders bold; `href` makes the whole line a link. */
export interface ProofPoint {
  readonly lead: string;
  readonly detail: string;
  readonly href?: string;
}

export interface EngineeringProject {
  readonly title: string;
  readonly summary: string;
  /** Public link, only for work that is publicly visible (internal Relias work has none). */
  readonly link?: { readonly label: string; readonly href: string };
}

export interface SocialLinks {
  readonly linkedin: string;
  readonly x: string;
  readonly github: string;
  readonly email: string;
}

export interface Certification {
  readonly code: string;
  readonly name: string;
  readonly year: number;
  readonly issuer: string;
}

export type EventAttendanceMode =
  | 'OfflineEventAttendanceMode'
  | 'OnlineEventAttendanceMode'
  | 'MixedEventAttendanceMode';

export type EventStatus =
  | 'EventScheduled'
  | 'EventCancelled'
  | 'EventPostponed'
  | 'EventRescheduled';

export interface EventOrganizer {
  readonly name: string;
  readonly url?: string;
}

export interface EventLocation {
  readonly name: string;
  readonly addressLocality?: string;
  readonly addressRegion?: string;
  readonly addressCountry?: string;
}

export interface SpeakingEngagement {
  readonly id?: string;
  readonly title: string;
  readonly detail: string;
  readonly href?: string;
  /** ISO 8601 date (`YYYY-MM-DD`), matching the visible `detail` date. */
  readonly startDate?: string;
  readonly attendanceMode?: EventAttendanceMode;
  readonly eventStatus?: EventStatus;
  readonly organizer?: EventOrganizer;
  readonly location?: EventLocation;
}

export interface Headshot {
  readonly label: string;
  /** Path under `public/`, e.g. `/media/giovanni-rufino-headshot-vertical.jpg`. */
  readonly src: string;
  /** Optional WebP companion for `<picture>` display while `src` serves the JPG download. */
  readonly webpSrc?: string;
  /** Dimensions and aspect summary shown in the speaker kit card. */
  readonly meta?: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

export interface SpeakerReel {
  readonly title: string;
  /**
   * Privacy-friendly embed URL: `https://www.youtube-nocookie.com/embed/<id>` or
   * `https://player.vimeo.com/video/<id>`. Anything else is not embedded (see `reel-embed`).
   */
  readonly embedUrl: string;
}

/** One dev.to article, as saved by `npm run sync:writing` and refreshed in the browser. */
export interface WritingArticle {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly url: string;
  /** ISO timestamp from dev.to. */
  readonly publishedAt: string;
  readonly readingMinutes: number;
  readonly tags: readonly string[];
}

/** A real audience or client quote, published with permission. */
export interface Testimonial {
  readonly quote: string;
  readonly name: string;
  /** Role and organization, e.g. "Owner, Example Bakery". */
  readonly role: string;
  /** Where they heard me, e.g. "Mitchell CC keynote, October 2026". */
  readonly context?: string;
}
