import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { WritingComponent } from './writing.component';
import { DEVTO_API_URL } from '../../content/writing.content';
import { WRITING_SNAPSHOT } from '../../content/writing.snapshot';

describe('WritingComponent (/writing)', () => {
  let fixture: ComponentFixture<WritingComponent>;
  let el: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [WritingComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    fixture = TestBed.createComponent(WritingComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const titles = () => Array.from(el.querySelectorAll('.article-card h3 a')).map((a) => a.firstChild?.textContent?.trim());
  const refresh = () => http.expectOne(DEVTO_API_URL);

  it('has one h1 and puts business owners before engineers', () => {
    refresh().flush([]);
    expect(el.querySelectorAll('h1').length).toBe(1);
    const ids = Array.from(el.querySelectorAll('h2[id]')).map((h) => h.id);
    expect(ids.indexOf('owners-heading')).toBeLessThan(ids.indexOf('engineers-heading'));
  });

  it('leads business owners to the free playbook', () => {
    refresh().flush([]);
    const card = el.querySelector('.playbook-card')!;
    expect(card.querySelector('h3')?.textContent).toContain('Starter Playbook');
    expect(card.querySelector('a')?.getAttribute('href')).toBe('/ai');
  });

  it('prerenders the snapshot articles, newest first, with UTC dates', () => {
    expect(titles()).toEqual(WRITING_SNAPSHOT.map((a) => a.title));
    const first = el.querySelector('.article-card time')!;
    expect(first.getAttribute('datetime')).toBe(WRITING_SNAPSHOT[0].publishedAt);
    expect(first.textContent).toBe('May 22, 2026');
    refresh().flush([]);
  });

  it('adds a newer dev.to post from the browser refresh', () => {
    refresh().flush([
      {
        id: 999,
        title: 'Brand new post',
        description: 'Fresh.',
        url: 'https://dev.to/giovanni_rufinogeo_77b/brand-new',
        published_timestamp: '2026-11-27T12:00:00Z',
        reading_time_minutes: 2,
        tag_list: ['ai']
      }
    ]);
    fixture.detectChanges();
    expect(titles()[0]).toBe('Brand new post');
    expect(titles().length).toBe(WRITING_SNAPSHOT.length + 1);
  });

  it('keeps the snapshot when dev.to fails', () => {
    refresh().flush('down', { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();
    expect(titles()).toEqual(WRITING_SNAPSHOT.map((a) => a.title));
  });

  it('opens articles on dev.to in a new tab, announced to screen readers', () => {
    refresh().flush([]);
    for (const a of Array.from(el.querySelectorAll<HTMLAnchorElement>('.article-card h3 a'))) {
      expect(a.href).toMatch(/^https:\/\/dev\.to\//);
      expect(a.target).toBe('_blank');
      expect(a.rel).toBe('noopener noreferrer');
      expect(a.textContent).toContain('(opens on dev.to in a new tab)');
    }
  });

  it('jumps to the engineering section through the router, not a bare #hash', () => {
    refresh().flush([]);
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/writing#engineers');
    expect(hrefs).not.toContain('#engineers');
    expect(el.querySelector('section#engineers')).not.toBeNull();
  });

  it('shows no testimonial or clip sections until real ones exist', () => {
    refresh().flush([]);
    expect(el.querySelector('#quotes-heading')).toBeNull();
    expect(el.querySelector('.clips, app-reel-embed, blockquote')).toBeNull();
  });

  it('keeps page copy in first person', () => {
    refresh().flush([]);
    const text = Array.from(el.querySelectorAll('h1, h2, .hero-lead, .playbook-card, .section-heading-lead, p.muted'))
      .filter((n) => !n.closest('.article-card'))
      .map((n) => n.textContent)
      .join(' ');
    expect(text).not.toMatch(/\b(Giovanni|he|his|him)\b/);
  });
});
