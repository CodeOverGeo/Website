import { SpeakerReel, Testimonial } from './content.models';

/* dev.to account, URLs, and parsing live in writing.feed.ts; the snapshot in writing.snapshot.ts. */

/** Business-owner section lead resource; description from the playbook's own meta description. */
export const PLAYBOOK_FEATURE = {
  title: 'AI Without the Hype: The Starter Playbook',
  description:
    'A free starter playbook for small business owners: four guardrails, a business context template, and starter prompts for eight jobs AI can do for you.',
  context: 'Written as the companion to my Mitchell Community College Small Business Center keynote.',
  href: '/ai'
} as const;

/**
 * Short AI explainer clips (privacy-friendly embed URLs, see `reel-embed`). Still unchecked in
 * Notion, so empty: the section stays off the page until a real clip is added here.
 */
export const EXPLAINER_CLIPS: readonly SpeakerReel[] = [];

/**
 * Audience and client quotes, published with permission. Still unchecked in Notion, so empty:
 * the section stays off the page until a real quote is added here. Never add placeholders.
 */
export const TESTIMONIALS: readonly Testimonial[] = [];
