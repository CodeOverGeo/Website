import { DOCUMENT } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import firebaseConfig from '../../../firebase.json';
import { routes } from '../app.routes';
import { CONTACT_EMAIL } from '../content/contact.content';
import { CERTIFICATIONS } from '../content/engineering.content';
import { KEYNOTES } from '../content/keynotes.content';
import { OFFERS } from '../content/offers.content';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  OG_IMAGE,
  OG_IMAGE_ALT,
  PERSON_PROFILE,
  PLAYBOOK_PDF_PATH,
  SERVICE_PROFILE,
  SITE_URL,
  SOCIAL_LINKS
} from '../content/site-profile.content';
import { SPEAKING_ENGAGEMENTS } from '../content/speaking.content';
import { DEVTO_PROFILE_URL } from '../content/writing.content';
import { buildLlmsTxt } from '../seo/llms-txt';
import { SeoService } from './seo.service';

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore -- Node fs available in Vitest runner
import { readFileSync } from 'node:fs';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore -- Node path available in Vitest runner
import { resolve } from 'node:path';

@Component({ standalone: true, template: '<p>Host</p>' })
class TestHostComponent {}

interface GraphNode {
  '@type'?: string;
  '@id'?: string;
  [key: string]: unknown;
}

describe('SeoService & structured data', () => {
  let doc: Document;

  afterEach(() => {
    doc?.head.querySelector('#structured-data')?.remove();
    doc?.head.querySelector('link[rel="canonical"]')?.remove();
    doc?.head.querySelector('meta[name="robots"]')?.remove();
  });

  async function setupAt(url: string) {
    const testRoutes = routes.map((route) =>
      route.loadComponent ? { ...route, loadComponent: undefined, component: TestHostComponent } : route
    );

    TestBed.configureTestingModule({
      providers: [provideRouter(testRoutes)]
    });

    doc = TestBed.inject(DOCUMENT);
    const router = TestBed.inject(Router);
    const seo = TestBed.inject(SeoService);
    const title = TestBed.inject(Title);
    const meta = TestBed.inject(Meta);

    seo.init();
    await router.navigateByUrl(url);

    return { seo, title, meta, doc };
  }

  function readGraph(documentRef: Document): GraphNode[] {
    const script = documentRef.head.querySelector<HTMLScriptElement>(
      'script#structured-data[type="application/ld+json"]'
    );
    expect(script).not.toBeNull();
    const parsed = JSON.parse(script!.textContent ?? '{}') as {
      '@context': string;
      '@graph': GraphNode[];
    };
    expect(parsed['@context']).toBe('https://schema.org');
    expect(Array.isArray(parsed['@graph'])).toBe(true);
    return parsed['@graph'];
  }

  it('syncs title, description, canonical (query/fragment stripped), OG and Twitter tags', async () => {
    const { title, meta, doc: documentRef } = await setupAt('/workshops?utm_source=test#offers');

    const expectedTitle = 'Talks & Workshops | Giovanni Rufino';
    const expectedDesc =
      'Keynote speeches, hands-on business workshops, and private one-on-one AI walkthroughs built around the work your team already does.';
    const expectedUrl = `${SITE_URL}/workshops`;

    expect(title.getTitle()).toBe(expectedTitle);
    expect(meta.getTag('name="description"')?.content).toBe(expectedDesc);

    expect(meta.getTag('property="og:title"')?.content).toBe(expectedTitle);
    expect(meta.getTag('property="og:description"')?.content).toBe(expectedDesc);
    expect(meta.getTag('property="og:url"')?.content).toBe(expectedUrl);
    expect(meta.getTag('property="og:image"')?.content).toBe(OG_IMAGE);
    expect(meta.getTag('property="og:image:alt"')?.content).toBe(OG_IMAGE_ALT);

    expect(meta.getTag('name="twitter:title"')?.content).toBe(expectedTitle);
    expect(meta.getTag('name="twitter:description"')?.content).toBe(expectedDesc);
    expect(meta.getTag('name="twitter:image"')?.content).toBe(OG_IMAGE);
    expect(meta.getTag('name="twitter:image:alt"')?.content).toBe(OG_IMAGE_ALT);

    const canonical = documentRef.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    expect(canonical?.getAttribute('href')).toBe(expectedUrl);
  });

  it('emits valid JSON-LD @graph with WebSite, Person, ProfessionalService, 3 Offers, and WebPage on /', async () => {
    const { doc: documentRef, title, meta } = await setupAt('/');

    expect(title.getTitle()).toBe(DEFAULT_TITLE);
    expect(meta.getTag('name="description"')?.content).toBe(DEFAULT_DESCRIPTION);

    const graph = readGraph(documentRef);
    const website = graph.find((n) => n['@type'] === 'WebSite');
    const person = graph.find((n) => n['@type'] === 'Person');
    const service = graph.find((n) => n['@type'] === 'ProfessionalService');
    const page = graph.find((n) => n['@type'] === 'WebPage');

    expect(website?.['@id']).toBe(`${SITE_URL}/#website`);
    expect(person?.['@id']).toBe(`${SITE_URL}/#person`);
    expect(person?.['name']).toBe(PERSON_PROFILE.name);
    expect(person?.['jobTitle']).toBe(PERSON_PROFILE.jobTitle);
    expect((person?.['worksFor'] as { name?: string })?.name).toBe(PERSON_PROFILE.worksFor);
    expect((person?.['hasCredential'] as unknown[])?.length).toBe(CERTIFICATIONS.length);
    expect(person?.['sameAs']).toEqual([...PERSON_PROFILE.sameAs]);

    expect(service?.['@id']).toBe(`${SITE_URL}/#service`);
    expect(service?.['url']).toBe(`${SITE_URL}${SERVICE_PROFILE.path}`);
    expect(service?.['email']).toBe(PERSON_PROFILE.email);
    const catalog = service?.['hasOfferCatalog'] as { itemListElement: Array<{ '@type': string; name: string }> };
    expect(catalog.itemListElement.map((o) => o.name)).toEqual(OFFERS.map((o) => o.title));
    expect(catalog.itemListElement).toHaveLength(3);

    expect(page?.['url']).toBe(`${SITE_URL}/`);
    expect(graph.some((n) => n['@type'] === 'EducationEvent')).toBe(false);
    expect(OG_IMAGE_ALT).not.toContain('\u2014');
    expect(JSON.stringify(graph)).not.toContain('\u2014');
  });

  it('emits route-specific page types on /engineering, /contact, and /writing', async () => {
    const { seo, doc: documentRef } = await setupAt('/engineering');
    expect(readGraph(documentRef).some((n) => n['@type'] === 'ProfilePage')).toBe(true);

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/contact');
    expect(readGraph(documentRef).some((n) => n['@type'] === 'ContactPage')).toBe(true);

    await router.navigateByUrl('/writing');
    expect(readGraph(documentRef).some((n) => n['@type'] === 'CollectionPage')).toBe(true);

    seo.update('/speaking');
    expect(readGraph(documentRef).some((n) => n['@type'] === 'ProfilePage')).toBe(true);
  });

  it('emits EducationEvent with OfflineEventAttendanceMode, Place only, and no copy drift on /speaking', async () => {
    const { doc: documentRef } = await setupAt('/speaking');
    const graph = readGraph(documentRef);

    expect(graph.some((n) => n['@type'] === 'ProfilePage')).toBe(true);
    expect(JSON.stringify(graph)).not.toContain('\u2014');

    const events = graph.filter((n) => n['@type'] === 'EducationEvent');
    expect(events).toHaveLength(1);

    const event = events[0];
    const mitchell = SPEAKING_ENGAGEMENTS[0];
    expect(mitchell.startDate).toBeDefined();

    const expectedDateText = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    }).format(new Date(`${mitchell.startDate}T00:00:00Z`));

    expect(event['name']).toBe(mitchell.title.replace(/^"|"$/g, ''));
    expect(event['description']).toBe(mitchell.detail);
    expect(event['startDate']).toBe(mitchell.startDate);
    expect(mitchell.detail).toContain(expectedDateText);
    expect(event['url']).toBe(mitchell.href);
    expect(event['eventStatus']).toBe(`https://schema.org/${mitchell.eventStatus}`);

    const organizer = event['organizer'] as { name?: string };
    expect(organizer?.name).toBe(mitchell.organizer?.name);
    expect(mitchell.detail).toContain(mitchell.organizer!.name);

    expect(event['eventAttendanceMode']).toBe('https://schema.org/OfflineEventAttendanceMode');
    const location = event['location'] as { '@type'?: string; name?: string };
    expect(Array.isArray(location)).toBe(false);
    expect(location?.['@type']).toBe('Place');
    expect(location?.name).toBe(mitchell.location?.name);
    expect(JSON.stringify(event)).not.toContain('VirtualLocation');

    const itemList = graph.find((n) => n['@type'] === 'ItemList');
    expect(itemList).toBeDefined();
    const elements = itemList?.['itemListElement'] as Array<{
      position: number;
      item: { '@type': string; name: string; abstract: string; teaches: string[] };
    }>;
    expect(elements).toHaveLength(4);
    expect(elements.map((e) => e.item.name)).toEqual(KEYNOTES.map((k) => k.title));
    for (const element of elements) {
      expect(element.item['@type']).toBe('CreativeWork');
      expect(element.item.teaches).toHaveLength(3);
    }
  });

  it('sets noindex, nofollow and removes canonical on /404 and unknown URLs, then clears robots on indexable routes', async () => {
    const { title, meta, doc: documentRef } = await setupAt('/');
    expect(documentRef.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${SITE_URL}/`);
    expect(meta.getTag('name="robots"')).toBeNull();

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/does-not-exist');
    expect(title.getTitle()).toBe('Page Not Found | Giovanni Rufino');
    expect(meta.getTag('name="robots"')?.content).toBe('noindex, nofollow');
    expect(documentRef.head.querySelector('link[rel="canonical"]')).toBeNull();

    await router.navigateByUrl('/404');
    expect(title.getTitle()).toBe('Page Not Found | Giovanni Rufino');
    expect(meta.getTag('name="robots"')?.content).toBe('noindex, nofollow');
    expect(documentRef.head.querySelector('link[rel="canonical"]')).toBeNull();

    await router.navigateByUrl('/workshops');
    expect(meta.getTag('name="robots"')).toBeNull();
    expect(documentRef.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${SITE_URL}/workshops`
    );
  });
});

