import type { WritingArticle } from './content.models';

/**
 * The one dev.to feed parser (#86). Pure and framework-free on purpose: the Angular app
 * (`WritingFeed`) and the build script (`scripts/sync-writing.mjs`, through ts-loader) both
 * import it, so the prerendered snapshot and the browser refresh can never drift apart.
 */

export const DEVTO_USERNAME = 'giovanni_rufinogeo_77b';
export const DEVTO_PROFILE_URL = `https://dev.to/${DEVTO_USERNAME}`;
export const DEVTO_API_URL = `https://dev.to/api/articles?username=${DEVTO_USERNAME}&per_page=100`;

/** The fields /writing uses from a dev.to `GET /api/articles` item. Wire shape only, not exported. */
interface DevToArticle {
  readonly id: number;
  readonly title: string;
  readonly description?: string | null;
  readonly url: string;
  readonly published_timestamp: string;
  readonly reading_time_minutes: number;
  readonly tag_list?: readonly string[] | string;
}

function isDevToArticle(value: unknown): value is DevToArticle {
  if (typeof value !== 'object' || value === null) return false;
  const a = value as Record<string, unknown>;
  return (
    typeof a['id'] === 'number' &&
    typeof a['title'] === 'string' &&
    typeof a['url'] === 'string' &&
    typeof a['published_timestamp'] === 'string' &&
    typeof a['reading_time_minutes'] === 'number'
  );
}

function toWritingArticle(a: DevToArticle): WritingArticle {
  return {
    id: a.id,
    title: a.title,
    description: (a.description ?? '').replace(/\s+/g, ' ').trim(),
    url: a.url,
    publishedAt: a.published_timestamp,
    readingMinutes: a.reading_time_minutes,
    tags: Array.isArray(a.tag_list) ? [...a.tag_list] : []
  };
}

/** Newest first (ISO timestamps sort as strings). */
export function sortNewestFirst(articles: readonly WritingArticle[]): WritingArticle[] {
  return [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/**
 * Turns a raw dev.to response body into page-ready articles, newest first. Items missing the
 * fields /writing needs are skipped. Throws if the body is not an array, so callers can keep
 * what they already have instead of showing an empty list.
 */
export function parseDevToArticles(raw: unknown): WritingArticle[] {
  if (!Array.isArray(raw)) throw new Error('Unexpected dev.to response (not an array)');
  return sortNewestFirst(raw.filter(isDevToArticle).map(toWritingArticle));
}

/**
 * Combines the saved snapshot with what dev.to returns now: live data wins for the same id,
 * new posts are added, nothing in the snapshot is dropped. Newest first.
 */
export function mergeArticles(
  snapshot: readonly WritingArticle[],
  live: readonly WritingArticle[]
): WritingArticle[] {
  const byId = new Map<number, WritingArticle>();
  for (const a of snapshot) byId.set(a.id, a);
  for (const a of live) byId.set(a.id, a);
  return sortNewestFirst([...byId.values()]);
}
