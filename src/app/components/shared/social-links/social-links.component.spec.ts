import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { SocialLinksComponent } from './social-links.component';

describe('SocialLinksComponent', () => {
  function render(): HTMLElement {
    TestBed.configureTestingModule({ imports: [SocialLinksComponent] });
    const fixture = TestBed.createComponent(SocialLinksComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('uses the visible text as each link name (WCAG 2.5.3) and hides the icon glyphs', () => {
    const links = Array.from(render().querySelectorAll<HTMLAnchorElement>('a.social'));
    expect(links.length).toBe(4);
    for (const link of links) {
      expect(link.hasAttribute('aria-label')).toBe(false);
      expect(link.querySelector('span')!.getAttribute('aria-hidden')).toBe('true');
    }
    const names = links.map((l) => l.querySelectorAll('span')[1].textContent?.trim());
    expect(names).toEqual(['LinkedIn', 'X', 'GitHub', 'Email']);
  });

  it('announces new tabs for external profiles but not for the email link', () => {
    const links = Array.from(render().querySelectorAll<HTMLAnchorElement>('a.social'));
    for (const link of links) {
      const external = link.target === '_blank';
      expect(link.textContent?.includes('(opens in a new tab)')).toBe(external);
      if (external) expect(link.rel).toBe('noopener noreferrer');
    }
    expect(links.at(-1)!.getAttribute('href')).toMatch(/^mailto:/);
  });

  it('labels the group with a role that allows aria-label', () => {
    const group = render().querySelector('.social-links')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Social links');
  });
});
