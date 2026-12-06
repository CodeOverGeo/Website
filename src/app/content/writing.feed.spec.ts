import { describe, expect, it } from 'vitest';

import { WritingArticle } from './content.models';
import { DEVTO_API_URL, DEVTO_PROFILE_URL, mergeArticles, parseDevToArticles } from './writing.feed';

const article = (id: number, publishedAt: string, title = `Post ${id}`): WritingArticle => ({
  id,
  title,
  description: '',
  url: `https://dev.to/x/${id}`,
  publishedAt,
  readingMinutes: 3,
  tags: []
});

describe('dev.to URLs', () => {
  it('points the profile and API at the same account', () => {
    const username = DEVTO_PROFILE_URL.split('/').pop();
    expect(DEVTO_API_URL).toBe(`https://dev.to/api/articles?username=${username}&per_page=100`);
  });
});

describe('parseDevToArticles', () => {
  it('maps dev.to fields and tidies the excerpt', () => {
    const parsed = parseDevToArticles([
      {
        id: 7,
        title: 'Hello',
        description: 'Line one.  Line\n two...',
        url: 'https://dev.to/x/hello',
        published_timestamp: '2026-05-01T23:39:54Z',
        reading_time_minutes: 4,
        tag_list: ['ai', 'agile'],
        user: { name: 'ignored' }
      }
    ]);
    expect(parsed).toEqual([
      {
        id: 7,
        title: 'Hello',
        description: 'Line one. Line two...',
        url: 'https://dev.to/x/hello',
        publishedAt: '2026-05-01T23:39:54Z',
        readingMinutes: 4,
        tags: ['ai', 'agile']
      }
    ]);
  });

  it('copes with a missing description and a string tag_list', () => {
    const [mapped] = parseDevToArticles([
      {
        id: 1,
        title: 't',
        description: null,
        url: 'u',
        published_timestamp: '2026-01-01T00:00:00Z',
        reading_time_minutes: 1,
        tag_list: 'ai, agile'
      }
    ]);
    expect(mapped.description).toBe('');
    expect(mapped.tags).toEqual([]);
  });

  it('sorts newest first', () => {
    const raw = [
      { id: 1, title: 'a', url: 'u1', published_timestamp: '2026-01-01T00:00:00Z', reading_time_minutes: 2 },
      { id: 2, title: 'b', url: 'u2', published_timestamp: '2026-06-01T00:00:00Z', reading_time_minutes: 3 }
    ];
    expect(parseDevToArticles(raw).map((a) => a.id)).toEqual([2, 1]);
  });

  it('skips items missing the fields the page needs', () => {
    const raw = [
      null,
      'x',
      { id: '3', title: 't', url: 'u', published_timestamp: 'p', reading_time_minutes: 1 },
      { id: 4, title: 't' },
      // No reading time: skipped rather than shown as "0 min read".
      { id: 5, title: 't', url: 'u', published_timestamp: '2026-01-01T00:00:00Z' }
    ];
    expect(parseDevToArticles(raw)).toEqual([]);
  });

  it('throws when the body is not an array', () => {
    expect(() => parseDevToArticles({ error: 'rate limited' })).toThrow(/not an array/);
  });
});

describe('mergeArticles', () => {
  it('adds newer live posts, lets live data win, keeps snapshot-only posts, newest first', () => {
    const snapshot = [article(2, '2026-05-01T00:00:00Z', 'Old title'), article(1, '2026-02-01T00:00:00Z')];
    const live = [article(3, '2026-11-01T00:00:00Z'), article(2, '2026-05-01T00:00:00Z', 'New title')];
    const merged = mergeArticles(snapshot, live);
    expect(merged.map((a) => a.id)).toEqual([3, 2, 1]);
    expect(merged[1].title).toBe('New title');
  });

  it('returns the snapshot unchanged when dev.to returns nothing', () => {
    const snapshot = [article(1, '2026-02-01T00:00:00Z')];
    expect(mergeArticles(snapshot, [])).toEqual(snapshot);
  });
});
