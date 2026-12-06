import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import {
  CONTACT_ENDPOINT,
  CONTACT_ERROR_MESSAGES,
  FormspreeContactTransport,
  TRACK_CONTROLS,
  activateTrackFields,
  buildContactPayload,
  createContactInquiryForm,
  getContactFieldError,
  localToday,
  notInPast
} from './contact-inquiry';

describe('contact-inquiry', () => {
  describe('localToday and notInPast', () => {
    it('builds "today" from the local date, not UTC', () => {
      // 23:30 local on Nov 28: in US time zones the UTC date is already Nov 29.
      expect(localToday(new Date(2026, 10, 28, 23, 30))).toBe('2026-11-28');
      expect(localToday(new Date(2026, 0, 5, 0, 15))).toBe('2026-01-05');
    });

    it('validates eventDate against an injected clock', () => {
      const fixedClock = () => new Date(2026, 10, 28, 23, 30);
      const form = createContactInquiryForm(fixedClock);
      const eventDate = form.controls.eventDate;

      eventDate.setValue('');
      expect(eventDate.valid).toBe(true);

      eventDate.setValue('2026-11-27');
      expect(eventDate.errors).toEqual({ past: true });

      eventDate.setValue('2026-11-28');
      expect(eventDate.valid).toBe(true);

      eventDate.setValue('2026-11-29');
      expect(eventDate.valid).toBe(true);
    });

    it('returns null for empty values and { past: true } for dates before clock today', () => {
      const validator = notInPast(() => new Date(2026, 4, 10, 9, 0));
      const form = createContactInquiryForm(() => new Date(2026, 4, 10, 9, 0));
      form.controls.eventDate.setValue('2026-05-09');
      expect(validator(form.controls.eventDate)).toEqual({ past: true });
      form.controls.eventDate.setValue('2026-05-10');
      expect(validator(form.controls.eventDate)).toBeNull();
    });
  });

  describe('activateTrackFields and form validation', () => {
    it('enables only the active track controls and disables others', () => {
      const form = createContactInquiryForm();
      activateTrackFields(form, 'keynote');

      for (const field of TRACK_CONTROLS.keynote) {
        expect(form.controls[field].enabled).toBe(true);
      }
      for (const field of [...TRACK_CONTROLS.workshop, ...TRACK_CONTROLS.engineering]) {
        expect(form.controls[field].disabled).toBe(true);
      }
    });

    it('preserves typed values when switching tracks while disabling inactive controls', () => {
      const form = createContactInquiryForm();
      activateTrackFields(form, 'workshop');
      form.controls.tools.setValue('Microsoft Copilot');

      activateTrackFields(form, 'engineering');
      expect(form.controls.tools.disabled).toBe(true);
      expect(form.controls.tools.value).toBe('Microsoft Copilot');
      expect(form.controls.topic.enabled).toBe(true);
      expect(form.controls.roleLink.enabled).toBe(true);
    });

    it('enforces trimmed required fields, trimmed min length, and http/https role links', () => {
      const form = createContactInquiryForm();
      activateTrackFields(form, 'engineering');

      form.controls.name.setValue('   ');
      expect(form.controls.name.errors).toEqual({ required: true });

      form.controls.message.setValue('   too short   ');
      expect(form.controls.message.hasError('minlength')).toBe(true);

      form.controls.message.setValue(`   ${'a'.repeat(20)}   `);
      expect(form.controls.message.valid).toBe(true);

      form.controls.roleLink.setValue('careers.example.com/job');
      expect(form.controls.roleLink.hasError('pattern')).toBe(true);

      form.controls.roleLink.setValue('ftp://careers.example.com/job');
      expect(form.controls.roleLink.hasError('pattern')).toBe(true);

      form.controls.roleLink.setValue('not-a-url');
      expect(form.controls.roleLink.hasError('pattern')).toBe(true);

      form.controls.roleLink.setValue('   ');
      expect(form.controls.roleLink.valid).toBe(true);

      form.controls.roleLink.setValue(' https://example.com/role ');
      expect(form.controls.roleLink.valid).toBe(true);

      form.controls.roleLink.setValue('https://careers.example.com/job');
      expect(form.controls.roleLink.valid).toBe(true);
    });
  });

  describe('getContactFieldError', () => {
    it('stays null until touched or submitted, and ignores valid or disabled fields', () => {
      const form = createContactInquiryForm();
      activateTrackFields(form, 'keynote');

      expect(getContactFieldError(form, 'name', false)).toBeNull();
      expect(getContactFieldError(form, 'sessionType', true)).toBeNull();

      expect(getContactFieldError(form, 'name', true)).toBe(CONTACT_ERROR_MESSAGES.name);

      form.controls.name.markAsTouched();
      expect(getContactFieldError(form, 'name', false)).toBe(CONTACT_ERROR_MESSAGES.name);

      form.controls.name.setValue('Ada Lovelace');
      expect(getContactFieldError(form, 'name', true)).toBeNull();
    });
  });

  describe('buildContactPayload', () => {
    it('shapes enabled trimmed fields, _subject, and _gotcha while omitting blanks and disabled fields', () => {
      const form = createContactInquiryForm();
      activateTrackFields(form, 'workshop');
      form.controls.tools.setValue('Microsoft Copilot');

      activateTrackFields(form, 'keynote');
      form.controls.name.setValue('  Ada Lovelace  ');
      form.controls.email.setValue(' ada@example.com ');
      form.controls.organization.setValue('   ');
      form.controls.message.setValue('   We would love a keynote for our spring summit.   ');
      form.controls.eventName.setValue('  Spring Summit  ');
      form.controls.format.setValue('Online');

      const payload = buildContactPayload(form, { label: 'Book a Keynote' });
      expect(payload).toEqual({
        track: 'Book a Keynote',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        message: 'We would love a keynote for our spring summit.',
        eventName: 'Spring Summit',
        format: 'Online',
        _subject: '[georufino.com] Book a Keynote: Ada Lovelace',
        _gotcha: ''
      });
      expect(payload).not.toHaveProperty('organization');
      expect(payload).not.toHaveProperty('tools');
    });

    it('includes the provided honeypot string when explicitly passed', () => {
      const form = createContactInquiryForm();
      activateTrackFields(form, 'keynote');
      form.controls.name.setValue('Ada Lovelace');
      form.controls.email.setValue('ada@example.com');
      form.controls.message.setValue('We would love a keynote for our spring summit.');

      const payload = buildContactPayload(form, { label: 'Book a Keynote' }, 'https://spam.example');
      expect(payload._gotcha).toBe('https://spam.example');
    });
  });

  describe('FormspreeContactTransport', () => {
    const ENDPOINT = 'https://formspree.io/f/test123';
    let http: HttpTestingController;

    afterEach(() => {
      http.verify();
    });

    it('posts JSON with Accept header when CONTACT_ENDPOINT is configured', async () => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: CONTACT_ENDPOINT, useValue: ENDPOINT }
        ]
      });
      http = TestBed.inject(HttpTestingController);
      const transport = TestBed.inject(FormspreeContactTransport);

      const payload = {
        track: 'Book a Keynote',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        message: 'We would love a keynote for our spring summit.',
        _subject: '[georufino.com] Book a Keynote: Ada Lovelace',
        _gotcha: ''
      };

      const promise = firstValueFrom(transport.send(payload));
      const req = http.expectOne(ENDPOINT);
      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Accept')).toBe('application/json');
      expect(req.request.body).toEqual(payload);
      req.flush({ ok: true });

      await expect(promise).resolves.toEqual({ ok: true });
    });

    it('errors immediately without HTTP calls when CONTACT_ENDPOINT is null', async () => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: CONTACT_ENDPOINT, useValue: null }
        ]
      });
      http = TestBed.inject(HttpTestingController);
      const transport = TestBed.inject(FormspreeContactTransport);

      const promise = firstValueFrom(
        transport.send({
          track: 'Book a Keynote',
          _subject: '[georufino.com] Book a Keynote: Ada',
          _gotcha: ''
        })
      );

      await expect(promise).rejects.toThrow('Contact endpoint is not configured.');
      http.expectNone(ENDPOINT);
    });
  });
});
