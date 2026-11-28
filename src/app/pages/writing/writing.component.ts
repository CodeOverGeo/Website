import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { ChangeDetectionStrategy, Component, afterNextRender, inject, signal } from '@angular/core';
import { CtaBandComponent } from '../../components/shared/cta-band/cta-band.component';
import { ReelEmbedComponent } from '../../components/shared/reel-embed/reel-embed.component';
import { SectionHeadingComponent } from '../../components/shared/section-heading/section-heading.component';
import { WritingArticle } from '../../content/content.models';
import {
  DEVTO_API_URL,
  DEVTO_PROFILE_URL,
  EXPLAINER_CLIPS,
  PLAYBOOK_FEATURE,
  TESTIMONIALS
} from '../../content/writing.content';
import { DevToArticle, mergeArticles, toWritingArticle } from '../../content/writing.feed';
import { WRITING_SNAPSHOT } from '../../content/writing.snapshot';

/**
 * Articles & AI Explainers (`/writing`), Issue #54.
 * Two audiences: business owners get the free playbook (and explainer clips once they exist);
 * engineers get my dev.to articles. Articles are prerendered from the saved snapshot, then the
 * browser quietly checks dev.to and adds anything newer. If dev.to fails, the snapshot stays.
 * Testimonials and clips render only once real ones are added to `writing.content.ts`.
 */
@Component({
  selector: 'app-writing',
  standalone: true,
  imports: [DatePipe, RouterLink, CtaBandComponent, ReelEmbedComponent, SectionHeadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stage-hero">
      <div class="container prose">
        <span class="stage-kicker">Articles &amp; AI Explainers · /writing</span>
        <h1>Practical notes on <span class="accent">AI &amp; software</span></h1>
        <p class="hero-lead">
          Plain-English guides for business owners and technical deep dives on backend engineering, observability, and AI workflows.
        </p>
        <div class="cta-row">
          <a class="btn btn-primary" href="/ai">Read the Free AI Starter Playbook</a>
          <a class="btn" routerLink="/writing" fragment="engineers">Jump to engineering articles</a>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="owners-heading">
      <div class="container">
        <app-section-heading
          headingId="owners-heading"
          kicker="For business owners and teams"
          heading="Start with the free playbook"
        />
        <article class="surface-card playbook-card">
          <div>
            <h3>{{ playbook.title }}</h3>
            <p class="muted">{{ playbook.description }}</p>
            <p class="playbook-context">{{ playbook.context }}</p>
          </div>
          <p class="card-foot">
            <a class="btn btn-primary" [href]="playbook.href">Read the free playbook</a>
          </p>
        </article>

        @if (clips.length) {
          <h3 class="clips-heading">Short AI explainers</h3>
          <div class="bento-2 clips">
            @for (clip of clips; track clip.embedUrl) {
              <figure class="surface-card clip-card">
                <app-reel-embed [reel]="clip" />
                <figcaption>{{ clip.title }}</figcaption>
              </figure>
            }
          </div>
        }
      </div>
    </section>

    @if (testimonials.length) {
      <section class="section" aria-labelledby="quotes-heading">
        <div class="container">
          <app-section-heading headingId="quotes-heading" kicker="Feedback" heading="What people say" />
          <div class="bento-2">
            @for (t of testimonials; track t.quote) {
              <figure class="surface-card quote-card">
                <blockquote>
                  <p>{{ t.quote }}</p>
                </blockquote>
                <figcaption class="card-foot">
                  <strong>{{ t.name }}</strong>, {{ t.role }}
                  @if (t.context) {
                    <span class="quote-context">{{ t.context }}</span>
                  }
                </figcaption>
              </figure>
            }
          </div>
        </div>
      </section>
    }

    <section id="engineers" class="section section-borderless" aria-labelledby="engineers-heading">
      <div class="container">
        <app-section-heading
          headingId="engineers-heading"
          kicker="For engineers"
          heading="Notes from my engineering work"
          lead="I write on dev.to about using AI tools in day-to-day software work."
        />
        <div class="bento-2 articles">
          @for (article of articles(); track article.id) {
            <article class="surface-card article-card">
              <div>
                <p class="article-meta mono">
                  <time [attr.datetime]="article.publishedAt">{{ article.publishedAt | date: 'MMM d, y' : 'UTC' }}</time>
                  · {{ article.readingMinutes }} min read
                </p>
                <h3>
                  <a [href]="article.url" target="_blank" rel="noopener noreferrer">
                    {{ article.title }}<span class="sr-only"> (opens on dev.to in a new tab)</span>
                  </a>
                </h3>
                @if (article.description) {
                  <p class="muted">{{ article.description }}</p>
                }
              </div>
              @if (article.tags.length) {
                <ul class="mono-chips" aria-label="Tags">
                  @for (tag of article.tags; track tag) {
                    <li>#{{ tag }}</li>
                  }
                </ul>
              }
            </article>
          } @empty {
            <p class="muted">No articles yet. Check back soon.</p>
          }
        </div>
        <p class="section-link">
          <a [href]="devtoProfile" target="_blank" rel="noopener noreferrer">
            All my posts on dev.to →<span class="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
    </section>

    <app-cta-band
      kicker="Live Training"
      heading="Want these lessons tailored to your team's daily tools?"
      body="Book a keynote or hands-on business workshop built around real tasks."
      primaryLabel="Book a talk or workshop"
      primaryRoute="/contact"
      secondaryLabel="See Keynote Topics"
      secondaryRoute="/speaking"
    />
  `,
  styles: `
    .playbook-card {
      margin-block-start: 2rem;
      max-inline-size: 48rem;

      h3 {
        margin-block-start: 0;
      }
    }

    .playbook-context {
      margin-block-end: 0;
      font-size: 0.9375rem;
    }

    .card-foot .btn {
      margin-block-start: 0.25rem;
    }

    .clips-heading {
      margin-block: 2.5rem 0;
    }

    .clip-card {
      margin: 0;

      figcaption {
        font-weight: 600;
      }
    }

    .quote-card {
      margin: 0;

      blockquote {
        margin: 0;
        font-size: 1.0625rem;

        p {
          margin: 0;
        }
      }
    }

    .quote-context {
      display: block;
      margin-block-start: 0.25rem;
    }

    .article-card {
      h3 {
        margin-block: 0.375rem 0.5rem;
        font-size: 1.1875rem;
        text-wrap: balance;
      }

      .mono-chips {
        margin: 0;
      }
    }

    .article-meta {
      margin: 0;
      font-size: 0.8125rem;
      color: var(--text-muted);
    }

    .section-link {
      margin-block: 1.75rem 0;
    }
  `
})
export class WritingComponent {
  protected readonly playbook = PLAYBOOK_FEATURE;
  protected readonly clips = EXPLAINER_CLIPS;
  protected readonly testimonials = TESTIMONIALS;
  protected readonly devtoProfile = DEVTO_PROFILE_URL;

  /** Starts as the prerendered snapshot; the browser refresh may add newer posts. */
  protected readonly articles = signal<readonly WritingArticle[]>(WRITING_SNAPSHOT);

  private readonly http = inject(HttpClient);

  constructor() {
    // Browser only (afterNextRender never runs during prerender), and after hydration.
    afterNextRender(() => {
      this.http.get<DevToArticle[]>(DEVTO_API_URL).subscribe({
        next: (live) => {
          if (Array.isArray(live)) this.articles.set(mergeArticles(WRITING_SNAPSHOT, live.map(toWritingArticle)));
        },
        error: () => {
          // Keep the snapshot; dev.to being down shouldn't change the page.
        }
      });
    });
  }
}
