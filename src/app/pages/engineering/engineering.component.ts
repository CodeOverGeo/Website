import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CtaBandComponent } from '../../components/shared/cta-band/cta-band.component';
import { SectionHeadingComponent } from '../../components/shared/section-heading/section-heading.component';
import {
  CERTIFICATIONS,
  CORE_STACK,
  ENGINEERING_INTRO,
  ENGINEERING_PROJECTS
} from '../../content/engineering.content';
import { PERSON_PROFILE, SOCIAL_LINKS } from '../../content/site-profile.content';

/**
 * Engineering & Technical Background (`/engineering`), Issue #52.
 * Technical credibility for the teaching, not a build-for-hire offer.
 * Copy is the locked Notion "Engineering Background" section (`engineering.content.ts`).
 */
@Component({
  selector: 'app-engineering',
  standalone: true,
  imports: [CtaBandComponent, SectionHeadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stage-hero">
      <div class="container prose">
        <span class="stage-kicker">Engineering Record · /engineering</span>
        <h1>Production software behind <span class="accent">every talk</span></h1>
        <p class="hero-lead">{{ intro }}</p>
        <div class="cta-row">
          <a class="btn btn-primary" [href]="resumeHref" target="_blank" rel="noopener">
            Download Resume (PDF)<span class="sr-only"> (opens in a new tab)</span>
          </a>
          <a class="btn" [href]="githubHref" target="_blank" rel="noopener noreferrer">
            GitHub Profile<span class="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="projects-heading">
      <div class="container">
        <app-section-heading
          headingId="projects-heading"
          kicker="Featured Work"
          heading="Projects and systems I've shipped"
        />
        <div class="bento-2">
          @for (project of projects; track project.title; let i = $index) {
            <article class="surface-card">
              <div>
                <span class="project-number mono">{{ (i + 1).toString().padStart(2, '0') }}</span>
                <h3>{{ project.title }}</h3>
                <p class="muted">{{ project.summary }}</p>
              </div>
              @if (project.link; as link) {
                <p class="card-foot">
                  <a [href]="link.href" target="_blank" rel="noopener noreferrer">
                    {{ link.label }}<span class="sr-only"> (opens in a new tab)</span>
                  </a>
                </p>
              }
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section section-borderless" aria-labelledby="stack-heading">
      <div class="container">
        <app-section-heading headingId="stack-heading" kicker="Toolkit" heading="Core stack &amp; certifications" />
        <div class="bento-2">
          <div class="surface-card">
            <div>
              <h3 id="stack-list-heading">Core stack</h3>
              <ul class="mono-chips" aria-labelledby="stack-list-heading">
                @for (item of stack; track item) {
                  <li>{{ item }}</li>
                }
              </ul>
            </div>
          </div>
          <div class="surface-card">
            <div>
              <h3>Microsoft certifications</h3>
              <ul class="cert-list">
                @for (cert of certifications; track cert.code) {
                  <li>
                    <span class="cert-code mono">{{ cert.code }}</span>
                    <span class="cert-name">{{ cert.name }}</span>
                    <span class="cert-year mono">{{ cert.year }}</span>
                  </li>
                }
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>

    <app-cta-band
      kicker="Engineering &amp; Recruiting"
      heading="Evaluating technical background or architecture experience?"
      body="Reach out directly for engineering roles, advisory conversations, or technical speaking."
      primaryLabel="Get in touch"
      primaryRoute="/contact"
      [primaryQueryParams]="{ track: 'engineering' }"
    />
  `,
  styles: `
    .project-number {
      display: block;
      font-size: 0.8125rem;
      color: var(--accent-primary);
      margin-block-end: 0.5rem;
    }

    h3 {
      margin-block-start: 0;
      text-wrap: balance;
    }

    .cert-list {
      list-style: none;
      padding: 0;
      margin: 1rem 0 0;
      display: grid;
      gap: 0.75rem;

      li {
        display: grid;
        grid-template-columns: 4.5rem 1fr auto;
        align-items: baseline;
        gap: 0.75rem;
        padding-block-end: 0.75rem;
        border-block-end: 1px solid var(--border-subtle);
      }

      li:last-child {
        padding-block-end: 0;
        border-block-end: 0;
      }
    }

    .cert-code {
      font-size: 0.8125rem;
      color: var(--accent-primary);
    }

    .cert-year {
      font-size: 0.8125rem;
      color: var(--text-muted);
    }
  `
})
export class EngineeringComponent {
  protected readonly intro = ENGINEERING_INTRO;
  protected readonly projects = ENGINEERING_PROJECTS;
  protected readonly stack = CORE_STACK;
  protected readonly certifications = CERTIFICATIONS;
  protected readonly resumeHref = PERSON_PROFILE.resumePath;
  protected readonly githubHref = SOCIAL_LINKS.github;
}
