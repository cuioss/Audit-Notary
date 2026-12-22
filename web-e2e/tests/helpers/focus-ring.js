import { expect } from '@playwright/test';

/**
 * Fails when the focus ring of a control is cut by an ancestor that clips its overflow (UA-110). The ring is the box
 * shadow of `--focus-ring` with the outline offset of `base.css`: the control's box grown by both on every side. The
 * control is reached by the keyboard, so the ring of `:focus-visible` is drawn.
 *
 * @param {import('@playwright/test').Page} page the page
 * @param {import('@playwright/test').Locator} control the control whose ring is measured
 * @returns {Promise<void>} when the ring was measured
 */
export async function expectRingWhole(page, control) {
  await expect(control).toBeVisible();
  await control.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(control).toBeFocused();
  const cut = await control.evaluate((element) => {
    const style = getComputedStyle(element);
    const grow =
      (parseFloat(style.outlineOffset) || 0) +
      Math.max(
        parseFloat(style.outlineWidth) || 0,
        ...[...style.boxShadow.matchAll(/(-?[\d.]+)px/g)].map((match) =>
          Math.abs(Number(match[1])),
        ),
      );
    const box = element.getBoundingClientRect();
    const ring = {
      top: box.top - grow,
      bottom: box.bottom + grow,
      left: box.left - grow,
      right: box.right + grow,
    };
    const cuts = [];
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const parentStyle = getComputedStyle(parent);
      if (parentStyle.overflowX === 'visible' && parentStyle.overflowY === 'visible') continue;
      // What a box clips is its padding box: the client area, without the borders and a scrollbar.
      const outer = parent.getBoundingClientRect();
      const clip = {
        top: outer.top + parent.clientTop,
        left: outer.left + parent.clientLeft,
        bottom: outer.top + parent.clientTop + parent.clientHeight,
        right: outer.left + parent.clientLeft + parent.clientWidth,
      };
      const past = {
        top: clip.top - ring.top,
        bottom: ring.bottom - clip.bottom,
        left: clip.left - ring.left,
        right: ring.right - clip.right,
      };
      const sides = Object.entries(past).filter(([, by]) => by > 0.5);
      if (sides.length > 0) {
        const where = sides.map(([side, by]) => `${side} by ${Math.round(by * 10) / 10}px`);
        const name = `${parent.tagName.toLowerCase()}.${[...parent.classList].filter((part) => !part.startsWith('svelte-')).join('.')}`;
        cuts.push(
          `${name} cuts ${where.join(', ')} of "${(element.textContent ?? '').trim().slice(0, 40)}"`,
        );
      }
    }
    return { grow, cuts };
  });
  expect(cut.grow).toBeGreaterThan(0);
  expect(cut.cuts).toEqual([]);
}
