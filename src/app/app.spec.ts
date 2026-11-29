import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { App } from './app';

@Component({ standalone: true, template: '<h1>Stub page</h1>' })
class StubPageComponent {}

describe('App shell skip link', () => {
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
    document.body.appendChild(fixture.nativeElement);
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('points at the current page, never the home page (base href is "/")', async () => {
    const fixture = await renderAt('/speaking');
    const skip = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.skip-link')!;
    expect(skip.getAttribute('href')).toBe('/speaking#main-content');
    fixture.nativeElement.remove();
  });

  it('keeps the query string and drops any existing fragment', async () => {
    const fixture = await renderAt('/contact?track=keynote#intake');
    const skip = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.skip-link')!;
    expect(skip.getAttribute('href')).toBe('/contact?track=keynote#main-content');
    fixture.nativeElement.remove();
  });

  it('moves focus to the main landmark without navigating', async () => {
    const fixture = await renderAt('/speaking');
    const host = fixture.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    host.querySelector('.skip-link')!.dispatchEvent(event);

    const main = host.querySelector<HTMLElement>('main#main-content')!;
    expect(event.defaultPrevented).toBe(true);
    expect(main.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(main);
    expect(router.url).toBe('/speaking');
    host.remove();
  });
});
