import type { Attachment } from 'svelte/attachments';
import type { SafeElement, SafeNode } from './sanitize';

/**
 * A table of the preview keeps a short word whole only while the table fits (`RenderedHtml.svelte`): an unbroken word
 * is a width its column cannot give up, and a table has no scrolling box to take what its frame cannot hold. Whether the
 * words fit depends on the words, the type and the width the table has on the page, which no style rule can ask; so the
 * frame of the table is measured, and it says when the words do not fit.
 */

/** The attribute a table's frame carries while its table does not fit with its short words whole. */
export const TIGHT_ATTRIBUTE = 'data-tight';

/**
 * Measures the table with its short words whole and marks the frame when the table is then wider than the frame.
 *
 * @param frame the element around the table, as wide as the room the table has
 * @returns whether the table fits with its short words whole
 */
export function measureFit(frame: HTMLElement): boolean {
  const table = frame.querySelector('table');
  frame.removeAttribute(TIGHT_ATTRIBUTE);
  // Half a pixel of tolerance: the widths are rounded differently for the table and for its frame.
  const fits = table === null || table.getBoundingClientRect().width <= frame.clientWidth + 0.5;
  if (!fits) frame.setAttribute(TIGHT_ATTRIBUTE, '');
  return fits;
}

/**
 * @param node a node of a table
 * @returns whether it is a cell or holds one
 */
function holdsCell(node: SafeNode): boolean {
  if (node.type !== 'element') return false;
  return node.tag === 'th' || node.tag === 'td' || node.children.some(holdsCell);
}

/**
 * Keeps the mark of a table's frame current: measured when the table is drawn, again whenever the frame changes its
 * size, and again when the document has loaded its fonts, because a font that arrives late changes the width of the
 * words and not the size of the frame (`loadingdone` is fired "when the document is done loading fonts", CSS Font
 * Loading Module Level 3, 3.1 Events, https://www.w3.org/TR/css-font-loading-3/#FontFaceSet-events). A measurement
 * changes at most the height of the frame, and the same width and type give the same answer, so the measurements end.
 *
 * @param table the table's node. The page calls this with the node it draws, so a table that is drawn anew gets a new
 *   attachment and is measured anew (svelte.dev/docs/svelte/@attach, attachment factories); a table without a cell
 *   has no word to keep whole and is not measured
 * @returns the attachment for the frame of the table
 */
export function shortWordsThatFit(table: SafeElement): Attachment<HTMLElement> {
  return (frame) => {
    if (!holdsCell(table)) return undefined;
    const measure = (): void => {
      measureFit(frame);
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(frame);
    // Absent where the page has no font loading (the test page).
    const fonts: FontFaceSet | undefined = frame.ownerDocument.fonts;
    fonts?.addEventListener('loadingdone', measure);
    return () => {
      observer?.disconnect();
      fonts?.removeEventListener('loadingdone', measure);
      frame.removeAttribute(TIGHT_ATTRIBUTE);
    };
  };
}
