import { describe, expect, it } from 'vitest';

import { CONTACT_FORM_ENDPOINT, CONTACT_TRACKS, MENTORING_SESSIONS } from './contact.content';

describe('contact content', () => {
  it('posts to a Formspree form endpoint over https when sending is on', () => {
    // null is a supported "sending off" switch (the form then offers the email fallback).
    if (CONTACT_FORM_ENDPOINT !== null) {
      expect(CONTACT_FORM_ENDPOINT).toMatch(/^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/);
    }
  });

  it('links every calendar option to the giovanni-rufino Cal.com profile', () => {
    const links = [...CONTACT_TRACKS.flatMap((t) => t.calendar), ...MENTORING_SESSIONS];
    for (const link of links) {
      expect(link.href).toMatch(/^https:\/\/cal\.com\/giovanni-rufino\/[a-z-]+$/);
    }
  });

  it('offers keynote and workshop visitors the free intro call', () => {
    for (const id of ['keynote', 'workshop']) {
      const track = CONTACT_TRACKS.find((t) => t.id === id)!;
      expect(track.calendar.map((c) => c.note)).toEqual(['Free']);
    }
  });

  it('defines first-person aside heading and lead without em dashes for every track', () => {
    for (const track of CONTACT_TRACKS) {
      expect(track.asideHeading.trim().length).toBeGreaterThan(0);
      expect(track.asideLead.trim().length).toBeGreaterThan(0);
      const copy = `${track.label} ${track.summary} ${track.asideHeading} ${track.asideLead}`;
      expect(copy).not.toMatch(/\b(Giovanni|Rufino|he|his|him)\b/i);
      expect(copy).not.toContain('\u2014');
    }
  });
});
