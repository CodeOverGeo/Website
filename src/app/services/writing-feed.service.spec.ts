import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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

/** Minimal page that uses the feed, so rendering it runs the real afterNextRender path. */
@Component({
  selector: 'app-feed-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ feed.articles().length }}`
})
class FeedHostComponent {
  readonly feed = inject(WritingFeed);
}

/** Renders a page using the feed with a fake dev.to adapter, as the browser would. */
async function setup(source: () => Observable<unknown>) {
  let calls = 0;
  TestBed.configureTestingModule({
    imports: [FeedHostComponent],
    providers: [{ provide: DEVTO_SOURCE, useValue: () => (calls++, source()) }]
  });
  const fixture = TestBed.createComponent(FeedHostComponent);
  const feed = fixture.componentInstance.feed;
  const before = feed.articles();
  const callsBeforeRender = calls;
  fixture.detectChanges();
  await fixture.whenStable();
  return { feed, fixture, before, callsBeforeRender, calls: () => calls };
}

const titles = (feed: WritingFeed) => feed.articles().map((a) => a.title);

describe('WritingFeed', () => {
  it('starts as the snapshot and does not call dev.to before the first render', async () => {
    const { before, callsBeforeRender } = await setup(() => of([]));
    expect(before).toEqual(WRITING_SNAPSHOT);
    expect(callsBeforeRender).toBe(0);
  });

  it('adds a newer dev.to post on top of the snapshot after render', async () => {
    const { feed, fixture, calls } = await setup(() => of([newPost]));
    expect(calls()).toBe(1);
    expect(titles(feed)[0]).toBe('Brand new post');
    expect(feed.articles().length).toBe(WRITING_SNAPSHOT.length + 1);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toBe(String(WRITING_SNAPSHOT.length + 1));
  });

  it('keeps the snapshot when dev.to fails', async () => {
    const { feed } = await setup(() => throwError(() => new Error('503')));
    expect(feed.articles()).toEqual(WRITING_SNAPSHOT);
  });

  it('keeps the snapshot when dev.to answers with something unexpected', async () => {
    const { feed } = await setup(() => of({ error: 'rate limited' }));
    expect(feed.articles()).toEqual(WRITING_SNAPSHOT);
  });

  it('checks dev.to only once per app session, even across re-renders and new pages', async () => {
    const { fixture, calls } = await setup(() => of([]));
    fixture.detectChanges();
    const second = TestBed.createComponent(FeedHostComponent);
    second.detectChanges();
    await second.whenStable();
    expect(calls()).toBe(1);
  });
});
