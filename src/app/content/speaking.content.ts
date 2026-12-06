import { Headshot, SpeakerReel, SpeakingEngagement } from './content.models';

/** Notion › Speaker Kit & Media Vault › Media & Proof Assets › Past speaking engagements. */
export const SPEAKING_ENGAGEMENTS: readonly SpeakingEngagement[] = [
  {
    id: 'event-putting-ai-to-work',
    title: '"Putting AI to Work for You!"',
    detail: 'Keynote for the Mitchell Community College Small Business Center, October 30, 2026',
    href: 'https://www.ncsbc.net/workshop.aspx?ekey=330460078',
    startDate: '2026-10-30',
    attendanceMode: 'OfflineEventAttendanceMode',
    eventStatus: 'EventScheduled',
    organizer: {
      name: 'Mitchell Community College Small Business Center'
    },
    location: {
      name: 'Mitchell Community College Small Business Center',
      addressRegion: 'NC',
      addressCountry: 'US'
    }
  },
  {
    title: 'Internal AI walkthroughs',
    detail: 'For Relias departments'
  }
];

/**
 * Downloadable speaker media for /speaking and the Homepage (/) hero portrait.
 * `SPEAKER_REEL` stays null until a real speaking/explainer reel is recorded.
 * Ask before adding any partner logos.
 */
export const HERO_PORTRAIT: Headshot = {
  label: 'Horizontal editorial',
  src: '/media/giovanni-rufino-headshot-horizontal.jpg',
  webpSrc: '/media/giovanni-rufino-headshot-horizontal.webp',
  meta: '1264 x 848 · 3:2 landscape JPG',
  alt: 'Giovanni Rufino in a tailored navy blazer and white open-collar shirt against a dark auditorium stage backdrop',
  width: 1264,
  height: 848
};

export const HEADSHOTS: readonly Headshot[] = [
  {
    label: 'Vertical portrait',
    src: '/media/giovanni-rufino-headshot-vertical.jpg',
    webpSrc: '/media/giovanni-rufino-headshot-vertical.webp',
    meta: '896 x 1200 · 3:4 portrait JPG',
    alt: 'Studio portrait of Giovanni Rufino in a slate overshirt over a dark crewneck tee against a midnight-slate backdrop',
    width: 896,
    height: 1200
  },
  HERO_PORTRAIT
];

export const SPEAKER_REEL: SpeakerReel | null = null;
