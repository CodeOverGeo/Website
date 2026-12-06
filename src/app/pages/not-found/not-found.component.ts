import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface NotFoundDestination {
  readonly label: string;
  readonly route: string;
  readonly summary: string;
}

const NOT_FOUND_DESTINATIONS: readonly NotFoundDestination[] = [
  {
    label: 'Home',
    route: '/',
    summary: 'Overview of my practical AI keynotes, workshops, and engineering work.'
  },
  {
    label: 'Talks & Workshops',
    route: '/workshops',
    summary: 'Keynote speeches, hands-on business workshops, and 1:1 walkthroughs.'
  },
  {
    label: 'Speaking & Speaker Kit',
    route: '/speaking',
    summary: 'Four keynote topics, copy-paste speaker bios, and recent talks.'
  },
  {
    label: 'Engineering',
    route: '/engineering',
    summary: 'Production .NET, Angular, and Azure systems, certifications, and ExtraPair.'
  },
  {
    label: 'Writing',
    route: '/writing',
    summary: 'Plain-language AI explainers and developer workflow articles.'
  },
  {
    label: 'Contact',
    route: '/contact',
    summary: 'Book a talk or workshop, or reach out about engineering work.'
  }
];

/**
 * 404 Not Found page (`/404` and wildcard fallback), Issue #80.
 */
@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stage-hero">
      <div class="container prose">
        <span class="stage-kicker">404 · Page Not Found</span>
        <h1>That page isn't <span class="accent">here</span></h1>
        <p class="hero-lead">
          The link may be outdated, or the address might have a typo. You can head back home,
          explore my talks and engineering work, or send me a note.
        </p>
        <div class="cta-row">
          <a class="btn btn-primary" routerLink="/">Go to Home</a>
          <a class="btn" routerLink="/contact">Contact me</a>
        </div>
      </div>
    </section>

    <section class="section section-borderless" aria-labelledby="not-found-routes-heading">
      <div class="container">
        <h2 id="not-found-routes-heading">Where to next</h2>
        <nav aria-label="Main site pages">
          <ul class="bento-3 route-grid">
            @for (item of destinations; track item.route) {
              <li class="surface-card route-card">
                <h3>
                  <a [routerLink]="item.route">{{ item.label }}</a>
                </h3>
                <p class="muted">{{ item.summary }}</p>
              </li>
            }
          </ul>
        </nav>
      </div>
    </section>
  `,
  styles: `
    .route-grid {
      list-style: none;
      padding: 0;
    }

    .route-card {
      justify-content: flex-start;
      gap: 0.5rem;

      h3 a {
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }

      p {
        margin: 0;
        font-size: 0.9375rem;
      }
    }
  `
})
export class NotFoundComponent {
  protected readonly destinations = NOT_FOUND_DESTINATIONS;
}
