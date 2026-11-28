import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { ReelEmbedComponent, isAllowedEmbedUrl } from './reel-embed.component';

function render(embedUrl: string): HTMLElement {
  TestBed.configureTestingModule({ imports: [ReelEmbedComponent] });
  const fixture = TestBed.createComponent(ReelEmbedComponent);
  fixture.componentRef.setInput('reel', { title: 'Speaker reel', embedUrl });
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('ReelEmbedComponent', () => {
  it('renders a titled, lazy 16:9 iframe for an allowed reel URL', () => {
    const iframe = render('https://www.youtube-nocookie.com/embed/abc123').querySelector('iframe')!;
    expect(iframe.src).toBe('https://www.youtube-nocookie.com/embed/abc123');
    expect(iframe.title).toBe('Speaker reel');
    expect(iframe.getAttribute('loading')).toBe('lazy');
  });

  it('renders nothing for a URL outside the allow-list', () => {
    expect(render('javascript:alert(1)').querySelector('iframe')).toBeNull();
  });
});

describe('isAllowedEmbedUrl', () => {
  it.each([
    'https://www.youtube-nocookie.com/embed/abc123',
    'https://player.vimeo.com/video/123456'
  ])('allows %s', (url) => {
    expect(isAllowedEmbedUrl(url)).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'http://www.youtube-nocookie.com/embed/abc123',
    'https://www.youtube.com/embed/abc123',
    'https://www.youtube-nocookie.com/watch?v=abc123',
    'https://www.youtube-nocookie.com.evil.example/embed/abc123',
    'https://evil.example/embed/abc123',
    'not a url',
    ''
  ])('blocks %s', (url) => {
    expect(isAllowedEmbedUrl(url)).toBe(false);
  });
});
