import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { ContactComponent } from './contact.component';
import { CONTACT_FORM_ENDPOINT, CONTACT_TRACKS, MENTORING_SESSIONS } from '../../content/contact.content';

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

  it('locks the track picker while a message is sending', async () => {
    render('keynote');
    const type = (id: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    type('name', 'Ada Lovelace');
    type('email', 'ada@example.com');
    type('message', 'We would love a keynote for our spring summit.');
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const picker = el.querySelector<HTMLFieldSetElement>('fieldset.track-picker')!;
    expect(picker.disabled).toBe(true);
    expect(picker.getAttribute('aria-busy')).toBe('true');

    const req = TestBed.inject(HttpTestingController).expectOne(CONTACT_FORM_ENDPOINT!);
    expect(req.request.body._gotcha).toBe('');
    req.flush({ ok: true });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(picker.disabled).toBe(false);
    expect(picker.hasAttribute('aria-busy')).toBe(false);
  });

  it('renders aside heading and lead declaratively for every track', () => {
    for (const track of CONTACT_TRACKS) {
      render(track.id);
      expect(el.querySelector('.aside-heading')?.textContent?.trim()).toBe(track.asideHeading);
      expect(el.querySelector('.aside-lead')?.textContent?.trim()).toBe(track.asideLead);
    }
  });

  it('short-circuits with fake success and sends zero HTTP requests when _gotcha is filled', async () => {
    render('keynote');
    const honeypot = el.querySelector<HTMLInputElement>('input[name="_gotcha"]')!;
    honeypot.value = 'https://spam.example';
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    TestBed.inject(HttpTestingController).expectNone(CONTACT_FORM_ENDPOINT!);
    expect(el.querySelector('.form-result-sent')).not.toBeNull();
  });

  it('keeps contact copy in first person across all tracks', () => {
    for (const track of CONTACT_TRACKS) {
      render(track.id);
      expect(el.textContent).not.toMatch(/\b(Giovanni|he|his|him)\b/);
    }
  });
});
