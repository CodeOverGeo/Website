import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  InjectionToken,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import {
  AUDIENCE_SIZES,
  CONTACT_EMAIL,
  CONTACT_FORM_ENDPOINT,
  ContactTrack,
  ContactTrackId,
  ENGINEERING_TOPICS,
  EVENT_FORMATS,
  GROUP_SIZES,
  SESSION_TYPES
} from '../../../content/contact.content';

type Status = 'idle' | 'sending' | 'sent' | 'error';

/** Where the form posts. Defaults to the content constant; tests provide their own. */
export const CONTACT_ENDPOINT = new InjectionToken<string | null>('CONTACT_ENDPOINT', {
  providedIn: 'root',
  factory: () => CONTACT_FORM_ENDPOINT
});

/** Controls that only exist for one track; they are disabled (and so skipped) for the others. */
const TRACK_CONTROLS: Record<ContactTrackId, readonly string[]> = {
  keynote: ['eventName', 'eventDate', 'format', 'audienceSize', 'location'],
  workshop: ['sessionType', 'groupSize', 'tools', 'timeframe'],
  engineering: ['topic', 'roleLink']
};

const ERROR_MESSAGES: Record<string, string> = {
  name: 'Enter your name.',
  email: 'Enter an email address like name@example.com.',
  message: 'Tell me a little more (at least 20 characters).',
  sessionType: 'Choose a workshop or a walkthrough.',
  topic: 'Choose what you would like to talk about.',
  roleLink: 'Enter a full link starting with http:// or https://.',
  eventDate: 'Enter a date that is today or later.'
};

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

/** Today's date as YYYY-MM-DD in the visitor's own time zone (not UTC). Exported for tests. */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A date input value (YYYY-MM-DD) must not be before the visitor's local today; empty is allowed. */
function notInPast(control: AbstractControl<string>) {
  if (!control.value) return null;
  return control.value < localToday() ? { past: true } : null;
}

/**
 * Track-specific inquiry form (#53). Posts JSON to Formspree; a hidden honeypot field catches bots.
 * Errors appear after a field is left or after a submit attempt, are tied to their field with
 * `aria-describedby`, and a failed submit moves focus to the first invalid field.
 */
@Component({
  selector: 'app-contact-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact-form.component.html',
  styleUrl: './contact-form.component.scss'
})
export class ContactFormComponent {
  readonly track = input.required<ContactTrack>();
  /** True while a message is in flight, so the page can lock the track picker. */
  readonly sendingChange = output<boolean>();

  protected readonly email = CONTACT_EMAIL;
  protected readonly audienceSizes = AUDIENCE_SIZES;
  protected readonly groupSizes = GROUP_SIZES;
  protected readonly eventFormats = EVENT_FORMATS;
  protected readonly sessionTypes = SESSION_TYPES;
  protected readonly engineeringTopics = ENGINEERING_TOPICS;

  protected readonly status = signal<Status>('idle');
  protected readonly submitAttempted = signal(false);
  protected readonly trackId = computed(() => this.track().id);

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredTrimmed, Validators.maxLength(120)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    organization: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(160)] }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [requiredTrimmed, minTrimmedLength(20), Validators.maxLength(4000)]
    }),
    // Keynote
    eventName: new FormControl('', { nonNullable: true }),
    eventDate: new FormControl('', { nonNullable: true, validators: [notInPast] }),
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
    roleLink: new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^https?:\/\/\S+$/)] })
  });

  private readonly http = inject(HttpClient);
  private readonly endpoint = inject(CONTACT_ENDPOINT);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly honeypot = viewChild<ElementRef<HTMLInputElement>>('honeypot');

  constructor() {
    // Enable only the fields that belong to the chosen track.
    effect(() => {
      const active = this.trackId();
      for (const [id, names] of Object.entries(TRACK_CONTROLS)) {
        for (const name of names) {
          const control = this.form.get(name)!;
          if (id === active) control.enable({ emitEvent: false });
          else control.disable({ emitEvent: false });
        }
      }
      // A new track starts clean: keep what was typed, but drop earlier error flags.
      // Never interrupt a send in progress (the page also locks the picker while sending).
      if (untracked(() => this.status()) === 'sending') return;
      this.form.markAsUntouched();
      this.submitAttempted.set(false);
      this.status.set('idle');
    });
  }

  /** The error text for a field, or null when it is valid or not yet worth flagging. */
  protected error(name: string): string | null {
    const control = this.form.get(name);
    if (!control || control.valid || control.disabled) return null;
    if (!control.touched && !this.submitAttempted()) return null;
    return ERROR_MESSAGES[name] ?? 'Check this field.';
  }

  protected describedBy(name: string, hint = false): string | null {
    const ids = [hint ? `${name}-hint` : '', this.error(name) ? `${name}-error` : ''].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  }

  submit(): void {
    if (this.status() === 'sending') return;

    // Bots fill every field; people never see this one. Pretend it worked and send nothing.
    if (this.honeypot()?.nativeElement.value) {
      this.finish('sent');
      return;
    }

    this.submitAttempted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      afterNextRender(
        () => this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        { injector: this.injector }
      );
      return;
    }

    if (!this.endpoint) {
      this.finish('error');
      return;
    }

    this.status.set('sending');
    this.sendingChange.emit(true);
    const value = this.form.getRawValue();
    // Only the chosen track's fields, trimmed, and only the ones that were filled in.
    const enabled = Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => this.form.get(key)!.enabled)
        .map(([key, v]) => [key, v.trim()])
        .filter(([, v]) => v !== '')
    );
    const payload = {
      track: this.track().label,
      ...enabled,
      _subject: `[georufino.com] ${this.track().label}: ${value.name.trim()}`
    };

    this.http
      .post(this.endpoint, payload, { headers: new HttpHeaders({ Accept: 'application/json' }) })
      .subscribe({
        next: () => this.finish('sent'),
        error: () => this.finish('error')
      });
  }

  /** Show the result and move focus to it so screen reader and keyboard users land on it. */
  private finish(status: 'sent' | 'error'): void {
    if (this.status() === 'sending') this.sendingChange.emit(false);
    this.status.set(status);
    if (status === 'sent') this.form.reset();
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.form-result')?.focus(), {
      injector: this.injector
    });
  }
}
