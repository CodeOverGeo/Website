import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import type { SeoRouteData } from './services/seo.service';

describe('Application routes', () => {
  it('includes all target redesign routes, preserved legal routes, and 404', () => {
    const paths = routes.map((r) => r.path);
    for (const expected of ['', 'workshops', 'speaking', 'engineering', 'writing', 'contact', 'terms', 'privacy', '404']) {
      expect(paths).toContain(expected);
    }
    expect(paths).not.toContain('consulting');
  });

  it('redirects legacy portfolio routes and serves NotFoundComponent on 404 and ** without redirecting', () => {
    const redirectMap = new Map(routes.filter((r) => r.redirectTo !== undefined).map((r) => [r.path, r.redirectTo]));
    expect(redirectMap.get('dashboard')).toBe('');
    expect(redirectMap.get('experience.cs')).toBe('engineering');
    expect(redirectMap.get('projects.py')).toBe('engineering');
    expect(redirectMap.get('about')).toBe('engineering');
    expect(redirectMap.get('about.json')).toBe('engineering');
    expect(redirectMap.get('blog.md')).toBe('writing');
    expect(redirectMap.has('**')).toBe(false);

    for (const path of ['404', '**']) {
      const route = routes.find((r) => r.path === path);
      expect(route).toBeDefined();
      expect(route?.loadComponent).toBeDefined();
      expect(route?.redirectTo).toBeUndefined();
      expect(route?.title).toBe('Page Not Found | Giovanni Rufino');
      expect((route?.data as SeoRouteData | undefined)?.robots).toBe('noindex, nofollow');
    }
  });
});
