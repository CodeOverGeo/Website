import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { ReelEmbedComponent } from './reel-embed.component';

describe('ReelEmbedComponent', () => {
  it('renders a titled, lazy 16:9 iframe for the reel URL', () => {
    TestBed.configureTestingModule({ imports: [ReelEmbedComponent] });
    const fixture = TestBed.createComponent(ReelEmbedComponent);
    fixture.componentRef.setInput('reel', {
      title: 'Speaker reel',
      embedUrl: 'https://www.youtube-nocookie.com/embed/abc123'
    });
    fixture.detectChanges();

    const iframe = (fixture.nativeElement as HTMLElement).querySelector('iframe')!;
    expect(iframe.src).toBe('https://www.youtube-nocookie.com/embed/abc123');
    expect(iframe.title).toBe('Speaker reel');
    expect(iframe.getAttribute('loading')).toBe('lazy');
  });
});
