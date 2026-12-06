import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { WritingComponent } from './writing.component';
import { WritingArticle } from '../../content/content.models';
import { WritingFeed } from '../../services/writing-feed.service';

const ARTICLES: readonly WritingArticle[] = [
  {
    id: 2,
    title: 'Newest post',
    description: 'Second.',
    url: 'https://dev.to/giovanni_rufinogeo_77b/newest',
    publishedAt: '2026-05-22T03:25:51Z',
    readingMinutes: 6,
    tags: ['ai', 'agile']
  },
  {
    id: 1,
    title: 'Older post',
    description: '',
    url: 'https://dev.to/giovanni_rufinogeo_77b/older',
    publishedAt: '2026-02-01T00:00:00Z',
    readingMinutes: 3,
    tags: []
  }
];

describe('WritingComponent (/writing)', () => {
  let fixture: ComponentFixture<WritingComponent>;
  let el: HTMLElement;
  let articles: ReturnType<typeof signal<readonly WritingArticle[]>>;

  beforeEach(async () => {
    articles = signal<readonly WritingArticle[]>(ARTICLES);
    TestBed.configureTestingModule({
      imports: [WritingComponent],
      providers: [provideRouter([]), { provide: WritingFeed, useValue: { articles: articles.asReadonly() } }]
    });
    fixture = TestBed.createComponent(WritingComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  const titles = () => Array.from(el.querySelectorAll('.article-card h3 a')).map((a) => a.firstChild?.textContent?.trim());

  it('has one h1 and puts business owners before engineers', () => {
    expect(el.querySelectorAll('h1').length).toBe(1);
    const ids = Array.from(el.querySelectorAll('h2[id]')).map((h) => h.id);
    expect(ids.indexOf('owners-heading')).toBeLessThan(ids.indexOf('engineers-heading'));
  });

  it('leads business owners to the free playbook', () => {
    const card = el.querySelector('.playbook-card')!;
    expect(card.querySelector('h3')?.textContent).toContain('Starter Playbook');
    expect(card.querySelector('a')?.getAttribute('href')).toBe('/ai');
  });

  it('renders the feed articles in order, with UTC dates, reading time, and tags', () => {
    expect(titles()).toEqual(['Newest post', 'Older post']);
    const first = el.querySelector('.article-card')!;
    expect(first.querySelector('time')?.getAttribute('datetime')).toBe('2026-05-22T03:25:51Z');
    expect(first.querySelector('time')?.textContent).toBe('May 22, 2026');
    expect(first.textContent).toContain('6 min read');
    expect(Array.from(first.querySelectorAll('.mono-chips li')).map((li) => li.textContent)).toEqual(['#ai', '#agile']);
    expect(el.querySelectorAll('.article-card')[1].querySelector('.mono-chips')).toBeNull();
  });

  it('updates when the feed adds a newer post', () => {
    articles.set([{ ...ARTICLES[0], id: 3, title: 'Brand new post' }, ...ARTICLES]);
    fixture.detectChanges();
    expect(titles()).toEqual(['Brand new post', 'Newest post', 'Older post']);
  });

  it('shows a friendly note when there are no articles', () => {
    articles.set([]);
    fixture.detectChanges();
    expect(el.querySelector('.articles')?.textContent).toContain('No articles yet');
  });

  it('opens articles on dev.to in a new tab, announced to screen readers', () => {
    for (const a of Array.from(el.querySelectorAll<HTMLAnchorElement>('.article-card h3 a'))) {
      expect(a.href).toMatch(/^https:\/\/dev\.to\//);
      expect(a.target).toBe('_blank');
      expect(a.rel).toBe('noopener noreferrer');
      expect(a.textContent).toContain('(opens on dev.to in a new tab)');
    }
  });

  it('jumps to the engineering section through the router, not a bare #hash', () => {
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/writing#engineers');
    expect(hrefs).not.toContain('#engineers');
    expect(el.querySelector('section#engineers')).not.toBeNull();
  });

  it('shows no testimonial or clip sections until real ones exist', () => {
    expect(el.querySelector('#quotes-heading')).toBeNull();
    expect(el.querySelector('.clips, app-reel-embed, blockquote')).toBeNull();
  });

  it('keeps page copy in first person', () => {
    const text = Array.from(el.querySelectorAll('h1, h2, .hero-lead, .playbook-card, .section-heading-lead, p.muted'))
      .filter((n) => !n.closest('.article-card'))
      .map((n) => n.textContent)
      .join(' ');
    expect(text).not.toMatch(/\b(Giovanni|he|his|him)\b/);
  });
});
