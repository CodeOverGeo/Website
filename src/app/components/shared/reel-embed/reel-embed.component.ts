import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SpeakerReel } from '../../../content/content.models';

/**
 * 16:9 speaker reel / explainer embed, lazy-loaded.
 * The URL is trusted because it only ever comes from our own content file, never from user input.
 */
@Component({
  selector: 'app-reel-embed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <iframe
      [src]="src()"
      [title]="reel().title"
      loading="lazy"
      allow="encrypted-media; picture-in-picture; fullscreen"
    ></iframe>
  `,
  styles: `
    :host {
      display: block;
    }

    iframe {
      display: block;
      inline-size: 100%;
      aspect-ratio: 16 / 9;
      border: 0;
      border-radius: calc(var(--radius-card) - 0.5rem);
    }
  `
})
export class ReelEmbedComponent {
  readonly reel = input.required<SpeakerReel>();

  private readonly sanitizer = inject(DomSanitizer);
  protected readonly src = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(this.reel().embedUrl));
}
