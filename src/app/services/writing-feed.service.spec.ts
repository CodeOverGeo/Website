import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { WRITING_SNAPSHOT } from '../content/writing.snapshot';
import { DEVTO_SOURCE, WritingFeed } from './writing-feed.service';

const newPost = {
  id: 999,
  title: 'Brand new post',
  description: 'Fresh.',
  url: 'https://dev.to/giovanni_rufinogeo_77b/brand-new',
  published_timestamp: '2999-01-01T12:00:00Z',
  reading_time_minutes: 2,
  tag_list: ['ai']
};

/** Builds the feed with a fake dev.to adapter and runs the browser-only refresh. */
function setup(source: () => Observable<unknown>) {
  let calls = 0;
  TestBed.configureTestingModule({
    providers: [{ provide: DEVTO_SOURCE, useValue: () => (calls++, source()) }]
  });
  const feed = TestBed.inject(WritingFeed);
  const before = feed.articles();
  TestBed.tick();
  return { feed, before, calls: () => calls };
}

const titles = (feed: WritingFeed) => feed.articles().map((a) => a.title);

describe('WritingFeed', () => {
  it('starts as the snapshot, before the browser refresh runs', () => {
    const { before } = setup(() => of([]));
    expect(before).toEqual(WRITING_SNAPSHOT);
  });

  it('adds a newer dev.to post on top of the snapshot', () => {
    const { feed, calls } = setup(() => of([newPost]));
    expect(calls()).toBe(1);
    expect(titles(feed)[0]).toBe('Brand new post');
    expect(feed.articles().length).toBe(WRITING_SNAPSHOT.length + 1);
  });

  it('keeps the snapshot when dev.to fails', () => {
    const { feed } = setup(() => throwError(() => new Error('503')));
    expect(feed.articles()).toEqual(WRITING_SNAPSHOT);
  });

  it('keeps the snapshot when dev.to answers with something unexpected', () => {
    const { feed } = setup(() => of({ error: 'rate limited' }));
    expect(feed.articles()).toEqual(WRITING_SNAPSHOT);
  });

  it('checks dev.to only once per app session', () => {
    const { calls } = setup(() => of([]));
    TestBed.tick();
    expect(calls()).toBe(1);
  });
});
