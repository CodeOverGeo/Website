import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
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
import { ReactiveFormsModule } from '@angular/forms';
import {
  AUDIENCE_SIZES,
  CONTACT_EMAIL,
  ContactTrack,
  ENGINEERING_TOPICS,
  EVENT_FORMATS,
  GROUP_SIZES,
  SESSION_TYPES
} from '../../../content/contact.content';
import {
  CONTACT_CLOCK,
  CONTACT_INQUIRY_TRANSPORT,
  activateTrackFields,
  buildContactPayload,
  createContactInquiryForm,
  getContactFieldError
} from '../contact-inquiry';

type Status = 'idle' | 'sending' | 'sent' | 'error';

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

  private readonly clock = inject(CONTACT_CLOCK);
  private readonly transport = inject(CONTACT_INQUIRY_TRANSPORT);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly honeypot = viewChild<ElementRef<HTMLInputElement>>('honeypot');

  protected readonly form = createContactInquiryForm(this.clock);

  constructor() {
    // Enable only the fields that belong to the chosen track.
    effect(() => {
      activateTrackFields(this.form, this.trackId());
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
    return getContactFieldError(this.form, name, this.submitAttempted());
  }

  protected describedBy(name: string, hint = false): string | null {
    const ids = [hint ? `${name}-hint` : '', this.error(name) ? `${name}-error` : ''].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  }

  submit(): void {
    if (this.status() === 'sending') return;

    // Bots fill every field; people never see this one. Pretend it worked and send nothing.
    const honeypotValue = this.honeypot()?.nativeElement.value ?? '';
    if (honeypotValue) {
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

    this.status.set('sending');
    this.sendingChange.emit(true);
    const payload = buildContactPayload(this.form, this.track(), honeypotValue);

    this.transport.send(payload).subscribe({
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
