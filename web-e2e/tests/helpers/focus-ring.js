import { expect } from '@playwright/test';

/**
 * Fails when the focus ring of a control is cut by an ancestor that clips its overflow (UA-110). The ring is the box
 * shadow of `--focus-ring`, which spreads from the control's border box; under forced colours it is the outline of
 * `base.css`, which stands at its offset. So the ring reaches as far as the widest spread of the shadow or the outline
 * at its offset, whichever is more: the control's box grown by that on every side. The control is reached by the
 * keyboard, so the ring of `:focus-visible` is drawn. A page that is still reading may move the focus itself (to the
 * heading of what arrived), so the keys are pressed again until the control keeps the focus.
 *
 * @param {import('@playwright/test').Page} page the page
 * @param {import('@playwright/test').Locator} control the control whose ring is measured
 * @returns {Promise<void>} when the ring was measured
 */
export async function expectRingWhole(page, control) {
  await expect(control).toBeVisible();
  await expect(async () => {
    await control.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused({ timeout: 1000 });
  }).toPass({ timeout: 15000 });
  const cut = await control.evaluate((element) => {
    const style = getComputedStyle(element);
    const grow = Math.max(
      (parseFloat(style.outlineOffset) || 0) + (parseFloat(style.outlineWidth) || 0),
      // The spread of each shadow is the fourth length of its part; `--focus-ring` has no offset and no blur.
      ...style.boxShadow
        .split(/,(?![^(]*\))/)
        .map((shadow) => [...shadow.replace(/\([^)]*\)/g, '').matchAll(/(-?[\d.]+)px/g)])
        .map((lengths) => Math.abs(Number(lengths[3]?.[1] ?? 0))),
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