describe('firebase.json redirects, headers & rewrites', () => {
  it('configures all legacy 301 redirects matching url-redirect-map.md', () => {
    const redirects = firebaseConfig.hosting.redirects;
    const expected: Array<[string, string, number]> = [
      ['/dashboard', '/', 301],
      ['/dashboard/', '/', 301],
      ['/experience.cs', '/engineering', 301],
      ['/experience.cs/', '/engineering', 301],
      ['/projects.py', '/engineering', 301],
      ['/projects.py/', '/engineering', 301],
      ['/about', '/engineering', 301],
      ['/about/', '/engineering', 301],
      ['/about.json', '/engineering', 301],
      ['/about.json/', '/engineering', 301],
      ['/blog.md', '/writing', 301],
      ['/blog.md/', '/writing', 301],
      ['/ai/', '/ai', 301],
      ['/extrapair/privacy/', '/extrapair/privacy', 301]
    ];

    expect(redirects.map((r) => [r.source, r.destination, r.type])).toEqual(expected);
  });

  it('serves /llms.txt with text/plain UTF-8 and preserves non-SPA rewrites without ** fallback', () => {
    const llmsHeader = firebaseConfig.hosting.headers.find((h) => h.source === '/llms.txt');
    expect(llmsHeader).toBeDefined();
    expect(llmsHeader?.headers).toContainEqual({ key: 'Content-Type', value: 'text/plain; charset=utf-8' });
    expect(llmsHeader?.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=3600' });

    const rewrites = firebaseConfig.hosting.rewrites;
    expect(rewrites).toContainEqual({ source: '/ai', destination: '/playbook.html' });
    expect(rewrites).toContainEqual({ source: '/extrapair/privacy', destination: '/extrapair/privacy.html' });
    expect(rewrites.some((r) => r.source === '**')).toBe(false);
  });
});

describe('buildLlmsTxt & public/sitemap.xml invariants', () => {
  it('generates complete llms.txt positioning, offers, keynotes, and preserved URLs without em dashes', () => {
    const text = buildLlmsTxt();
    expect(text).toContain(`# ${PERSON_PROFILE.name}`);
    expect(text).toContain('Talks and teaching only');
    expect(text).not.toContain('\u2014');

    for (const url of [
      `${SITE_URL}/`,
      `${SITE_URL}/speaking`,
      `${SITE_URL}${SERVICE_PROFILE.path}`,
      `${SITE_URL}/engineering`,
      `${SITE_URL}/writing`,
      `${SITE_URL}/contact`,
      `${SITE_URL}/ai`,
      `${SITE_URL}${PLAYBOOK_PDF_PATH}`,
      `${SITE_URL}/extrapair/privacy`,
      `${SITE_URL}${PERSON_PROFILE.resumePath}`,
      `${SITE_URL}/terms`,
      `${SITE_URL}/privacy`
    ]) {
      expect(text).toContain(url);
    }

    expect(text).toContain('https://georufino.com/workshops');
    expect(text).not.toContain('/consulting');
    expect(text).not.toContain('/404');

    for (const offer of OFFERS) {
      expect(text).toContain(offer.title);
    }
    for (const keynote of KEYNOTES) {
      expect(text).toContain(keynote.title);
    }
    for (const cert of CERTIFICATIONS) {
      expect(text).toContain(cert.code);
    }

    const mitchell = SPEAKING_ENGAGEMENTS[0];
    expect(text).toContain(mitchell.title);
    expect(text).toContain(mitchell.detail);
    expect(text).toContain(CONTACT_EMAIL);
    expect(text).toContain(SOCIAL_LINKS.linkedin);
    expect(text).toContain(SOCIAL_LINKS.x);
    expect(text).toContain(SOCIAL_LINKS.github);
    expect(text).toContain(DEVTO_PROFILE_URL);
  });

  it('lists canonical live URLs in sitemap.xml without legacy redirected routes', () => {
    const xml = readFileSync(resolve('public/sitemap.xml'), 'utf8') as string;
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([
      'https://georufino.com/',
      'https://georufino.com/speaking',
      'https://georufino.com/workshops',
      'https://georufino.com/engineering',
      'https://georufino.com/writing',
      'https://georufino.com/contact',
      'https://georufino.com/ai',
      'https://georufino.com/terms',
      'https://georufino.com/privacy',
      'https://georufino.com/extrapair/privacy'
    ]);
    expect(xml).not.toContain('/404');
    for (const legacy of ['/dashboard', '/experience.cs', '/projects.py', '/blog.md', '/about']) {
      expect(xml).not.toContain(`https://georufino.com${legacy}<`);
    }
  });
});
