import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, signal } from '@angular/core';
import { SocialLinksComponent } from '../../components/shared/social-links/social-links.component';
import { CONTACT_EMAIL, CONTACT_TRACKS, ContactTrackId } from '../../content/contact.content';
import { ContactFormComponent } from './contact-form/contact-form.component';

const TRACK_IDS = new Set<string>(CONTACT_TRACKS.map((t) => t.id));

/**
 * Routed contact intake (`/contact`), Issue #53.
 * `?track=keynote|workshop|engineering` preselects a track (bound through `withComponentInputBinding`).
 * Calendar links replace the old site-wide Cal.com floating button: the free intro call for keynotes
 * and workshops, the paid mentoring sessions under Engineering & Recruiting.
 */
@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ContactFormComponent, SocialLinksComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stage-hero">
      <div class="container prose">
        <span class="stage-kicker">Inquiries &amp; Booking · /contact</span>
        <h1>Start a <span class="accent">conversation</span></h1>
        <p class="hero-lead">
          Tell me what you have in mind and I'll reply by email. Pick the kind of inquiry below so I can ask the right questions up front.
        </p>
      </div>
    </section>

    <section class="section section-borderless" aria-labelledby="intake-heading">
      <div class="container">
        <fieldset class="track-picker" [disabled]="sending()" [attr.aria-busy]="sending() || null">
          <legend id="intake-heading" class="track-legend">What can I help with?</legend>
          <div class="track-options">
            @for (option of tracks; track option.id) {
              <label class="track-option" [class.is-selected]="selected() === option.id">
                <input
                  type="radio"
                  name="track"
                  [value]="option.id"
                  [checked]="selected() === option.id"
                  (change)="selected.set(option.id)"
                />
                <span class="track-label">{{ option.label }}</span>
                <span class="track-summary muted">{{ option.summary }}</span>
              </label>
            }
          </div>
        </fieldset>

        <div class="intake-layout">
          <div class="intake-main">
            @if (current(); as current) {
              <h2 class="form-heading">{{ current.label }}</h2>
              <app-contact-form [track]="current" (sendingChange)="sending.set($event)" />
            } @else {
              <p class="muted pick-prompt">Choose one of the options above to see the form.</p>
            }
          </div>

          <aside class="intake-aside" aria-labelledby="aside-heading">
            @if (current(); as current) {
              <h2 id="aside-heading" class="aside-heading">
                {{ current.id === 'engineering' ? 'Mentoring sessions' : 'Prefer to talk first?' }}
              </h2>
              <p class="muted aside-lead">
                {{
                  current.id === 'engineering'
                    ? 'Paid one-on-one sessions for engineers, booked and paid on Cal.com.'
                    : 'Book a free 30-minute call to plan your keynote or workshop.'
                }}
              </p>
              <ul class="calendar-list">
                @for (slot of current.calendar; track slot.href) {
                  <li>
                    <a [href]="slot.href" target="_blank" rel="noopener noreferrer">
                      <strong>{{ slot.title }}</strong><span class="sr-only"> (opens in a new tab)</span>
                    </a>
                    <span class="muted mono">{{ slot.minutes }} min · {{ slot.note }}</span>
                  </li>
                }
              </ul>
            } @else {
              <h2 id="aside-heading" class="aside-heading">Other ways to reach me</h2>
            }
            <p class="aside-email">
              Or email me at <a [href]="'mailto:' + email">{{ email }}</a>
            </p>
            <app-social-links />
          </aside>
        </div>
      </div>
    </section>
  `,
  styles: `
    .track-picker {
      border: 0;
      padding: 0;
      margin: 0;
      min-inline-size: 0;
    }

    .track-legend {
      font-size: clamp(1.5rem, 3vw, 2rem);
      font-weight: 700;
      color: var(--text-primary);
      padding: 0;
      margin-block-end: 1.25rem;
    }

    .track-options {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
      gap: 1rem;
    }

    .track-option {
      position: relative;
      display: grid;
      gap: 0.375rem;
      padding: 1.25rem 1.25rem 1.25rem 3.25rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      cursor: pointer;
      transition: border-color 150ms ease;

      &:hover {
        border-color: var(--accent-border);
      }

      &:has(input:focus-visible) {
        outline: 2px solid var(--accent-primary);
        outline-offset: 3px;
      }

      &:has(input:disabled) {
        cursor: progress;
        opacity: 0.7;
      }

      &.is-selected {
        border-color: var(--accent-primary);
        background: var(--accent-soft);
      }

      input {
        position: absolute;
        inset-block-start: 1.4rem;
        inset-inline-start: 1.25rem;
        inline-size: 1.125rem;
        block-size: 1.125rem;
        margin: 0;
        accent-color: var(--accent-primary);
      }
    }

    .track-label {
      font-weight: 700;
      color: var(--text-primary);
    }

    .track-summary {
      font-size: 0.9375rem;
    }

    .intake-layout {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      gap: clamp(2rem, 5vw, 3.5rem);
      margin-block-start: 2.5rem;
      align-items: start;

      @media (max-width: 56rem) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .form-heading,
    .aside-heading {
      margin-block: 0 1rem;
    }

    .aside-heading {
      font-size: 1.25rem;
    }

    .pick-prompt {
      margin: 0;
    }

    .intake-aside {
      padding: 1.5rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
    }

    .aside-lead {
      margin-block: 0 1rem;
      font-size: 0.9375rem;
    }

    .calendar-list {
      list-style: none;
      padding: 0;
      margin: 0 0 1.25rem;
      display: grid;
      gap: 0.875rem;

      li {
        display: grid;
        gap: 0.125rem;
      }

      .mono {
        font-size: 0.8125rem;
      }
    }

    .aside-email {
      margin-block: 0 1rem;
      font-size: 0.9375rem;
      overflow-wrap: anywhere;
    }
  `
})
export class ContactComponent {
  /** From the `?track=` query param. */
  readonly track = input<string | undefined>();

  protected readonly tracks = CONTACT_TRACKS;
  protected readonly email = CONTACT_EMAIL;

  /** Follows the query param, then whatever the visitor picks. */
  protected readonly selected = linkedSignal<ContactTrackId | null>(() => {
    const fromUrl = this.track();
    return fromUrl && TRACK_IDS.has(fromUrl) ? (fromUrl as ContactTrackId) : null;
  });

  /** Locks the track picker while the form is sending, so a send can't be switched out from under it. */
  protected readonly sending = signal(false);

  protected readonly current = computed(() => CONTACT_TRACKS.find((t) => t.id === this.selected()) ?? null);
}
