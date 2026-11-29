import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';

import { App } from './app';

@Component({ standalone: true, template: '<h1>Stub page</h1>' })
class StubPageComponent {}

describe('App shell skip link', () => {
  let host: HTMLElement | null = null;

  afterEach(() => {
    host?.remove();
    host = null;
  });

  async function renderAt(url: string) {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: '', component: StubPageComponent },
          { path: 'speaking', component: StubPageComponent },
          { path: 'contact', component: StubPageComponent }
        ])
      ]
    });
    const fixture = TestBed.createComponent(App);
    host = fixture.nativeElement as HTMLElement;
    document.body.appendChild(host);
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('points at the current page, never the home page (base href is "/")', async () => {
    const fixture = await renderAt('/speaking');
    const skip = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.skip-link')!;
    expect(skip.getAttribute('href')).toBe('/speaking#main-content');
  });

  it('keeps the query string and drops any existing fragment', async () => {
    const fixture = await renderAt('/contact?track=keynote#intake');
    const skip = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.skip-link')!;
    expect(skip.getAttribute('href')).toBe('/contact?track=keynote#main-content');
  });

  it('moves focus to the main landmark without navigating', async () => {
    const fixture = await renderAt('/speaking');
    const el = fixture.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    el.querySelector('.skip-link')!.dispatchEvent(event);

    const main = el.querySelector<HTMLElement>('main#main-content')!;
    expect(event.defaultPrevented).toBe(true);
    expect(main.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(main);
    expect(router.url).toBe('/speaking');
  });
});
