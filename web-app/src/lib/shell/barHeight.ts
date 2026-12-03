import type { Attachment } from 'svelte/attachments';

/**
 * The real heights of the shell's bars, published on the root for what must stand clear of them: the sticky bands below
 * the top bar and the scroll padding of the page (tokens.css, base.css). A bar is at least `--bar-height` high and grows
 * with what it holds — the controls at a larger default font size, a label of the bottom bar that wraps on a narrow
 * phone — so the clearance follows the height the bar really has, not the height it was meant to have.
 */

/** The custom property each bar's height is published as. */
export const BAR_HEIGHT_PROPERTIES = {
  top: '--top-bar-height',
  bottom: '--bottom-bar-height',
} as const;

/** A bar of the shell. */
export type Bar = keyof typeof BAR_HEIGHT_PROPERTIES;

/**
 * Publishes the border-box height of a bar on the root while the bar stands, and takes it back when the bar is not drawn
 * (the bottom bar beside the rail) or goes, so that tokens.css's fallback, the least height, holds again.
 *
 * @param bar which bar the element is
 * @returns the attachment for the bar's element
 */
export function publishBarHeight(bar: Bar): Attachment<HTMLElement> {
  return (element) => {
    const root = document.documentElement;
    const property = BAR_HEIGHT_PROPERTIES[bar];
    const publish = (height: number) => {
      if (height > 0) root.style.setProperty(property, `${height}px`);
      else root.style.removeProperty(property);
    };
    publish(element.getBoundingClientRect().height);
    if (typeof ResizeObserver === 'undefined') return () => root.style.removeProperty(property);
    const observer = new ResizeObserver((entries) => {
      const box = entries.at(-1)?.borderBoxSize?.[0];
      publish(box ? box.blockSize : element.getBoundingClientRect().height);
    });
    observer.observe(element, { box: 'border-box' });
    return () => {
      observer.disconnect();
      root.style.removeProperty(property);
    };
  };
}
