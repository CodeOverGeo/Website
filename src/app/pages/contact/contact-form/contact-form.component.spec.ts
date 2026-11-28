import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { CONTACT_ENDPOINT, ContactFormComponent, localToday } from './contact-form.component';
import { CONTACT_TRACKS, ContactTrackId } from '../../../content/contact.content';

const ENDPOINT = 'https://formspree.io/f/test123';
const trackById = (id: ContactTrackId) => CONTACT_TRACKS.find((t) => t.id === id)!;

describe('ContactFormComponent', () => {
  let fixture: ComponentFixture<ContactFormComponent>;
  let el: HTMLElement;
  let http: HttpTestingController;

  function setup(id: ContactTrackId, endpoint: string | null = ENDPOINT) {
    TestBed.configureTestingModule({
      imports: [ContactFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: CONTACT_ENDPOINT, useValue: endpoint }]
    });
    fixture = TestBed.createComponent(ContactFormComponent);
    fixture.componentRef.setInput('track', trackById(id));
    fixture.detectChanges();
    el = fixture.nativeElement;
    document.body.appendChild(el);
    http = TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    http.verify();
    el.remove();
  });

  const field = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;
  const type = (id: string, value: string) => {
    const input = field(id);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const pick = (id: string) => {
    field(id).click();
  };
  const submit = async () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const fillCommon = () => {
    type('name', 'Ada Lovelace');
    type('email', 'ada@example.com');
    type('message', 'We would love a keynote for our spring small business summit.');
  };

  it('shows only the fields for the chosen track', () => {
    setup('keynote');
    expect(field('eventDate')).not.toBeNull();
    expect(el.querySelector('#sessionType-0')).toBeNull();
    expect(el.querySelector('#roleLink')).toBeNull();
    expect(el.querySelector('label[for="organization"]')?.textContent?.trim()).toBe('Organization or event host');
  });

  it('flags missing required fields, links the errors, and focuses the first one', async () => {
    setup('workshop');
    await submit();

    expect(field('name').getAttribute('aria-invalid')).toBe('true');
    expect(field('name').getAttribute('aria-describedby')).toBe('name-error');
    expect(el.querySelector('#name-error')?.textContent).toContain('Enter your name');
    expect(el.querySelector('#sessionType-error')).not.toBeNull();
    expect(document.activeElement).toBe(field('name'));
    http.expectNone(ENDPOINT);
  });

  it('clears earlier errors but keeps typed values when the track changes', async () => {
    setup('workshop');
    type('name', 'Ada Lovelace');
    await submit();
    expect(el.querySelectorAll('.field-error').length).toBeGreaterThan(0);

    fixture.componentRef.setInput('track', trackById('engineering'));
    fixture.detectChanges();
    expect(el.querySelectorAll('.field-error').length).toBe(0);
    expect(field('name').value).toBe('Ada Lovelace');
  });

  it('rejects a bad email and a message that is too short', async () => {
    setup('keynote');
    type('name', 'Ada');
    type('email', 'not-an-email');
    type('message', 'Too short');
    await submit();
    expect(el.querySelector('#email-error')).not.toBeNull();
    expect(el.querySelector('#message-error')?.textContent).toContain('at least 20 characters');
    http.expectNone(ENDPOINT);
  });

  it('posts JSON with the track, only the filled fields of that track, and a subject', async () => {
    setup('keynote');
    fillCommon();
    type('eventName', 'Spring Summit');
    pick('format-1');
    await submit();

    const req = http.expectOne(ENDPOINT);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Accept')).toBe('application/json');
    expect(req.request.body).toEqual({
      track: 'Book a Keynote',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      message: 'We would love a keynote for our spring small business summit.',
      eventName: 'Spring Summit',
      format: 'Online',
      _subject: '[georufino.com] Book a Keynote: Ada Lovelace'
    });

    req.flush({ ok: true });
    fixture.detectChanges();
    await fixture.whenStable();

    const result = el.querySelector<HTMLElement>('.form-result-sent')!;
    expect(result.textContent).toContain('Thanks');
    expect(result.querySelector('a')?.getAttribute('href')).toBe('https://cal.com/giovanni-rufino/intro-call');
    expect(document.activeElement).toBe(result);
  });

  it('shows the email fallback when sending fails', async () => {
    setup('workshop');
    fillCommon();
    pick('sessionType-0');
    await submit();

    http.expectOne(ENDPOINT).flush({ error: 'nope' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    await fixture.whenStable();

    const alert = el.querySelector('.form-result-error')!;
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('mailto:grufino@georufino.com');
    expect(field('name').value).toBe('Ada Lovelace');
  });

  it('shows the email fallback instead of sending while no endpoint is configured', async () => {
    setup('engineering', null);
    fillCommon();
    pick('topic-0');
    await submit();
    expect(el.querySelector('.form-result-error')).not.toBeNull();
  });

  it('silently drops submissions that fill the honeypot', async () => {
    setup('engineering');
    el.querySelector<HTMLInputElement>('input[name="_gotcha"]')!.value = 'https://spam.example';
    await submit();
    http.expectNone(ENDPOINT);
    expect(el.querySelector('.form-result-sent')).not.toBeNull();
  });

  it('accepts http and https role links and explains both in the error', async () => {
    setup('engineering');
    fillCommon();
    pick('topic-0');
    type('roleLink', 'careers.example.com/job');
    await submit();
    expect(el.querySelector('#roleLink-error')?.textContent).toContain('http:// or https://');

    type('roleLink', 'http://careers.example.com/job');
    await submit();
    expect(el.querySelector('#roleLink-error')).toBeNull();
    expect(http.expectOne(ENDPOINT).request.body.roleLink).toBe('http://careers.example.com/job');
  });

  it('builds "today" from the local date, not UTC', () => {
    // 23:30 local on Nov 28: in US time zones the UTC date is already Nov 29.
    expect(localToday(new Date(2026, 10, 28, 23, 30))).toBe('2026-11-28');
    expect(localToday(new Date(2026, 0, 5, 0, 15))).toBe('2026-01-05');
  });

  it('accepts today in local time and rejects yesterday', async () => {
    setup('keynote');
    fillCommon();
    const now = new Date();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    type('eventDate', localToday(yesterday));
    await submit();
    expect(el.querySelector('#eventDate-error')).not.toBeNull();

    type('eventDate', localToday(now));
    await submit();
    expect(el.querySelector('#eventDate-error')).toBeNull();
    http.expectOne(ENDPOINT).flush({ ok: true });
  });

  it('keeps the honeypot out of the tab order and away from assistive tech', () => {
    setup('keynote');
    const trap = el.querySelector<HTMLInputElement>('input[name="_gotcha"]')!;
    expect(trap.tabIndex).toBe(-1);
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
