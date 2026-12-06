import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { NotFoundComponent } from './not-found.component';

const THIRD_PERSON = /\b(Giovanni|Rufino|he|his|him)\b/i;

describe('NotFoundComponent (/404)', () => {
  let fixture: ComponentFixture<NotFoundComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NotFoundComponent],
      providers: [provideRouter([])]
    });
    fixture = TestBed.createComponent(NotFoundComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('has exactly one h1', () => {
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('h1')?.textContent?.trim()).toBe("That page isn't here");
  });

  it('uses plain first-person copy without em dashes', () => {
    const text = el.textContent ?? '';
    expect(text).not.toContain('\u2014');
    expect(text).not.toMatch(THIRD_PERSON);
  });

  it('links to the main site pages and contact without linking to /consulting', () => {
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    for (const expected of ['/', '/workshops', '/speaking', '/engineering', '/writing', '/contact']) {
      expect(hrefs).toContain(expected);
    }
    expect(hrefs).not.toContain('/consulting');
  });
});
