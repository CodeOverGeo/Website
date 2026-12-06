import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, afterNextRender, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { WritingArticle } from '../content/content.models';
import { DEVTO_API_URL, mergeArticles, parseDevToArticles } from '../content/writing.feed';
import { WRITING_SNAPSHOT } from '../content/writing.snapshot';

/** Fetches the raw dev.to article list. Tests swap this adapter instead of stubbing HTTP. */
export type DevToSource = () => Observable<unknown>;

export const DEVTO_SOURCE = new InjectionToken<DevToSource>('DEVTO_SOURCE', {
  providedIn: 'root',
  factory: () => {
    const http = inject(HttpClient);
    return () => http.get<unknown>(DEVTO_API_URL);
  }
});

/**
 * The /writing article list (#86). Starts as the prerendered snapshot; in the browser only
 * (afterNextRender never runs during prerender) it checks dev.to once per visit to the app and
 * adds anything newer. If dev.to fails or answers with something unexpected, the snapshot stays.
 */
@Injectable({ providedIn: 'root' })
export class WritingFeed {
  private readonly source = inject(DEVTO_SOURCE);
  private readonly list = signal<readonly WritingArticle[]>(WRITING_SNAPSHOT);

  readonly articles = this.list.asReadonly();

  constructor() {
    afterNextRender(() => this.refresh());
  }

  private refresh(): void {
    this.source().subscribe({
      next: (raw) => {
        try {
          this.list.set(mergeArticles(WRITING_SNAPSHOT, parseDevToArticles(raw)));
        } catch {
          // Unexpected shape: keep the snapshot.
        }
      },
      error: () => {
        // dev.to being down shouldn't change the page.
      }
    });
  }
}
