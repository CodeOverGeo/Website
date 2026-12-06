import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { Observable, throwError } from 'rxjs';
import { CONTACT_FORM_ENDPOINT, ContactTrack, ContactTrackId } from '../../content/contact.content';

export type ContactClock = () => Date;

/** Clock provider for date validation; tests override this instead of calling wall-clock helpers. */
export const CONTACT_CLOCK = new InjectionToken<ContactClock>('CONTACT_CLOCK', {
  providedIn: 'root',
  factory: () => () => new Date()
});

/** Required, ignoring leading/trailing spaces: "   " counts as empty. */
const requiredTrimmed: ValidatorFn = (control) =>
  typeof control.value === 'string' && control.value.trim() === '' ? { required: true } : null;

/** Minimum length counted without leading/trailing spaces. */
const minTrimmedLength =
  (min: number): ValidatorFn =>
  (control) => {
    const length = typeof control.value === 'string' ? control.value.trim().length : 0;
    return length > 0 && length < min ? { minlength: { requiredLength: min, actualLength: length } } : null;
  };

const HTTP_URL_PATTERN = /^https?:\/\/\S+$/;

/** Optional URL that trims surrounding spaces; empty or whitespace-only is allowed. */
export const optionalHttpUrl: ValidatorFn = (control) => {
  const trimmed = typeof control.value === 'string' ? control.value.trim() : '';
  if (trimmed === '') return null;
  return HTTP_URL_PATTERN.test(trimmed)
    ? null
    : { pattern: { requiredPattern: HTTP_URL_PATTERN.toString(), actualValue: trimmed } };
};

/** Today's date as YYYY-MM-DD in the visitor's own time zone (not UTC). */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A date input value (YYYY-MM-DD) must not be before the visitor's local today; empty is allowed. */
export function notInPast(now: ContactClock = () => new Date()): ValidatorFn {
  return (control) => {
    if (typeof control.value !== 'string' || !control.value) return null;
    return control.value < localToday(now()) ? { past: true } : null;
  };
}

export function createContactInquiryForm(now: ContactClock = () => new Date()) {
  return new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredTrimmed, Validators.maxLength(120)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    organization: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(160)] }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [requiredTrimmed, minTrimmedLength(20), Validators.maxLength(4000)]
    }),
    // Keynote
    eventName: new FormControl('', { nonNullable: true }),
    eventDate: new FormControl('', { nonNullable: true, validators: [notInPast(now)] }),
    format: new FormControl('', { nonNullable: true }),
    audienceSize: new FormControl('', { nonNullable: true }),
    location: new FormControl('', { nonNullable: true }),
    // Workshop
    sessionType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    groupSize: new FormControl('', { nonNullable: true }),
    tools: new FormControl('', { nonNullable: true }),
    timeframe: new FormControl('', { nonNullable: true }),
    // Engineering
    topic: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    roleLink: new FormControl('', { nonNullable: true, validators: [optionalHttpUrl] })
  });
}

export type ContactInquiryForm = ReturnType<typeof createContactInquiryForm>;
export type ContactInquiryField = keyof ContactInquiryForm['controls'];

/** Controls that only exist for one track; they are disabled (and so skipped) for the others. */
export const TRACK_CONTROLS: Record<ContactTrackId, readonly ContactInquiryField[]> = {
  keynote: ['eventName', 'eventDate', 'format', 'audienceSize', 'location'],
  workshop: ['sessionType', 'groupSize', 'tools', 'timeframe'],
  engineering: ['topic', 'roleLink']
};

export const CONTACT_ERROR_MESSAGES: Partial<Record<ContactInquiryField, string>> = {
  name: 'Enter your name.',
  email: 'Enter an email address like name@example.com.',
  message: 'Tell me a little more (at least 20 characters).',
  sessionType: 'Choose a workshop or a walkthrough.',
  topic: 'Choose what you would like to talk about.',
  roleLink: 'Enter a full link starting with http:// or https://.',
  eventDate: 'Enter a date that is today or later.'
};

/** Enables only the track-specific controls belonging to `activeTrack`, preserving values of disabled controls. */
export function activateTrackFields(form: ContactInquiryForm, activeTrack: ContactTrackId): void {
  for (const [id, names] of Object.entries(TRACK_CONTROLS) as [ContactTrackId, readonly ContactInquiryField[]][]) {
    for (const name of names) {
      const control = form.controls[name];
      if (id === activeTrack) control.enable({ emitEvent: false });
      else control.disable({ emitEvent: false });
    }
  }
}

/** The error text for a field, or null when it is valid, disabled, or not yet worth flagging. */
export function getContactFieldError(
  form: ContactInquiryForm,
  name: string,
  submitAttempted: boolean
): string | null {
  const control = form.get(name);
  if (!control || control.valid || control.disabled) return null;
  if (!control.touched && !submitAttempted) return null;
  return CONTACT_ERROR_MESSAGES[name as ContactInquiryField] ?? 'Check this field.';
}

export type ContactInquiryPayload = {
  readonly track: string;
  readonly _subject: string;
  readonly _gotcha: string;
} & Partial<Record<ContactInquiryField, string>>;

/** Shapes the Formspree JSON body from enabled, trimmed, non-empty fields plus `_subject` and `_gotcha`. */
export function buildContactPayload(
  form: ContactInquiryForm,
  track: Pick<ContactTrack, 'label'>,
  honeypot = ''
): ContactInquiryPayload {
  const value = form.getRawValue();
  const enabled: Partial<Record<ContactInquiryField, string>> = {};
  for (const key of Object.keys(form.controls) as ContactInquiryField[]) {
    if (!form.controls[key].enabled) continue;
    const trimmed = value[key].trim();
    if (trimmed !== '') {
      enabled[key] = trimmed;
    }
  }
  return {
    track: track.label,
    ...enabled,
    _subject: `[georufino.com] ${track.label}: ${value.name.trim()}`,
    _gotcha: honeypot
  };
}

/** Where the form posts. Defaults to the content constant; tests provide their own. */
export const CONTACT_ENDPOINT = new InjectionToken<string | null>('CONTACT_ENDPOINT', {
  providedIn: 'root',
  factory: () => CONTACT_FORM_ENDPOINT
});

export interface ContactInquiryTransport {
  send(payload: ContactInquiryPayload): Observable<unknown>;
}

@Injectable({ providedIn: 'root' })
export class FormspreeContactTransport implements ContactInquiryTransport {
  private readonly http = inject(HttpClient);
  private readonly endpoint = inject(CONTACT_ENDPOINT);

  send(payload: ContactInquiryPayload): Observable<unknown> {
    if (!this.endpoint) {
      return throwError(() => new Error('Contact endpoint is not configured.'));
    }
    return this.http.post(this.endpoint, payload, {
      headers: new HttpHeaders({ Accept: 'application/json' })
    });
  }
}

export const CONTACT_INQUIRY_TRANSPORT = new InjectionToken<ContactInquiryTransport>(
  'CONTACT_INQUIRY_TRANSPORT',
  {
    providedIn: 'root',
    factory: () => inject(FormspreeContactTransport)
  }
);
