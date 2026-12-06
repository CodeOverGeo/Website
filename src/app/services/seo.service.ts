import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import {
  buildStructuredData,
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  normalizeSeoPath,
  OG_IMAGE,
  OG_IMAGE_ALT,
  SITE_URL
} from '../seo/structured-data';

export { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_URL };

/** Route `data` shape consumed by `SeoService`. */
export interface SeoRouteData {
  description?: string;
  robots?: string;
}

/**
 * Keeps the title, description, canonical link, Open Graph / Twitter tags, and
 * JSON-LD structured data in sync with the active route. Runs during prerendering
 * too, so each emitted HTML file ships its own metadata.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);

  private initialized = false;

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.update(event.urlAfterRedirects));
  }

  update(url: string): void {
    const snapshot = this.deepestSnapshot();
    const title = snapshot.title ?? DEFAULT_TITLE;
    const data = snapshot.data as SeoRouteData;
    const description = data.description ?? DEFAULT_DESCRIPTION;
    const robots = data.robots?.trim();
    const isNoindex = Boolean(robots && /\bnoindex\b/i.test(robots));
    const path = normalizeSeoPath(url);
    const canonical = this.canonicalUrl(path);

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });

    if (robots) {
      this.meta.updateTag({ name: 'robots', content: robots });
    } else {
      this.meta.removeTag('name="robots"');
    }

    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ property: 'og:image', content: OG_IMAGE });
    this.meta.updateTag({ property: 'og:image:alt', content: OG_IMAGE_ALT });

    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: OG_IMAGE });
    this.meta.updateTag({ name: 'twitter:image:alt', content: OG_IMAGE_ALT });

    if (isNoindex) {
      this.removeCanonical();
    } else {
      this.setCanonical(canonical);
    }
    this.setStructuredData(path, title, description, canonical);
  }

  private deepestSnapshot(): ActivatedRouteSnapshot {
    let snapshot = this.activatedRoute.snapshot;
    while (snapshot.firstChild) {
      snapshot = snapshot.firstChild;
    }
    return snapshot;
  }

  /** Absolute URL without query string, fragment, or non-root trailing slash. */
  private canonicalUrl(path: string): string {
    return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
  }

  private setCanonical(href: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private removeCanonical(): void {
    this.document.head.querySelector('link[rel="canonical"]')?.remove();
  }

  private setStructuredData(
    path: string,
    title: string,
    description: string,
    canonical: string
  ): void {
    let script = this.document.head.querySelector<HTMLScriptElement>(
      'script#structured-data[type="application/ld+json"]'
    );
    if (!script) {
      script = this.document.createElement('script');
      script.id = 'structured-data';
      script.type = 'application/ld+json';
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(
      buildStructuredData(path, title, description, canonical)
    ).replace(/</g, '\\u003c');
  }
}
