import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BAR_HEIGHT_PROPERTIES, publishBarHeight } from './barHeight';

/**
 * The bars publish the height they really have, so what stands clear of them follows a bar that grew: a wrapped label of
 * the bottom bar on a 320 px phone, the controls of the top bar at a 32 px default font (the layout itself is measured in
 * web-e2e, mobile.spec.js and navigation.spec.js).
 */

type Callback = (entries: { borderBoxSize?: { blockSize: number }[] }[]) => void;

const observers: { callback: Callback; disconnected: boolean; box?: string }[] = [];

class FakeResizeObserver {
  private readonly record: { callback: Callback; disconnected: boolean; box?: string };

  constructor(callback: Callback) {
    this.record = { callback, disconnected: false };
    observers.push(this.record);
  }

  observe(_target: Element, options?: { box?: string }): void {
    this.record.box = options?.box;
  }

  disconnect(): void {
    this.record.disconnected = true;
  }
}

const rootValue = (property: string) => document.documentElement.style.getPropertyValue(property);

afterEach(() => {
  observers.length = 0;
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('style');
});

describe('publishBarHeight', () => {
  it('publishes the border-box height of a bar as it changes, and takes it back when the bar goes', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    const bar = document.createElement('nav');
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ height: 56 } as DOMRect);
    const cleanup = publishBarHeight('bottom')(bar);
    expect(rootValue('--bottom-bar-height')).toBe('56px');
    expect(observers[0].box).toBe('border-box');
    // A label wraps at 320 px: two lines, the icon and the gap need more than the least height.
    observers[0].callback([{ borderBoxSize: [{ blockSize: 71 }] }]);
    expect(rootValue('--bottom-bar-height')).toBe('71px');
    expect(rootValue('--top-bar-height')).toBe('');
    cleanup?.();
    expect(observers[0].disconnected).toBe(true);
    expect(rootValue('--bottom-bar-height')).toBe('');
  });

  it('takes the height back while the top bar is not drawn, so the least height of tokens.css holds', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    const bar = document.createElement('header');
    const box = vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ height: 75 } as DOMRect);
    publishBarHeight('top')(bar);
    expect(rootValue('--top-bar-height')).toBe('75px');
    observers[0].callback([{ borderBoxSize: [{ blockSize: 0 }] }]);
    expect(rootValue('--top-bar-height')).toBe('');
    // A browser without the border-box entry is measured by the element's box.
    box.mockReturnValue({ height: 60 } as DOMRect);
    observers[0].callback([{}]);
    expect(rootValue('--top-bar-height')).toBe('60px');
  });

  it('publishes nothing for a bottom bar that is not drawn, so the fallback of 0 holds and no padding is reserved', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    // Beside the rail the bottom bar is `display: none`: its box has no height.
    const bar = document.createElement('nav');
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ height: 0 } as DOMRect);
    publishBarHeight('bottom')(bar);
    expect(rootValue('--bottom-bar-height')).toBe('');
    const tokens = fs.readFileSync(path.resolve(__dirname, '../../styles/tokens.css'), 'utf8');
    expect(tokens).toMatch(/--bottom-bar-height:\s*0px;/);
    // The phone draws it: then it says its height.
    observers[0].callback([{ borderBoxSize: [{ blockSize: 58 }] }]);
    expect(rootValue('--bottom-bar-height')).toBe('58px');
  });

  it('publishes the height once without a resize observer, and takes it back on cleanup', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const bar = document.createElement('header');
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ height: 66 } as DOMRect);
    const cleanup = publishBarHeight('top')(bar);
    expect(rootValue(BAR_HEIGHT_PROPERTIES.top)).toBe('66px');
    cleanup?.();
    expect(rootValue(BAR_HEIGHT_PROPERTIES.top)).toBe('');
  });
});
