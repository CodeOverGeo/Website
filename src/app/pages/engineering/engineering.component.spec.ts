import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { EngineeringComponent } from './engineering.component';
import { CERTIFICATIONS, CORE_STACK, ENGINEERING_INTRO, ENGINEERING_PROJECTS } from '../../content/engineering.content';

describe('EngineeringComponent (/engineering)', () => {
  let fixture: ComponentFixture<EngineeringComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [EngineeringComponent], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(EngineeringComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('has exactly one h1 and the locked Notion intro', () => {
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('.hero-lead')?.textContent?.trim()).toBe(ENGINEERING_INTRO);
  });

  it('renders the four featured projects in Notion order', () => {
    const titles = Array.from(el.querySelectorAll('article h3')).map((h) => h.textContent?.trim());
    expect(titles).toEqual(ENGINEERING_PROJECTS.map((p) => p.title));
  });

  it('links only ExtraPair publicly, opening in a new tab', () => {
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('article a'));
    expect(links.length).toBe(1);
    expect(links[0].href).toContain('apps.apple.com');
    expect(links[0].target).toBe('_blank');
    expect(links[0].rel).toBe('noopener noreferrer');
    expect(links[0].textContent).toContain('(opens in a new tab)');
  });

  it('lists the core stack and the three certifications with years', () => {
    const chips = Array.from(el.querySelectorAll('.mono-chips li')).map((li) => li.textContent?.trim());
    expect(chips).toEqual([...CORE_STACK]);
    const certs = Array.from(el.querySelectorAll('.cert-list li')).map((li) => 
      Array.from(li.querySelectorAll('span'), (s) => s.textContent?.trim()).join(' ')
    );
    expect(certs).toEqual(CERTIFICATIONS.map((c) => `${c.code} ${c.name} ${c.year}`));
  });

  it('sends recruiters to the Engineering & Recruiting contact track', () => {
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/contact?track=engineering');
  });

  it('keeps the resume and GitHub links', () => {
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/Giovanni_Rufino_Resume.pdf');
    expect(hrefs).toContain('https://github.com/CodeOverGeo');
  });

  it('frames engineering as background, never a build-for-hire offer', () => {
    const text = el.textContent?.toLowerCase() ?? '';
    expect(text).not.toMatch(/\bprototype|\bhire me to build|build (it|your app) for you|\btbd\b/);
  });
});
