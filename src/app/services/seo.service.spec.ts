import { DOCUMENT } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import firebaseConfig from '../../../firebase.json';
import { routes } from '../app.routes';
import { CERTIFICATIONS } from '../content/engineering.content';
import { KEYNOTES } from '../content/keynotes.content';
import { OFFERS } from '../content/offers.content';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, OG_IMAGE, OG_IMAGE_ALT, SITE_URL } from '../seo/structured-data';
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
    const { title, meta, doc: documentRef } = await setupAt('/consulting?utm_source=test#offers');

    const expectedTitle = 'Talks & Workshops | Giovanni Rufino';
    const expectedDesc =
      'Keynote speeches, hands-on business workshops, and private one-on-one AI walkthroughs built around the work your team already does.';
    const expectedUrl = `${SITE_URL}/consulting`;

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
    expect(person?.['name']).toBe('Giovanni Rufino');
    expect(person?.['jobTitle']).toBe('Software Engineer & AI Chapter Lead');
    expect((person?.['worksFor'] as { name?: string })?.name).toBe('Relias');
    expect((person?.['hasCredential'] as unknown[])?.length).toBe(CERTIFICATIONS.length);
    expect(person?.['sameAs']).toEqual([
      'https://linkedin.com/in/giovannirufino',
      'https://x.com/CodeOverGeo',
      'https://github.com/CodeOverGeo',
      'https://dev.to/giovanni_rufinogeo_77b'
    ]);

    expect(service?.['@id']).toBe(`${SITE_URL}/#service`);
    expect(service?.['email']).toBe('grufino@georufino.com');
    const catalog = service?.['hasOfferCatalog'] as { itemListElement: Array<{ '@type': string; name: string }> };
    expect(catalog.itemListElement.map((o) => o.name)).toEqual(OFFERS.map((o) => o.title));
    expect(catalog.itemListElement).toHaveLength(3);

    expect(page?.['url']).toBe(`${SITE_URL}/`);
    expect(graph.some((n) => n['@type'] === 'EducationEvent')).toBe(false);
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

  it('emits EducationEvent and 4 KEYNOTES ItemList on /speaking', async () => {
    const { doc: documentRef } = await setupAt('/speaking');
    const graph = readGraph(documentRef);

    expect(graph.some((n) => n['@type'] === 'ProfilePage')).toBe(true);

    const event = graph.find((n) => n['@type'] === 'EducationEvent');
    expect(event).toBeDefined();
    expect(event?.['name']).toBe('Putting AI to Work for You!');
    expect(event?.['startDate']).toBe('2026-10-30');
    expect(event?.['url']).toBe('https://www.ncsbc.net/workshop.aspx?ekey=330460078');
    expect((event?.['organizer'] as { name?: string })?.name).toBe(
      'Mitchell Community College Small Business Center'
    );
    expect(event?.['eventAttendanceMode']).toBe('https://schema.org/MixedEventAttendanceMode');
    expect((event?.['location'] as Array<{ '@type'?: string }>)?.map((loc) => loc['@type'])).toEqual([
      'Place',
      'VirtualLocation'
    ]);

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

  it('serves /llms.txt with text/plain UTF-8 and preserves rewrite order', () => {
    const llmsHeader = firebaseConfig.hosting.headers.find((h) => h.source === '/llms.txt');
    expect(llmsHeader).toBeDefined();
    expect(llmsHeader?.headers).toContainEqual({ key: 'Content-Type', value: 'text/plain; charset=utf-8' });
    expect(llmsHeader?.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=3600' });

    const rewrites = firebaseConfig.hosting.rewrites;
    const aiIdx = rewrites.findIndex((r) => r.source === '/ai' && r.destination === '/playbook.html');
    const epIdx = rewrites.findIndex(
      (r) => r.source === '/extrapair/privacy' && r.destination === '/extrapair/privacy.html'
    );
    const spaIdx = rewrites.findIndex((r) => r.source === '**' && r.destination === '/index.html');
    expect(aiIdx).toBeGreaterThanOrEqual(0);
    expect(epIdx).toBeGreaterThanOrEqual(0);
    expect(spaIdx).toBeGreaterThan(aiIdx);
    expect(spaIdx).toBeGreaterThan(epIdx);
  });
});

describe('public/llms.txt & public/sitemap.xml invariants', () => {
  it('publishes complete llms.txt positioning, offers, keynotes, and preserved URLs', () => {
    const text = readFileSync(resolve('public/llms.txt'), 'utf8') as string;
    expect(text).toContain('# Giovanni Rufino');
    expect(text).toContain('Talks and teaching only');
    for (const url of [
      'https://georufino.com/',
      'https://georufino.com/speaking',
      'https://georufino.com/consulting',
      'https://georufino.com/engineering',
      'https://georufino.com/writing',
      'https://georufino.com/contact',
      'https://georufino.com/ai',
      'https://georufino.com/ai-without-the-hype-starter-playbook.pdf',
      'https://georufino.com/extrapair/privacy',
      'https://georufino.com/Giovanni_Rufino_Resume.pdf'
    ]) {
      expect(text).toContain(url);
    }
    for (const offer of OFFERS) {
      expect(text).toContain(offer.title);
    }
    for (const keynote of KEYNOTES) {
      expect(text).toContain(keynote.title);
    }
    for (const cert of CERTIFICATIONS) {
      expect(text).toContain(cert.code);
    }
  });

  it('lists canonical live URLs in sitemap.xml without legacy redirected routes', () => {
    const xml = readFileSync(resolve('public/sitemap.xml'), 'utf8') as string;
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([
      'https://georufino.com/',
      'https://georufino.com/speaking',
      'https://georufino.com/consulting',
      'https://georufino.com/engineering',
      'https://georufino.com/writing',
      'https://georufino.com/contact',
      'https://georufino.com/ai',
      'https://georufino.com/terms',
      'https://georufino.com/privacy',
      'https://georufino.com/extrapair/privacy'
    ]);
    for (const legacy of ['/dashboard', '/experience.cs', '/projects.py', '/blog.md', '/about']) {
      expect(xml).not.toContain(`https://georufino.com${legacy}<`);
    }
  });
});
