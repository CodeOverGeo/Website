import { SpeakerReel, Testimonial } from './content.models';

/** dev.to account behind /writing (#54). The snapshot lives in writing.snapshot.ts. */
export const DEVTO_PROFILE_URL = 'https://dev.to/giovanni_rufinogeo_77b';
export const DEVTO_API_URL = 'https://dev.to/api/articles?username=giovanni_rufinogeo_77b&per_page=100';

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
