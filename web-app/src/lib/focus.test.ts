import { afterEach, describe, expect, it } from 'vitest';
import { focusAfter } from './focus';

/** @returns a button in the page, ready to take the focus */
function button(name: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.textContent = name;
  document.body.append(element);
  return element;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('focusAfter', () => {
  it('focuses the next element that still stands in the page', async () => {
    const next = button('Next row');
    const fallback = button('Search');
    expect(await focusAfter(next, fallback)).toBe(next);
    expect(document.activeElement).toBe(next);
  });

  it('focuses the fallback when the next element was removed', async () => {
    const next = button('Removed row');
    const fallback = button('Search');
    next.remove();
    expect(await focusAfter(next, fallback)).toBe(fallback);
    expect(document.activeElement).toBe(fallback);
  });

  it('takes the first of several elements that is still in the page', async () => {
    const gone = button('Gone');
    const second = button('Second');
    gone.remove();
    expect(await focusAfter([gone, null, second])).toBe(second);
    expect(document.activeElement).toBe(second);
  });

  it('calls a getter only once the page was drawn again, so it finds what stands in the place of the old element', async () => {
    let drawn: HTMLButtonElement | null = null;
    const pending = focusAfter(() => drawn);
    drawn = button('Heading of the new step');
    expect(await pending).toBe(drawn);
    expect(document.activeElement).toBe(drawn);
  });

  it('does nothing, and throws nothing, when neither element stands in the page', async () => {
    const before = button('Before');
    before.focus();
    const next = button('Next');
    const fallback = button('Fallback');
    next.remove();
    fallback.remove();
    expect(await focusAfter(next, () => fallback)).toBeNull();
    expect(await focusAfter(undefined)).toBeNull();
    expect(document.activeElement).toBe(before);
  });
});
