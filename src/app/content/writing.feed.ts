import { WritingArticle } from './content.models';

/** The fields /writing uses from a dev.to `GET /api/articles` item. */
export interface DevToArticle {
  readonly id: number;
  readonly title: string;
  readonly description: string | null;
  readonly url: string;
  readonly published_timestamp: string;
  readonly reading_time_minutes: number;
  readonly tag_list: readonly string[] | string;
}

/** Same mapping as scripts/sync-writing.mjs, so snapshot and live data look alike. */
export function toWritingArticle(a: DevToArticle): WritingArticle {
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
  return [...byId.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
