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

  it('tries the next element when a disabled one cannot take the focus', async () => {
    const disabled = button('Disabled');
    disabled.disabled = true;
    const second = button('Second');
    expect(await focusAfter([disabled, second])).toBe(second);
    expect(document.activeElement).toBe(second);
  });

  it('falls back when the element stands in an inert part of the page', async () => {
    const region = document.createElement('div');
    region.inert = true;
    document.body.append(region);
    const shut = document.createElement('button');
    shut.textContent = 'Behind the dialog';
    region.append(shut);
    // jsdom does not implement `inert`; a browser ignores focus() on an inert element (HTML, "inert" subtree), so this
    // element is given that behaviour here.
    shut.focus = () => {};
    const fallback = button('Search');
    expect(await focusAfter(shut, fallback)).toBe(fallback);
    expect(document.activeElement).toBe(fallback);
  });

  it('returns null and leaves the focus where it was when no element takes it', async () => {
    const before = button('Before');
    before.focus();
    const disabled = button('Disabled');
    disabled.disabled = true;
    const fallback = button('Disabled fallback');
    fallback.disabled = true;
    expect(await focusAfter(disabled, fallback)).toBeNull();
    expect(document.activeElement).toBe(before);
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
