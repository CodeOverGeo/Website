import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NavigationStateService } from './services/navigation-state.service';
import { SeoService } from './services/seo.service';
import { SiteHeaderComponent } from './components/shell/site-header/site-header.component';
import { SiteFooterComponent } from './components/shell/site-footer/site-footer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
  private readonly router = inject(Router);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );

  /**
   * The current page's own `#main-content`. A bare `#main-content` resolves against
   * `<base href="/">` and sends keyboard users to the home page from every other page.
   */
  protected readonly skipHref = computed(() => `${this.url().split('#')[0]}#main-content`);

  /** Move focus (not just scroll) to the main content, so the next Tab starts there. */
  protected skipToMain(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  constructor() {
    // Instantiated here so it observes the router's very first navigation.
    inject(NavigationStateService);
    inject(SeoService).init();
  }
}
