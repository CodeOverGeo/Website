import { describe, expect, it } from 'vitest';

import { WritingArticle } from './content.models';
import { DevToArticle, mergeArticles, toWritingArticle } from './writing.feed';

const article = (id: number, publishedAt: string, title = `Post ${id}`): WritingArticle => ({
  id,
  title,
  description: '',
  url: `https://dev.to/x/${id}`,
  publishedAt,
  readingMinutes: 3,
  tags: []
});

describe('toWritingArticle', () => {
  it('maps dev.to fields and tidies the excerpt', () => {
    const raw: DevToArticle = {
      id: 7,
      title: 'Hello',
      description: 'Line one.  Line\n two...',
      url: 'https://dev.to/x/hello',
      published_timestamp: '2026-05-01T23:39:54Z',
      reading_time_minutes: 4,
      tag_list: ['ai', 'agile']
    };
    expect(toWritingArticle(raw)).toEqual({
      id: 7,
      title: 'Hello',
      description: 'Line one. Line two...',
      url: 'https://dev.to/x/hello',
      publishedAt: '2026-05-01T23:39:54Z',
      readingMinutes: 4,
      tags: ['ai', 'agile']
    });
  });

  it('copes with a missing description and a string tag_list', () => {
    const mapped = toWritingArticle({
      id: 1,
      title: 't',
      description: null,
      url: 'u',
      published_timestamp: '2026-01-01T00:00:00Z',
      reading_time_minutes: 1,
      tag_list: 'ai, agile'
    });
    expect(mapped.description).toBe('');
    expect(mapped.tags).toEqual([]);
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
