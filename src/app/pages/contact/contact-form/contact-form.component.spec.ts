import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ContactFormComponent } from './contact-form.component';
import { CONTACT_TRACKS, ContactTrackId } from '../../../content/contact.content';
import { CONTACT_CLOCK, CONTACT_INQUIRY_TRANSPORT, ContactInquiryPayload, ContactInquiryTransport } from '../contact-inquiry';

const trackById = (id: ContactTrackId) => CONTACT_TRACKS.find((t) => t.id === id)!;
const FIXED_NOW = new Date(2026, 10, 28, 12, 0);

describe('ContactFormComponent', () => {
  let fixture: ComponentFixture<ContactFormComponent>;
  let el: HTMLElement;
  let sendMock: ReturnType<typeof vi.fn<ContactInquiryTransport['send']>>;

  function setup(id: ContactTrackId, sendImpl: ContactInquiryTransport['send'] = () => of({ ok: true })) {
    sendMock = vi.fn<ContactInquiryTransport['send']>(sendImpl);
    TestBed.configureTestingModule({
      imports: [ContactFormComponent],
      providers: [
        { provide: CONTACT_CLOCK, useValue: () => FIXED_NOW },
        { provide: CONTACT_INQUIRY_TRANSPORT, useValue: { send: sendMock } }
      ]
    });
    fixture = TestBed.createComponent(ContactFormComponent);
    fixture.componentRef.setInput('track', trackById(id));
    fixture.detectChanges();
    el = fixture.nativeElement;
    document.body.appendChild(el);
  }

  afterEach(() => {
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
    expect(sendMock).not.toHaveBeenCalled();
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
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('sends the shaped JSON payload with _gotcha and focuses the confirmation result', async () => {
    const pending = new Subject<unknown>();
    setup('keynote', () => pending.asObservable());
    fillCommon();
    type('eventName', 'Spring Summit');
    pick('format-1');
    await submit();

    expect(sendMock).toHaveBeenCalledTimes(1);
    const payload: ContactInquiryPayload = sendMock.mock.calls[0][0];
    expect(payload).toEqual({
      track: 'Book a Keynote',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      message: 'We would love a keynote for our spring small business summit.',
      eventName: 'Spring Summit',
      format: 'Online',
      _subject: '[georufino.com] Book a Keynote: Ada Lovelace',
      _gotcha: ''
    });

    pending.next({ ok: true });
    pending.complete();
    fixture.detectChanges();
    await fixture.whenStable();

    const result = el.querySelector<HTMLElement>('.form-result-sent')!;
    expect(result.textContent).toContain('Thanks');
    expect(result.querySelector('a')?.getAttribute('href')).toBe('https://cal.com/giovanni-rufino/intro-call');
    expect(document.activeElement).toBe(result);
  });

  it('shows the email fallback and preserves typed values when the transport errors', async () => {
    setup('workshop', () => throwError(() => new Error('Request failed')));
    fillCommon();
    pick('sessionType-0');
    await submit();

    const alert = el.querySelector('.form-result-error')!;
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('mailto:grufino@georufino.com');
    expect(field('name').value).toBe('Ada Lovelace');
  });

  it('silently drops submissions that fill the honeypot', async () => {
    setup('engineering');
    el.querySelector<HTMLInputElement>('input[name="_gotcha"]')!.value = 'https://spam.example';
    await submit();
    expect(sendMock).not.toHaveBeenCalled();
    expect(el.querySelector('.form-result-sent')).not.toBeNull();
  });

  it('accepts http and https role links and explains both in the error', async () => {
    setup('engineering');
    fillCommon();
    pick('topic-0');
    type('roleLink', 'careers.example.com/job');
    await submit();
    expect(el.querySelector('#roleLink-error')?.textContent).toContain('http:// or https://');
    expect(sendMock).not.toHaveBeenCalled();

    type('roleLink', 'http://careers.example.com/job');
    await submit();
    expect(el.querySelector('#roleLink-error')).toBeNull();
    expect(sendMock.mock.calls[0][0].roleLink).toBe('http://careers.example.com/job');
  });

  it('accepts today from the injected clock and rejects yesterday', async () => {
    setup('keynote');
    fillCommon();
    type('eventDate', '2026-11-27');
    await submit();
    expect(el.querySelector('#eventDate-error')).not.toBeNull();
    expect(sendMock).not.toHaveBeenCalled();

    type('eventDate', '2026-11-28');
    await submit();
    expect(el.querySelector('#eventDate-error')).toBeNull();
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it('gives each radio group one shared name so arrow keys move within it', () => {
    for (const [track, group] of [['keynote', 'format'], ['workshop', 'sessionType'], ['engineering', 'topic']] as const) {
      setup(track);
      const radios = Array.from(el.querySelectorAll<HTMLInputElement>(`input[id^="${group}-"]`));
      expect(radios.length).toBeGreaterThan(1);
      expect(new Set(radios.map((r) => r.getAttribute('name')))).toEqual(new Set([group]));
      el.remove();
      TestBed.resetTestingModule();
    }
    setup('keynote'); // leave a fixture for afterEach
  });

  it('treats answers made only of spaces as empty, and trims what it sends', async () => {
    setup('keynote');
    type('name', '   ');
    type('email', 'ada@example.com');
    type('message', ' '.repeat(25));
    await submit();
    expect(el.querySelector('#name-error')).not.toBeNull();
    expect(el.querySelector('#message-error')).not.toBeNull();
    expect(sendMock).not.toHaveBeenCalled();

    type('name', '  Ada Lovelace  ');
    type('message', '   We would love a keynote for our spring summit.   ');
    await submit();
    const body = sendMock.mock.calls[0][0];
    expect(body.name).toBe('Ada Lovelace');
    expect(body.message).toBe('We would love a keynote for our spring summit.');
    expect(body._subject).toBe('[georufino.com] Book a Keynote: Ada Lovelace');
    expect(body._gotcha).toBe('');
  });

  it('does not send fields typed under a different track', async () => {
    setup('workshop');
    type('tools', 'Microsoft Copilot');
    fixture.componentRef.setInput('track', trackById('keynote'));
    fixture.detectChanges();
    fillCommon();
    await submit();
    const body = sendMock.mock.calls[0][0];
    expect(body.track).toBe('Book a Keynote');
    expect(body).not.toHaveProperty('tools');
  });

  it('keeps a send in progress when the track changes, and reports sending to the page', async () => {
    const pending = new Subject<unknown>();
    setup('workshop', () => pending.asObservable());
    const events: boolean[] = [];
    fixture.componentInstance.sendingChange.subscribe((v) => events.push(v));
    fillCommon();
    pick('sessionType-0');
    await submit();
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(events).toEqual([true]);

    fixture.componentRef.setInput('track', trackById('keynote'));
    fixture.detectChanges();
    const button = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(button.disabled).toBe(true);
    expect(button.textContent?.trim()).toBe('Sending…');

    pending.next({ ok: true });
    pending.complete();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(events).toEqual([true, false]);
    expect(el.querySelector('.form-result-sent')).not.toBeNull();
  });

  it('keeps the honeypot out of the tab order and away from assistive tech', () => {
    setup('keynote');
    const trap = el.querySelector<HTMLInputElement>('input[name="_gotcha"]')!;
    expect(trap.tabIndex).toBe(-1);
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
