/**
 * The open dialogs of a page, found by their name without a role query. A role query decides for every element of the
 * page whether it is hidden and costs seconds over a large form in jsdom; the dialogs are few, so their names are read
 * from the dialogs themselves.
 */

/**
 * @returns the name of a dialog as an assistive technology takes it: the title it points to by `aria-labelledby`, else
 * its `aria-label`
 */
export function dialogName(dialog: HTMLElement): string {
  const labelledBy = dialog.getAttribute('aria-labelledby');
  if (labelledBy) {
    const title = labelledBy
      .split(/\s+/)
      .map((id) => dialog.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
      .filter((text) => text !== '')
      .join(' ');
    if (title !== '') return title;
  }
  return dialog.getAttribute('aria-label') ?? '';
}

/** @returns the open dialogs whose name `matches` (a text for the whole name, or a pattern) */
export function openDialogsNamed(matches: string | RegExp): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('dialog[open]')].filter((dialog) => {
    const name = dialogName(dialog);
    return typeof matches === 'string' ? name === matches : matches.test(name);
  });
}
