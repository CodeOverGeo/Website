import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { ContactComponent } from './pages/contact/contact.component';
import { EngineeringComponent } from './pages/engineering/engineering.component';
import { HomeComponent } from './pages/home/home.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { PrivacyComponent } from './pages/privacy/privacy.component';
import { SpeakingComponent } from './pages/speaking/speaking.component';
import { TermsComponent } from './pages/terms/terms.component';
import { WorkshopsComponent } from './pages/workshops/workshops.component';
import { WritingComponent } from './pages/writing/writing.component';
import { SiteFooterComponent } from './components/shell/site-footer/site-footer.component';
import { SiteHeaderComponent } from './components/shell/site-header/site-header.component';

/**
 * Regression guard from the #55 audit: every page renders with zero axe violations
 * (WCAG 2.0–2.2 A/AA + best practices). It catches structural problems such as links or
 * controls without a name and invalid ARIA. jsdom has no layout or colour, so contrast, target
 * size and visible-text rules (label-content-name-mismatch) only run in a real browser: run axe
 * against the production build for those, as the #55 audit did.
 */
const RULES = { type: 'tag' as const, values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] };
const VISUAL_RULES = { 'color-contrast': { enabled: false }, 'target-size': { enabled: false } };

async function violations(
  component: Type<unknown>,
  { inputs = {}, landmark = 'main' }: { inputs?: Record<string, unknown>; landmark?: 'main' | 'div' } = {}
) {
  TestBed.configureTestingModule({
    imports: [component],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
  });
  const fixture = TestBed.createComponent(component);
  for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
  fixture.detectChanges();
  await fixture.whenStable();

  // Page components render inside <main>; shell components (<header>/<footer>) are top-level
  // landmarks and must stay outside <main> so their banner/contentinfo roles remain intact.
  const container = document.createElement(landmark);
  container.appendChild(fixture.nativeElement);
  document.body.appendChild(container);
  try {
    const result = await axe.run(container, { runOnly: RULES, rules: VISUAL_RULES });
    // Page-level rules (one h1 per document, landmarks) don't apply to a fragment.
    return result.violations
      .filter((v) => !['page-has-heading-one', 'landmark-one-main', 'region'].includes(v.id))
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  } finally {
    container.remove();
  }
}

describe('accessibility (axe)', () => {
  const pages: [string, Type<unknown>, Record<string, unknown>?][] = [
    ['home', HomeComponent],
    ['speaking', SpeakingComponent],
    ['workshops', WorkshopsComponent],
    ['engineering', EngineeringComponent],
    ['writing', WritingComponent],
    ['contact (no track)', ContactComponent],
    ['contact (keynote)', ContactComponent, { track: 'keynote' }],
    ['contact (workshop)', ContactComponent, { track: 'workshop' }],
    ['contact (engineering)', ContactComponent, { track: 'engineering' }],
    ['terms', TermsComponent],
    ['privacy', PrivacyComponent],
    ['not-found', NotFoundComponent]
  ];

  const shell: [string, Type<unknown>][] = [
    ['site header', SiteHeaderComponent],
    ['site footer', SiteFooterComponent]
  ];

  for (const [name, component, inputs] of pages) {
    it(`${name} has no axe violations`, async () => {
      expect(await violations(component, { inputs })).toEqual([]);
    });
  }

  for (const [name, component] of shell) {
    it(`${name} has no axe violations`, async () => {
      expect(await violations(component, { landmark: 'div' })).toEqual([]);
    });
  }
});
