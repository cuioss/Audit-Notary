import { render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RenderedHtml from './RenderedHtml.svelte';
import { sanitizeHtml, type SafeElement } from './sanitize';
import { TIGHT_ATTRIBUTE, measureFit, shortWordsThatFit } from './tableFit';

const TABLE: SafeElement = {
  type: 'element',
  tag: 'table',
  attrs: {},
  children: [
    {
      type: 'element',
      tag: 'tbody',
      attrs: {},
      children: [
        {
          type: 'element',
          tag: 'tr',
          attrs: {},
          children: [{ type: 'element', tag: 'td', attrs: {}, children: [] }],
        },
      ],
    },
  ],
};

/**
 * A frame with a table whose width depends on whether its short words are whole, as in the page: the words whole need
 * `whole` px, broken the table is as wide as its frame.
 *
 * @param room the width of the frame in px
 * @param whole the width of the table with its short words whole
 * @returns the frame
 */
function frameOf(room: number, whole: number): HTMLElement {
  const frame = document.createElement('div');
  const table = document.createElement('table');
  frame.append(table);
  Object.defineProperty(frame, 'clientWidth', { get: () => room, configurable: true });
  table.getBoundingClientRect = () =>
    ({ width: frame.hasAttribute(TIGHT_ATTRIBUTE) ? room : whole }) as DOMRect;
  document.body.append(frame);
  return frame;
}

/** A `ResizeObserver` the test fires by hand. */
class ObserverStub {
  static readonly made: ObserverStub[] = [];
  readonly observed: Element[] = [];
  disconnected = false;
  constructor(readonly callback: ResizeObserverCallback) {
    ObserverStub.made.push(this);
  }
  observe(element: Element): void {
    this.observed.push(element);
  }
  unobserve(): void {}
  disconnect(): void {
    this.disconnected = true;
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  ObserverStub.made.length = 0;
  document.body.replaceChildren();
});

describe('whether a table fits with its short words whole', () => {
  it('leaves a table that fits its frame unmarked, also when it fills the frame to the rounding', () => {
    const frame = frameOf(262, 262.4);
    expect(measureFit(frame)).toBe(true);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
  });

  it('marks the frame of a table that is wider than the frame', () => {
    const frame = frameOf(262, 264.25);
    expect(measureFit(frame)).toBe(false);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(true);
  });

  it('measures with the words whole, so a mark of an earlier measurement does not keep itself', () => {
    const frame = frameOf(262, 264.25);
    measureFit(frame);
    // The frame grew: the words fit now, although the marked table was as wide as the frame before.
    Object.defineProperty(frame, 'clientWidth', { get: () => 302, configurable: true });
    expect(measureFit(frame)).toBe(true);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
    // And a mark stays a mark: measured again at the same width, the answer is the same.
    Object.defineProperty(frame, 'clientWidth', { get: () => 262, configurable: true });
    expect(measureFit(frame)).toBe(false);
    expect(measureFit(frame)).toBe(false);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(true);
  });

  it('takes a frame without a table as fitting', () => {
    const frame = document.createElement('div');
    frame.setAttribute(TIGHT_ATTRIBUTE, '');
    expect(measureFit(frame)).toBe(true);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
  });
});

describe('the mark of a frame follows its size', () => {
  it('measures at once, again when the frame changes its size, and takes the mark back when the table goes', () => {
    vi.stubGlobal('ResizeObserver', ObserverStub);
    const frame = frameOf(262, 264.25);
    const end = shortWordsThatFit(TABLE)(frame);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(true);
    const [observer] = ObserverStub.made;
    expect(observer.observed).toEqual([frame]);

    Object.defineProperty(frame, 'clientWidth', { get: () => 332, configurable: true });
    observer.callback([], observer as unknown as ResizeObserver);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);

    Object.defineProperty(frame, 'clientWidth', { get: () => 240, configurable: true });
    observer.callback([], observer as unknown as ResizeObserver);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(true);

    expect(end).toBeTypeOf('function');
    (end as () => void)();
    expect(observer.disconnected).toBe(true);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
  });

  it('measures once where the browser has no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const frame = frameOf(262, 264.25);
    const end = shortWordsThatFit(TABLE)(frame);
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(true);
    (end as () => void)();
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
  });

  it('measures again when the document has loaded its fonts, and listens no longer once the table is gone', () => {
    vi.stubGlobal('ResizeObserver', ObserverStub);
    const fonts = new EventTarget();
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    try {
      // With the fallback face the words fit; the face of the record is wider.
      let whole = 258;
      const frame = frameOf(262, 0);
      frame.querySelector('table')!.getBoundingClientRect = () =>
        ({ width: frame.hasAttribute(TIGHT_ATTRIBUTE) ? 262 : whole }) as DOMRect;
      const end = shortWordsThatFit(TABLE)(frame);
      expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);

      whole = 264.25;
      fonts.dispatchEvent(new Event('loadingdone'));
      expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(true);

      (end as () => void)();
      expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
      fonts.dispatchEvent(new Event('loadingdone'));
      expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
    } finally {
      Reflect.deleteProperty(document, 'fonts');
    }
  });

  it.each([
    ['without content', '<table></table>'],
    ['with an empty body', '<table><tbody></tbody></table>'],
    ['with a row that has no cell', '<table><tbody><tr></tr></tbody></table>'],
  ])('measures nothing for a table %s', (_name, html) => {
    vi.stubGlobal('ResizeObserver', ObserverStub);
    const frame = frameOf(262, 264.25);
    const [empty] = sanitizeHtml(html) as SafeElement[];
    expect(empty.tag).toBe('table');
    expect(shortWordsThatFit(empty)(frame)).toBeUndefined();
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(false);
    expect(ObserverStub.made).toEqual([]);
  });

  it('is attached to the frame the preview draws around a table', () => {
    vi.stubGlobal('ResizeObserver', ObserverStub);
    // In the test page nothing has a width, so the frame is 0 px wide: a table of 300 px does not fit it.
    vi.spyOn(HTMLTableElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 300,
    } as DOMRect);
    const nodes = sanitizeHtml(
      '<p>Before</p><table><tbody><tr><td>Reference</td><td>MISSED</td></tr></tbody></table>',
    );
    const { container, unmount } = render(RenderedHtml, { nodes });
    const table = container.querySelector('table')!;
    const frame = table.parentElement!;
    expect(frame.tagName).toBe('DIV');
    expect(frame.hasAttribute(TIGHT_ATTRIBUTE)).toBe(true);
    expect(ObserverStub.made.map((observer) => observer.observed)).toEqual([[frame]]);
    unmount();
    expect(ObserverStub.made[0].disconnected).toBe(true);
  });

  it('leaves the frame of a table that fits unmarked in the page', () => {
    vi.stubGlobal('ResizeObserver', ObserverStub);
    const nodes = sanitizeHtml('<table><tbody><tr><td>Reference</td></tr></tbody></table>');
    const { container } = render(RenderedHtml, { nodes });
    expect(container.querySelector(`[${TIGHT_ATTRIBUTE}]`)).toBeNull();
  });
});
