import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { ContactComponent } from './contact.component';
import { MENTORING_SESSIONS } from '../../content/contact.content';

describe('ContactComponent (/contact)', () => {
  let fixture: ComponentFixture<ContactComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ContactComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    fixture = TestBed.createComponent(ContactComponent);
    el = fixture.nativeElement;
  });

  const render = (track?: string) => {
    if (track !== undefined) fixture.componentRef.setInput('track', track);
    fixture.detectChanges();
  };
  const calendarHrefs = () => Array.from(el.querySelectorAll('.calendar-list a')).map((a) => a.getAttribute('href'));

  it('has one h1 and offers the three tracks as a labelled radio group', () => {
    render();
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('fieldset.track-picker legend')?.textContent?.trim()).toBe('What can I help with?');
    const labels = Array.from(el.querySelectorAll('.track-option .track-label')).map((l) => l.textContent?.trim());
    expect(labels).toEqual(['Workshops & Walkthroughs', 'Book a Keynote', 'Engineering & Recruiting']);
  });

  it('asks for a choice before showing the form, but always shows the email', () => {
    render();
    expect(el.querySelector('app-contact-form')).toBeNull();
    expect(el.querySelector('.pick-prompt')).not.toBeNull();
    expect(el.querySelector('a[href="mailto:grufino@georufino.com"]')).not.toBeNull();
  });

  it('preselects the track from ?track= and offers the free intro call', () => {
    render('keynote');
    expect(el.querySelector<HTMLInputElement>('input[value="keynote"]')!.checked).toBe(true);
    expect(el.querySelector('.form-heading')?.textContent?.trim()).toBe('Book a Keynote');
    expect(calendarHrefs()).toEqual(['https://cal.com/giovanni-rufino/intro-call']);
  });

  it('ignores an unknown ?track= value', () => {
    render('nonsense');
    expect(el.querySelector('app-contact-form')).toBeNull();
  });

  it('switches to Engineering & Recruiting and lists the mentoring sessions there', () => {
    render();
    el.querySelector<HTMLInputElement>('input[value="engineering"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('.form-heading')?.textContent?.trim()).toBe('Engineering & Recruiting');
    expect(calendarHrefs()).toEqual(MENTORING_SESSIONS.map((s) => s.href));
    for (const link of Array.from(el.querySelectorAll<HTMLAnchorElement>('.calendar-list a'))) {
      expect(link.target).toBe('_blank');
      expect(link.rel).toBe('noopener noreferrer');
    }
  });

  it('keeps contact copy in first person', () => {
    render('workshop');
    expect(el.textContent).not.toMatch(/\b(Giovanni|he|his|him)\b/);
  });
});
