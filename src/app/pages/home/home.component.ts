import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CtaBandComponent } from '../../components/shared/cta-band/cta-band.component';
import { OfferCardComponent } from '../../components/shared/offer-card/offer-card.component';
import { ProofBarComponent } from '../../components/shared/proof-bar/proof-bar.component';
import { ReelEmbedComponent } from '../../components/shared/reel-embed/reel-embed.component';
import { SectionHeadingComponent } from '../../components/shared/section-heading/section-heading.component';
import { CORE_STACK, ENGINEERING_SUMMARY } from '../../content/engineering.content';
import { DIFFERENTIATOR, HOME_HERO } from '../../content/home.content';
import { KEYNOTES } from '../../content/keynotes.content';
import { CONSULTING_INTRO, OFFERS } from '../../content/offers.content';
import { PROOF_STRIP } from '../../content/proof.content';
import { SpeakingEngagement } from '../../content/content.models';
import { HERO_PORTRAIT, SPEAKER_REEL, SPEAKING_ENGAGEMENTS } from '../../content/speaking.content';

/**
 * Home (`/`), Issue #49. Teaching first: offers, then keynotes, then the engineering record.
 * The keynote spotlight embeds the explainer reel only once `SPEAKER_REEL` exists (still unchecked
 * in Notion); until then it features the most recent real keynote, with no "watch" placeholder.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    CtaBandComponent,
    OfferCardComponent,
    ProofBarComponent,
    ReelEmbedComponent,
    SectionHeadingComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stage-hero">
      <div class="container">
        <div class="hero-grid">
          <div class="hero-copy">
            <span class="stage-kicker">{{ hero.eyebrow }}</span>
            <h1>{{ hero.headlineLead }} <span class="accent">{{ hero.headlineAccent }}</span></h1>
            <p class="hero-lead">{{ hero.subheadline }}</p>
            <div class="cta-row">
              <a class="btn btn-primary" routerLink="/contact">Book a talk or workshop</a>
              <a class="btn" routerLink="/speaking">See keynote topics →</a>
            </div>
          </div>
          <figure class="hero-portrait">
            <picture>
              @if (portrait.webpSrc) {
                <source [srcset]="portrait.webpSrc" type="image/webp" />
              }
              <img
                [src]="portrait.src"
                [alt]="portrait.alt"
                [width]="portrait.width"
                [height]="portrait.height"
                fetchpriority="high"
                decoding="async"
              />
            </picture>
          </figure>
        </div>
      </div>
    </section>

    <app-proof-bar [items]="proofStrip" />

    <section class="section" aria-labelledby="offers-heading">
      <div class="container">
        <app-section-heading
          headingId="offers-heading"
          kicker="Talks & Teaching"
          heading="Sessions built around your team's real work"
          [lead]="consultingIntro"
        />
        <div class="bento-3">
          @for (offer of offers; track offer.id) {
            <app-offer-card [offer]="offer" />
          }
        </div>
        <p class="section-link">
          <a routerLink="/consulting">How sessions work →</a>
        </p>
      </div>
    </section>

    <section class="section" aria-labelledby="keynotes-heading">
      <div class="container">
        <app-section-heading
          headingId="keynotes-heading"
          kicker="Keynotes"
          heading="Four talks, built on the work people already do"
          [lead]="differentiator"
        />
        <div class="keynote-split">
          @if (spotlight; as spotlight) {
            <article class="surface-card spotlight" aria-labelledby="spotlight-heading">
              <div>
                <span class="stage-kicker">{{ reel ? 'Keynote spotlight' : 'Recent keynote' }}</span>
                @if (reel; as reel) {
                  <app-reel-embed class="spotlight-reel" [reel]="reel" />
                }
                <h3 id="spotlight-heading">{{ spotlight.title }}</h3>
                <p class="muted">{{ spotlight.detail }}</p>
              </div>
              @if (spotlight.href) {
                <p class="card-foot">
                  <a [href]="spotlight.href" target="_blank" rel="noopener noreferrer">
                    View the event page<span class="sr-only"> (opens in a new tab)</span>
                  </a>
                </p>
              }
            </article>
          }

          <div class="topics">
            <ol class="topic-list">
              @for (keynote of keynotes; track keynote.id) {
                <li>
                  <strong>{{ keynote.title }}</strong>
                  <span class="muted">For: {{ keynote.idealAudience }}</span>
                </li>
              }
            </ol>
            <p class="section-link">
              <a routerLink="/speaking">See all keynote topics and speaker bios →</a>
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-borderless" aria-labelledby="engineering-heading">
      <div class="container">
        <app-section-heading
          headingId="engineering-heading"
          kicker="Engineering Record"
          heading="The engineering work behind the teaching"
          [lead]="engineeringSummary"
        />
        <ul class="mono-chips" aria-label="Core technical stack">
          @for (item of stack; track item) {
            <li>{{ item }}</li>
          }
        </ul>
        <p class="section-link">
          <a routerLink="/engineering">View the full engineering record →</a>
        </p>
      </div>
    </section>

    <app-cta-band
      kicker="Book or Read First"
      heading="Bring practical AI to your next event or team session"
      body="Explore ready-to-book keynote topics, hands-on workshops, and the free starter playbook."
      primaryLabel="Book a talk or workshop"
      primaryRoute="/contact"
      secondaryLabel="Read /ai Playbook"
      secondaryHref="/ai"
    />
  `,
  styles: `
    .hero-grid {
      display: grid;
      gap: clamp(2rem, 4vw, 3.25rem);
      align-items: center;
    }

    @media (min-width: 56rem) {
      .hero-grid {
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
      }
    }

    .hero-copy {
      max-inline-size: 40rem;
    }

    .hero-portrait {
      margin: 0;
      padding: 0.5rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);

      img {
        display: block;
        inline-size: 100%;
        block-size: auto;
        aspect-ratio: 3 / 2;
        object-fit: cover;
        object-position: 62% 25%;
        border-radius: calc(var(--radius-card) - 0.375rem);
      }
    }

    .section-link {
      margin-block: 1.75rem 0;
    }

    .keynote-split {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      gap: 1.5rem clamp(1.5rem, 4vw, 3rem);
      align-items: start;
      margin-block-start: 2rem;
    }

    .spotlight {
      h3 {
        margin-block: 0.5rem 0.5rem;
        text-wrap: balance;
      }

      p.muted {
        margin: 0;
      }
    }

    .spotlight-reel {
      margin-block: 0.75rem 1rem;
    }

    .topic-list {
      margin: 0;
      padding-inline-start: 1.5rem;
      display: grid;
      gap: 1rem;

      li {
        padding-inline-start: 0.25rem;
      }

      li::marker {
        font-family: var(--font-mono);
        color: var(--accent-primary);
      }

      strong,
      span {
        display: block;
      }

      span {
        font-size: 0.9375rem;
        margin-block-start: 0.125rem;
      }
    }
  `
})
export class HomeComponent {
  protected readonly hero = HOME_HERO;
  protected readonly portrait = HERO_PORTRAIT;
  protected readonly proofStrip = PROOF_STRIP;
  protected readonly consultingIntro = CONSULTING_INTRO;
  protected readonly offers = OFFERS;
  protected readonly differentiator = DIFFERENTIATOR;
  protected readonly keynotes = KEYNOTES;
  protected readonly reel = SPEAKER_REEL;
  /**
   * The most recent public keynote (Notion lists engagements newest first). Null when the list is
   * empty, which hides the spotlight card instead of breaking the prerender.
   */
  protected readonly spotlight: SpeakingEngagement | null = SPEAKING_ENGAGEMENTS[0] ?? null;
  protected readonly engineeringSummary = ENGINEERING_SUMMARY;
  protected readonly stack = CORE_STACK;
}
