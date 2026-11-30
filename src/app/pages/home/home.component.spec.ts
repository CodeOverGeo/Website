import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { HomeComponent } from './home.component';
import { HOME_HERO } from '../../content/home.content';
import { KEYNOTES } from '../../content/keynotes.content';
import { OFFERS } from '../../content/offers.content';

describe('HomeComponent (/)', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  const text = (sel: string) => el.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim();
  const hrefs = () => Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  it('renders the locked Notion hero with one h1', () => {
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(text('.stage-kicker')).toBe(HOME_HERO.eyebrow);
    expect(text('h1')).toBe(`${HOME_HERO.headlineLead} ${HOME_HERO.headlineAccent}`);
    expect(text('.hero-lead')).toBe(HOME_HERO.subheadline);
  });

  it('puts teaching first: offers, then keynotes, then engineering', () => {
    const ids = Array.from(el.querySelectorAll('h2[id]')).map((h) => h.id);
    expect(ids).toEqual(['offers-heading', 'keynotes-heading', 'engineering-heading']);
  });

  it('shows all three teaching offers and no build or prototype work', () => {
    expect(Array.from(el.querySelectorAll('app-offer-card h3')).map((h) => h.textContent?.trim())).toEqual(
      OFFERS.map((o) => o.title)
    );
    expect(el.textContent?.toLowerCase()).not.toMatch(/\bprototyp|\bimplementation work|\btbd\b/);
  });

  it('lists all four keynote topics with their audiences', () => {
    const items = Array.from(el.querySelectorAll('.topic-list li strong')).map((s) => s.textContent?.trim());
    expect(items).toEqual(KEYNOTES.map((k) => k.title));
  });

  it('features the real recent keynote and no video placeholder while the reel is missing', () => {
    expect(text('.spotlight .stage-kicker')).toBe('Recent keynote');
    expect(text('#spotlight-heading')).toContain('Putting AI to Work for You!');
    expect(el.querySelector('app-reel-embed, iframe')).toBeNull();
    expect(el.textContent).not.toMatch(/watch|explainer preview/i);
    const ext = el.querySelector<HTMLAnchorElement>('.spotlight a')!;
    expect(ext.target).toBe('_blank');
    expect(ext.rel).toBe('noopener noreferrer');
  });

  it('hides the spotlight card, keeping the topic list, when there is no engagement to feature', () => {
    const empty = TestBed.createComponent(HomeComponent);
    (empty.componentInstance as unknown as { spotlight: unknown }).spotlight = null;
    empty.detectChanges();
    const root = empty.nativeElement as HTMLElement;
    expect(root.querySelector('.spotlight')).toBeNull();
    expect(root.querySelectorAll('.topic-list li').length).toBe(KEYNOTES.length);
  });

  it('links to contact, consulting, speaking, engineering and the playbook', () => {
    expect(hrefs()).toEqual(expect.arrayContaining(['/contact', '/consulting', '/speaking', '/engineering', '/ai']));
  });

  it('renders the hero keynote portrait as an eager high-priority LCP image', () => {
    const img = el.querySelector<HTMLImageElement>('.hero-portrait img')!;
    expect(img).not.toBeNull();
    expect(img.getAttribute('fetchpriority')).toBe('high');
    expect(img.getAttribute('loading')).toBeNull();
    expect(img.getAttribute('alt')?.trim().length).toBeGreaterThan(10);
    expect(Number(img.getAttribute('width'))).toBeGreaterThan(0);
    expect(Number(img.getAttribute('height'))).toBeGreaterThan(0);
  });
});
