import { describe, expect, it } from 'vitest';

import { CONTACT_TRACKS } from './contact.content';
import { ENGINEERING_INTRO } from './engineering.content';
import { DIFFERENTIATOR, HOME_HERO } from './home.content';
import { KEYNOTES } from './keynotes.content';
import { HOW_IT_WORKS, OFFERS, PRICING_RULE, WORKSHOPS_INTRO } from './offers.content';

/**
 * Site voice: every page speaks in first person ("I"). The copy-paste speaker bios
 * (`bios.content.ts`) are the one deliberate exception, so they are not checked here.
 */
const THIRD_PERSON = /\b(Giovanni|Rufino|he|his|him)\b/i;

describe('site copy voice', () => {
  const copy: Record<string, string> = {
    'home hero': HOME_HERO.subheadline.replace("I'm Giovanni Rufino", "I'm"),
    differentiator: DIFFERENTIATOR,
    'engineering intro': ENGINEERING_INTRO,
    'workshops intro': WORKSHOPS_INTRO,
    'pricing rule': PRICING_RULE,
    ...Object.fromEntries(OFFERS.map((o) => [`offer ${o.id}`, `${o.scope} ${o.deliverables} ${o.idealClient}`])),
    ...Object.fromEntries(HOW_IT_WORKS.map((step, i) => [`step ${i + 1}`, step])),
    ...Object.fromEntries(KEYNOTES.map((k) => [`keynote ${k.id}`, `${k.abstract} ${k.takeaways.join(' ')}`])),
    ...Object.fromEntries(
      CONTACT_TRACKS.map((t) => [
        `contact track ${t.id}`,
        `${t.label} ${t.summary} ${t.organizationLabel} ${t.messageLabel} ${t.asideHeading} ${t.asideLead}`
      ])
    )
  };

  for (const [name, text] of Object.entries(copy)) {
    it(`${name} is written in first person`, () => {
      expect(text).not.toMatch(THIRD_PERSON);
    });
  }
});
