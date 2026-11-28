import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { SpeakerReel } from '../../../content/content.models';

/** Video hosts we embed, each with the path prefix its embed URLs use. */
const ALLOWED_EMBEDS: readonly { host: string; path: string }[] = [
  { host: 'www.youtube-nocookie.com', path: '/embed/' },
  { host: 'player.vimeo.com', path: '/video/' }
];

/** True only for an https embed URL on an allowed host and path. Exported for tests. */
export function isAllowedEmbedUrl(url: string): boolean {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    return protocol === 'https:' && ALLOWED_EMBEDS.some((e) => hostname === e.host && pathname.startsWith(e.path));
  } catch {
    return false;
  }
}

/**
 * 16:9 speaker reel / explainer embed, lazy-loaded.
 * Angular's resource-URL check is bypassed only after `isAllowedEmbedUrl` passes, so a mistyped or
 * unexpected URL in the content file renders nothing instead of an arbitrary iframe.
 */
@Component({
  selector: 'app-reel-embed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (src(); as src) {
      <iframe
        [src]="src"
        [title]="reel().title"
        loading="lazy"
        allow="encrypted-media; picture-in-picture; fullscreen"
      ></iframe>
    }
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
  protected readonly src = computed(() => {
    const url = this.reel().embedUrl;
    return isAllowedEmbedUrl(url) ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });
}
