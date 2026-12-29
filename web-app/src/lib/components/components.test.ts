import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { parse } from 'svelte/compiler';
import { describe, expect, it, vi } from 'vitest';
import {
  ANNOUNCE_DELAY_MS,
  announce,
  announcements,
  clearAnnouncements,
} from '../shell/announcer.svelte';
import LiveRegions from '../shell/LiveRegions.svelte';
import { dialogName, openDialogsNamed } from '../test/dialogs';
import DialogWithSaveAct from '../test/DialogWithSaveAct.svelte';
import { textSnippet } from '../test/snippets';
import { declarationsOf, rulesOf, styleOf } from '../test/styles';
import TooltipWithMovingAnchor from '../test/TooltipWithMovingAnchor.svelte';
import Avatar from './Avatar.svelte';
import Button from './Button.svelte';
import ChoiceGroup from './ChoiceGroup.svelte';
import Dialog from './Dialog.svelte';
import Disclosure from './Disclosure.svelte';
import EmptyState from './EmptyState.svelte';
import Icon from './Icon.svelte';
import IconButton from './IconButton.svelte';
import Link from './Link.svelte';
import Notice from './Notice.svelte';
import Select from './Select.svelte';
import { activeBindings, setCharacterKeys } from './shortcuts';
import TagChips from './TagChips.svelte';
import TagFilter from './TagFilter.svelte';
import type { TagCatalog, TagFilterState } from '../catalogs/tags';
import Stepper from './Stepper.svelte';
import TextField from './TextField.svelte';
import Tooltip, { placeTooltip, TOOLTIP_EDGE } from './Tooltip.svelte';

/**
 * The directories of the kit below `src/lib`, as the design concept names them (_The kit_; `src/styles/` holds no
 * component). Every source guard of the kit reads this one list, so that a directory is never covered by one and missed
 * by another.
 */
const KIT_DIRS = ['brand', 'components', 'forms', 'shell', 'templates'];

/**
 * Gives an element the focus and says how it came: jsdom draws no focus ring, so whether the focus matches
 * `:focus-visible` (Selectors Level 4, https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo) is stated here, as
 * the browser answers it for the keyboard (yes) and for a click or a focus a script sets after one (no).
 *
 * @param element the element to focus
 * @param byKeyboard whether the focus is keyboard focus
 */
function focusAs(element: HTMLElement, byKeyboard: boolean): void {
  const matches = element.matches.bind(element);
  Object.defineProperty(element, 'matches', {
    configurable: true,
    value: (selector: string) =>
      selector === ':focus-visible'
        ? byKeyboard && element.ownerDocument.activeElement === element
        : matches(selector),
  });
  element.focus();
}

describe('Button', () => {
  it('acts on click and names its variant', async () => {
    const onclick = vi.fn();
    render(Button, { variant: 'primary', onclick, children: textSnippet('Save') });
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveClass('btn--primary');
    await fireEvent.click(button);
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it('says while busy that it cannot be taken now, stays focusable and ignores clicks', async () => {
    const onclick = vi.fn();
    const { container } = render(Button, { busy: true, onclick, children: textSnippet('Save') });
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).toBeEnabled();
    button.focus();
    expect(document.activeElement).toBe(button);
    await fireEvent.click(button);
    expect(onclick).not.toHaveBeenCalled();
    expect(container.querySelector('.btn__spinner')).not.toBeNull();
  });

  it('is no longer aria-disabled once the act has run', async () => {
    const onclick = vi.fn();
    const { rerender } = render(Button, { busy: true, onclick, children: textSnippet('Save') });
    await rerender({ busy: false });
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).not.toHaveAttribute('aria-disabled');
    await fireEvent.click(button);
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it('renders the icon left of the label', () => {
    const { container } = render(Button, { icon: 'act.search', children: textSnippet('Find') });
    expect(container.querySelector('[data-icon="act.search"]')).not.toBeNull();
  });

  it('sets an act like the plain text beside it only on request', () => {
    render(Button, { variant: 'ghost', inline: true, children: textSnippet('Scope') });
    expect(screen.getByRole('button', { name: 'Scope' })).toHaveClass('btn--ghost', 'btn--inline');
    render(Button, { variant: 'ghost', children: textSnippet('Threats') });
    expect(screen.getByRole('button', { name: 'Threats' })).not.toHaveClass('btn--inline');
    expect(declarationsOf('components/Button.svelte', '.btn.btn--inline')).toEqual({
      'min-block-size': '36px',
      'padding-inline': '0',
      color: 'inherit',
    });
  });

  it('places the act and its reason at the start of their line on request, at its end by default', () => {
    const start = render(Button, {
      disabledReason: 'Choose a row first.',
      reasonAlign: 'start',
      children: textSnippet('Add row'),
    });
    expect(start.container.querySelector('.btn-frame')).toHaveClass(
      'btn-with-reason',
      'btn-with-reason--start',
    );
    expect(screen.getByRole('button', { name: 'Add row' })).toHaveAccessibleDescription(
      'Choose a row first.',
    );
    const end = render(Button, {
      disabledReason: 'Nothing to remove.',
      children: textSnippet('Remove'),
    });
    expect(end.container.querySelector('.btn-frame')).toHaveClass('btn-with-reason');
    expect(end.container.querySelector('.btn-frame')).not.toHaveClass('btn-with-reason--start');
    // Without a reason the frame is no box of its own, wherever the reason would stand.
    const plain = render(Button, { reasonAlign: 'start', children: textSnippet('Keep') });
    expect(plain.container.querySelector('.btn-frame')).not.toHaveClass('btn-with-reason--start');
  });

  it('fills the width of its column only on request, the frame of its reason stretched under it', () => {
    const filled = render(Button, {
      fill: true,
      disabledReason: 'Nothing changed.',
      children: textSnippet('Save for everyone'),
    });
    expect(screen.getByRole('button', { name: 'Save for everyone' })).toHaveClass('btn--fill');
    expect(filled.container.querySelector('.btn-frame')).toHaveClass('btn-with-reason--fill');
    expect(declarationsOf('components/Button.svelte', '.btn.btn--fill')).toEqual({
      'inline-size': '100%',
    });
    expect(declarationsOf('components/Button.svelte', '.btn-frame.btn-with-reason--fill')).toEqual({
      'max-inline-size': 'none',
      'align-items': 'stretch',
    });
    const plain = render(Button, {
      disabledReason: 'Nothing changed.',
      children: textSnippet('Release'),
    });
    expect(screen.getByRole('button', { name: 'Release' })).not.toHaveClass('btn--fill');
    expect(plain.container.querySelector('.btn-frame')).not.toHaveClass('btn-with-reason--fill');
  });

  it('keeps the reason of a filling act at the start: the stretched frame decides no alignment of the text', () => {
    const { container } = render(Button, {
      fill: true,
      reasonAlign: 'start',
      disabledReason: 'Answer every question first.',
      children: textSnippet('Submit'),
    });
    expect(container.querySelector('.btn-frame')).toHaveClass(
      'btn-with-reason--start',
      'btn-with-reason--fill',
    );
    const rules = rulesOf(styleOf('components/Button.svelte'));
    const at = (selector: string) => rules.findIndex((rule) => rule.selector === selector);
    expect(at('.btn-frame.btn-with-reason--fill')).toBeGreaterThan(
      at('.btn-frame.btn-with-reason--start'),
    );
    expect(
      declarationsOf('components/Button.svelte', '.btn-with-reason--start .btn__reason'),
    ).toEqual({ 'text-align': 'start' });
    expect(
      declarationsOf('components/Button.svelte', '.btn-frame.btn-with-reason--fill')?.[
        'text-align'
      ],
    ).toBeUndefined();
  });

  /*
   * The acts of a wizard: with a reason, the reason stands under the whole button as with `fill`; the act that can be
   * taken keeps its own width, so the act beside it (Back) stays on its line.
   */
  it('fills only while it says why it cannot be taken, with fill="reason"', async () => {
    const { container, rerender } = render(Button, {
      fill: 'reason',
      reasonAlign: 'start',
      disabledReason: 'Fill in the required fields first.',
      children: textSnippet('Next'),
    });
    const button = screen.getByRole('button', { name: 'Next' });
    expect(container.querySelector('.btn-frame')).toHaveClass(
      'btn-with-reason--fill',
      'btn-with-reason--start',
    );
    expect(button).not.toHaveClass('btn--fill');

    await rerender({
      fill: 'reason',
      reasonAlign: 'start',
      disabledReason: null,
      children: textSnippet('Next'),
    });
    expect(screen.getByRole('button', { name: 'Next' })).toBe(button);
    expect(button).not.toHaveClass('btn--fill');
    expect(container.querySelector('.btn-frame')).not.toHaveClass('btn-with-reason--fill');
  });

  it('lets a long label wrap inside its room only on request, from the start or centred when it fills', () => {
    render(Button, { wrap: true, children: textSnippet('Complete the stage Containment') });
    expect(screen.getByRole('button', { name: 'Complete the stage Containment' })).toHaveClass(
      'btn--wrap',
    );
    render(Button, { children: textSnippet('Keep') });
    expect(screen.getByRole('button', { name: 'Keep' })).not.toHaveClass('btn--wrap');
    expect(declarationsOf('components/Button.svelte', '.btn.btn--wrap')).toEqual({
      'max-inline-size': '100%',
      'white-space': 'normal',
      'text-align': 'start',
    });
    expect(declarationsOf('components/Button.svelte', '.btn.btn--wrap.btn--fill')).toEqual({
      'text-align': 'center',
    });
  });

  it('sets the reason as large as the text beside it only on request', () => {
    const large = render(Button, {
      reasonSize: 'sm',
      disabledReason: 'The configuration is in force.',
      children: textSnippet('Save for everyone'),
    });
    expect(large.container.querySelector('.btn__reason')).toHaveClass('btn__reason--sm');
    const small = render(Button, {
      disabledReason: 'Nothing changed.',
      children: textSnippet('Release'),
    });
    expect(small.container.querySelector('.btn__reason')).not.toHaveClass('btn__reason--sm');
    expect(declarationsOf('components/Button.svelte', '.btn__reason.btn__reason--sm')).toEqual({
      'font-size': 'var(--text-sm)',
      'line-height': 'var(--line-height-sm)',
    });
  });

  it('sets an act as a row of a list of places only on request, in the ink of text or of links', () => {
    render(Button, { variant: 'ghost', row: 'text', children: textSnippet('Retention period') });
    const text = screen.getByRole('button', { name: 'Retention period' });
    expect(text).toHaveClass('btn--row');
    expect(text).not.toHaveClass('btn--row-link');
    render(Button, { variant: 'ghost', row: 'link', children: textSnippet('Categories') });
    expect(screen.getByRole('button', { name: 'Categories' })).toHaveClass(
      'btn--row',
      'btn--row-link',
    );
    render(Button, { variant: 'ghost', children: textSnippet('Plain') });
    const plain = screen.getByRole('button', { name: 'Plain' });
    expect(plain).not.toHaveClass('btn--row');
    expect(plain).not.toHaveClass('btn--row-link');
    expect(declarationsOf('components/Button.svelte', '.btn.btn--row')).toEqual({
      'justify-content': 'flex-start',
      'inline-size': '100%',
      'line-height': 'var(--line-height-sm)',
      color: 'var(--color-text-primary)',
      'white-space': 'normal',
      'text-align': 'start',
    });
    expect(declarationsOf('components/Button.svelte', '.btn.btn--row-link')).toEqual({
      color: 'var(--color-brand)',
      'text-decoration': 'underline',
    });
  });
});

/** @returns a keydown that bubbles from the page's body to the window, cancelable as a real one is */
function pressKey(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  document.body.dispatchEvent(event);
  return event;
}

describe('an act of a binding (shortcut)', () => {
  it('carries the save binding’s aria-keyshortcuts and a tooltip that names the keys as its description', () => {
    render(Button, { shortcut: 'save', 'data-testid': 'save', children: textSnippet('Save') });
    const button = screen.getByRole('button', { name: 'Save' });
    const tip = screen.getByTestId('save-keys');
    expect(button).toHaveAttribute('aria-keyshortcuts', 'Meta+S Control+S');
    expect(tip.textContent).toBe('Ctrl+S');
    expect(button.getAttribute('aria-describedby')?.split(' ')).toContain(tip.id);
    expect(tip).not.toHaveAttribute('aria-hidden');
  });

  it('runs as a click does when its keys are pressed, and keeps the browser from its own default', () => {
    const onclick = vi.fn();
    render(Button, { shortcut: 'save', onclick, children: textSnippet('Save') });
    const event = pressKey('s', { ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(onclick).toHaveBeenCalledTimes(1);
    pressKey('s', { metaKey: true });
    expect(onclick).toHaveBeenCalledTimes(2);
  });

  it('only takes the focus while it cannot be taken now, its reason read beside it', async () => {
    const onclick = vi.fn();
    render(Button, {
      shortcut: 'save',
      onclick,
      disabledReason: 'Nothing changed.',
      children: textSnippet('Save'),
    });
    const button = screen.getByRole('button', { name: 'Save' });
    pressKey('s', { ctrlKey: true });
    await vi.waitFor(() => expect(button).toHaveFocus());
    expect(onclick).not.toHaveBeenCalled();
    expect(button).toHaveAccessibleDescription(expect.stringContaining('Nothing changed.'));
  });

  it('keeps the caller’s own description beside the keys', () => {
    render(Button, {
      shortcut: 'save',
      'aria-describedby': 'own-note',
      'data-testid': 'save',
      children: textSnippet('Save'),
    });
    const ids = screen.getByRole('button', { name: 'Save' }).getAttribute('aria-describedby');
    expect(ids?.split(' ')).toEqual(['own-note', screen.getByTestId('save-keys').id]);
  });

  it('runs no more once it is gone', () => {
    const onclick = vi.fn();
    const { unmount } = render(Button, {
      shortcut: 'save',
      onclick,
      children: textSnippet('Save'),
    });
    unmount();
    const event = pressKey('s', { ctrlKey: true });
    expect(onclick).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('runs the act drawn last when two acts hold one binding, and that one once', () => {
    const first = vi.fn();
    const second = vi.fn();
    render(Button, { shortcut: 'create', onclick: first, children: textSnippet('New scope') });
    render(Button, { shortcut: 'create', onclick: second, children: textSnippet('New report') });
    pressKey('n');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('carries no keys, no tooltip and runs on no key of a single-key binding while those are switched off', () => {
    setCharacterKeys(false);
    const onclick = vi.fn();
    render(Button, {
      shortcut: 'create',
      onclick,
      'data-testid': 'new',
      children: textSnippet('New'),
    });
    const button = screen.getByRole('button', { name: 'New' });
    expect(button).not.toHaveAttribute('aria-keyshortcuts');
    expect(button).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByTestId('new-keys')).toBeNull();
    pressKey('n');
    expect(onclick).not.toHaveBeenCalled();
  });

  it('keeps its keys for a binding with a modifier while the single-key shortcuts are off', () => {
    setCharacterKeys(false);
    render(Button, { shortcut: 'save', children: textSnippet('Save') });
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute(
      'aria-keyshortcuts',
      'Meta+S Control+S',
    );
  });

  it('takes no key while the focus is in a text field, for a single-key binding', () => {
    const onclick = vi.fn();
    render(Button, { shortcut: 'create', onclick, children: textSnippet('New') });
    const field = document.createElement('input');
    document.body.append(field);
    field.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true }),
    );
    expect(onclick).not.toHaveBeenCalled();
    field.remove();
  });

  it('as a link, carries the create binding’s key and its tooltip, and follows the key as a click does', () => {
    const onclick = vi.fn((event: MouseEvent) => event.preventDefault());
    render(Link, {
      href: '/samm/scope/new',
      look: 'primary',
      shortcut: 'create',
      onclick,
      'data-testid': 'new-scope',
      children: textSnippet('New scope'),
    });
    const link = screen.getByRole('link', { name: 'New scope' });
    const tip = screen.getByTestId('new-scope-keys');
    expect(link).toHaveAttribute('aria-keyshortcuts', 'N');
    expect(tip.textContent).toBe('N');
    expect(link).toHaveAttribute('aria-describedby', tip.id);
    pressKey('n');
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it('as a link of a binding that holds on focus only, names its keys but mounts no scope of its own', () => {
    const onclick = vi.fn((event: MouseEvent) => event.preventDefault());
    render(Link, {
      href: '/samm/scope/payments/assessment/sm',
      shortcut: 'practice-next',
      onclick,
      'data-testid': 'next',
      children: textSnippet('Next: Strategy and Metrics'),
    });
    expect(screen.getByRole('link', { name: 'Next: Strategy and Metrics' })).toHaveAttribute(
      'aria-keyshortcuts',
      'Shift+J',
    );
    expect(screen.getByTestId('next-keys').textContent).toBe('Shift+J');
    pressKey('J', { shiftKey: true });
    expect(onclick).not.toHaveBeenCalled();
  });

  it('as a link without a binding, keeps no tooltip and no keys', () => {
    render(Link, { href: '/samm', children: textSnippet('SAMM') });
    const link = screen.getByRole('link', { name: 'SAMM' });
    expect(link).not.toHaveAttribute('aria-keyshortcuts');
    expect(link).not.toHaveAttribute('aria-describedby');
  });
});

describe('Icon', () => {
  it('paints a known icon, decorative or named', () => {
    const { container } = render(Icon, { name: 'lens.due', size: 16 });
    const icon = container.querySelector('.ui-icon') as HTMLElement;
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon.style.getPropertyValue('--ui-icon-size')).toBe('16px');
    render(Icon, { name: 'lens.due', label: 'Due' });
    expect(screen.getByRole('img', { name: 'Due' })).toBeInTheDocument();
  });

  it('draws nothing for an unknown name', () => {
    const { container } = render(Icon, { name: 'nope' });
    expect(container.querySelector('.ui-icon')).toBeNull();
  });
});

describe('Avatar with the initials of the directory', () => {
  it('shows the given initials instead of the letters of the name', () => {
    const { container } = render(Avatar, { name: 'Zoë Müller-Lüdenscheidt', initials: 'ZML' });
    expect(container.querySelector('.avatar')).toHaveAttribute('data-initials', 'ZML');
  });

  it('keeps the given initials when it stands for the name', () => {
    render(Avatar, { name: 'Noor Haddad', initials: 'NoH', labelled: true });
    expect(screen.getByRole('img', { name: 'Noor Haddad' })).toHaveAttribute(
      'data-initials',
      'NoH',
    );
  });

  it('falls back to the letters of the name for empty initials', () => {
    const { container } = render(Avatar, { name: 'Alex Example', initials: '' });
    expect(container.querySelector('.avatar')).toHaveAttribute('data-initials', 'AE');
  });
});

describe('IconButton', () => {
  it('carries its label as accessible name and its pressed state', () => {
    render(IconButton, { icon: 'act.back', label: 'Collapse', pressed: true });
    expect(screen.getByRole('button', { name: 'Collapse' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

/**
 * The kit's tooltip (WCAG 2.1 SC 1.4.13): it opens on hover and on focus, Escape dismisses it without moving the focus,
 * the pointer can rest on it, and it describes its trigger without naming it.
 */
describe('Tooltip', () => {
  /**
   * @param name the trigger's accessible name (test data)
   * @returns a trigger that sets the id it receives as its `aria-describedby`
   */
  const trigger = (name: string) =>
    createRawSnippet((describedBy: () => string | undefined) => ({
      render: () => {
        const id = describedBy();
        const reference = id ? ` aria-describedby="${id}"` : '';
        return `<button type="button" aria-label="${name}"${reference}>${name.charAt(0)}</button>`;
      },
    }));

  const TEXT = 'Kept in the archive since 2024';

  function renderTip(props: Record<string, unknown> = {}) {
    const view = render(Tooltip, { text: TEXT, children: trigger('Archive'), ...props });
    const button = screen.getByRole('button', { name: 'Archive' });
    const wrapper = view.container.querySelector('.tooltip-trigger') as HTMLElement;
    const tip = screen.getByRole('tooltip', { hidden: true });
    return { button, wrapper, tip };
  }

  it('stays closed until the pointer or the focus comes to its trigger', () => {
    const { tip } = renderTip();
    expect(tip).toHaveAttribute('hidden');
    expect(tip).toHaveTextContent(TEXT);
  });

  it('opens while the pointer rests on its trigger and closes when it leaves', async () => {
    const { wrapper, tip } = renderTip();
    await fireEvent.pointerEnter(wrapper);
    expect(tip).not.toHaveAttribute('hidden');
    await fireEvent.pointerLeave(wrapper);
    expect(tip).toHaveAttribute('hidden');
  });

  it('opens while the keyboard focus stands on its trigger and closes when it leaves', async () => {
    const { button, tip } = renderTip();
    focusAs(button, true);
    await fireEvent.focusIn(button);
    expect(tip).not.toHaveAttribute('hidden');
    button.blur();
    await fireEvent.focusOut(button, { relatedTarget: null });
    expect(tip).toHaveAttribute('hidden');
  });

  it('closes on Escape and leaves the focus on its trigger, until the focus comes back', async () => {
    const { button, tip } = renderTip();
    focusAs(button, true);
    await fireEvent.focusIn(button);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(tip).toHaveAttribute('hidden');
    expect(document.activeElement).toBe(button);
    // A dismissal holds while the focus stays; it ends once pointer and focus have left.
    await fireEvent.focusOut(button, { relatedTarget: null });
    await fireEvent.focusIn(button);
    expect(tip).not.toHaveAttribute('hidden');
  });

  it('consumes Escape outside a dialog before what holds it sees the key, and only while it is shown', async () => {
    const { button, tip } = renderTip();
    // What a holder does: it listens in the bubble phase on an element that holds the trigger.
    const dialogLevel = vi.fn();
    document.body.addEventListener('keydown', dialogLevel);
    try {
      focusAs(button, true);
      await fireEvent.focusIn(button);
      // The tooltip is shown: its Escape is the one that counts, cancelled so the browser takes no close request either.
      const reachedDefault = await fireEvent.keyDown(button, { key: 'Escape', cancelable: true });
      expect(reachedDefault).toBe(false);
      expect(dialogLevel).not.toHaveBeenCalled();
      expect(tip).toHaveAttribute('hidden');
      // Nothing is shown any more: the next Escape goes its way to what holds the trigger.
      const second = await fireEvent.keyDown(button, { key: 'Escape', cancelable: true });
      expect(second).toBe(true);
      expect(dialogLevel).toHaveBeenCalledTimes(1);
    } finally {
      document.body.removeEventListener('keydown', dialogLevel);
    }
  });

  it('leaves every other key alone, shown or not', async () => {
    const { button } = renderTip();
    const dialogLevel = vi.fn();
    document.body.addEventListener('keydown', dialogLevel);
    try {
      focusAs(button, true);
      await fireEvent.focusIn(button);
      await fireEvent.keyDown(button, { key: 'Tab' });
      expect(dialogLevel).toHaveBeenCalledTimes(1);
    } finally {
      document.body.removeEventListener('keydown', dialogLevel);
    }
  });

  it('shows nothing on a focus that is no keyboard focus, and leaves Escape to what holds it', async () => {
    const { button, tip } = renderTip();
    const dialogLevel = vi.fn();
    document.body.addEventListener('keydown', dialogLevel);
    try {
      focusAs(button, false);
      await fireEvent.focusIn(button);
      expect(document.activeElement).toBe(button);
      expect(tip).toHaveAttribute('hidden');
      const reachedDefault = await fireEvent.keyDown(button, { key: 'Escape', cancelable: true });
      expect(reachedDefault).toBe(true);
      expect(dialogLevel).toHaveBeenCalledTimes(1);
    } finally {
      document.body.removeEventListener('keydown', dialogLevel);
    }
  });

  it('leaves no tooltip open after a click on its trigger once the pointer has gone', async () => {
    const { button, wrapper, tip } = renderTip();
    await fireEvent.pointerEnter(wrapper);
    expect(tip).not.toHaveAttribute('hidden');
    // A click focuses the button without a focus ring: the focus that stays keeps no tooltip open.
    focusAs(button, false);
    await fireEvent.focusIn(button);
    await fireEvent.click(button);
    await fireEvent.pointerLeave(wrapper);
    expect(document.activeElement).toBe(button);
    expect(tip).toHaveAttribute('hidden');
  });

  describe('on the focus of the element that holds its trigger (followFocus)', () => {
    /** A figure that cannot take the focus itself, as the meter inside a row link. */
    const figure = createRawSnippet(() => ({ render: () => '<span>Figure</span>' }));

    /**
     * @param props the props of the tooltip besides its text and its trigger
     * @returns the link that holds the tooltip, the tooltip and a way to take the link away again
     */
    function renderInLink(props: Record<string, unknown> = {}) {
      const link = document.createElement('a');
      link.href = '/row';
      document.body.append(link);
      // `target` is an option of `render`, not a prop: the link is where the tooltip is mounted.
      render(Tooltip, { target: link, props: { text: TEXT, children: figure, ...props } });
      const tip = screen.getByRole('tooltip', { hidden: true });
      return { link, tip };
    }

    it('opens while the keyboard focus stands on the holder and closes when it leaves', async () => {
      const { link, tip } = renderInLink({ followFocus: true });
      try {
        expect(tip).toHaveAttribute('hidden');
        link.focus();
        await tick();
        expect(tip).not.toHaveAttribute('hidden');
        link.blur();
        await tick();
        expect(tip).toHaveAttribute('hidden');
      } finally {
        link.remove();
      }
    });

    it('closes on Escape, leaves the focus on the holder and returns once the focus comes back', async () => {
      const { link, tip } = renderInLink({ followFocus: true });
      try {
        link.focus();
        await tick();
        const reachedDefault = await fireEvent.keyDown(link, { key: 'Escape', cancelable: true });
        expect(reachedDefault).toBe(false);
        expect(tip).toHaveAttribute('hidden');
        expect(document.activeElement).toBe(link);
        link.blur();
        await tick();
        link.focus();
        await tick();
        expect(tip).not.toHaveAttribute('hidden');
      } finally {
        link.remove();
      }
    });

    describe('attached while the holder already has the focus', () => {
      /**
       * @param props the props of the tooltip besides its text and its trigger
       * @param focusFirst whether the holder takes the focus before the tooltip is attached, as a kept row does
       * @param byKeyboard whether the holder shows a focus ring; false stands for a focus that a click gave
       * @returns the link that holds the tooltip and the tooltip
       */
      async function attachInto(
        props: Record<string, unknown>,
        focusFirst: boolean,
        byKeyboard = true,
      ) {
        const link = document.createElement('a');
        link.href = '/row';
        document.body.append(link);
        if (!byKeyboard) {
          const matches = link.matches.bind(link);
          Object.defineProperty(link, 'matches', {
            configurable: true,
            value: (selector: string) =>
              selector === ':focus-visible' ? false : matches(selector),
          });
        }
        if (focusFirst) link.focus();
        render(Tooltip, { target: link, props: { text: TEXT, children: figure, ...props } });
        await tick();
        return { link, tip: screen.getByRole('tooltip', { hidden: true }) };
      }

      it('shows at once, closes on blur and on Escape, and returns with the focus', async () => {
        const { link, tip } = await attachInto({ followFocus: true }, true);
        try {
          expect(tip).not.toHaveAttribute('hidden');
          const reachedDefault = await fireEvent.keyDown(link, { key: 'Escape', cancelable: true });
          expect(reachedDefault).toBe(false);
          expect(tip).toHaveAttribute('hidden');
          link.blur();
          await tick();
          link.focus();
          await tick();
          expect(tip).not.toHaveAttribute('hidden');
          link.blur();
          await tick();
          expect(tip).toHaveAttribute('hidden');
        } finally {
          link.remove();
        }
      });

      it('stays hidden when the holder has no focus', async () => {
        const { link, tip } = await attachInto({ followFocus: true }, false);
        try {
          expect(tip).toHaveAttribute('hidden');
        } finally {
          link.remove();
        }
      });

      it('stays hidden when a click gave the holder its focus', async () => {
        const { link, tip } = await attachInto({ followFocus: true }, true, false);
        try {
          expect(document.activeElement).toBe(link);
          expect(tip).toHaveAttribute('hidden');
        } finally {
          link.remove();
        }
      });

      it('stays hidden for a tooltip that does not ask to follow the focus', async () => {
        const { link, tip } = await attachInto({}, true);
        try {
          expect(tip).toHaveAttribute('hidden');
        } finally {
          link.remove();
        }
      });
    });

    it('stays closed on the focus of the holder unless it asks to follow it', async () => {
      const { link, tip } = renderInLink();
      try {
        link.focus();
        await tick();
        expect(tip).toHaveAttribute('hidden');
      } finally {
        link.remove();
      }
    });

    it('is unchanged where no focusable element holds its trigger', async () => {
      const { wrapper, tip } = renderTip({ followFocus: true });
      expect(tip).toHaveAttribute('hidden');
      await fireEvent.pointerEnter(wrapper);
      expect(tip).not.toHaveAttribute('hidden');
      await fireEvent.pointerLeave(wrapper);
      expect(tip).toHaveAttribute('hidden');
    });
  });

  it('stays open while the pointer moves from its trigger onto it', async () => {
    const { wrapper, tip } = renderTip();
    await fireEvent.pointerEnter(wrapper);
    // The tooltip stands inside the trigger's wrapper: the pointer on it has not left the wrapper.
    expect(wrapper.contains(tip)).toBe(true);
    await fireEvent.pointerEnter(tip);
    expect(tip).not.toHaveAttribute('hidden');
  });

  it('describes its trigger by its id and leaves the accessible name alone', () => {
    const { button, tip } = renderTip();
    expect(tip.id).not.toBe('');
    expect(button).toHaveAttribute('aria-describedby', tip.id);
    expect(button).toHaveAccessibleName('Archive');
    expect(button).toHaveAccessibleDescription(TEXT);
  });

  it('gives a text that only repeats the name no reference and hides it from assistive technology', () => {
    const { button, tip } = renderTip({ text: 'Archive', repeatsName: true });
    expect(button).not.toHaveAttribute('aria-describedby');
    expect(button).toHaveAccessibleName('Archive');
    expect(tip).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows for an anchor it does not hold as the caller says, and reports the pointer and Escape', async () => {
    const anchor = document.createElement('span');
    document.body.append(anchor);
    const onhover = vi.fn();
    const ondismiss = vi.fn();
    // `anchor` is also an option of `render`, so the props stand under `props`.
    const { rerender } = render(Tooltip, {
      props: { text: TEXT, anchor, open: false, id: 'tip-of-anchor', onhover, ondismiss },
    });
    const tip = screen.getByRole('tooltip', { hidden: true });
    expect(tip.id).toBe('tip-of-anchor');
    expect(tip).toHaveAttribute('hidden');
    await rerender({ open: true });
    expect(tip).not.toHaveAttribute('hidden');
    await fireEvent.pointerEnter(tip);
    expect(onhover).toHaveBeenLastCalledWith(true);
    await fireEvent.pointerLeave(tip);
    expect(onhover).toHaveBeenLastCalledWith(false);
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(ondismiss).toHaveBeenCalledTimes(1);
    anchor.remove();
  });

  it('is placed against the new element when the getter of its anchor returns another one', async () => {
    // A chart passes one stable getter that reads its active point: with the text and `open` unchanged, the reference of
    // the getter never changes, so only what the getter reads can tell the tooltip that it stands elsewhere.
    const first = document.createElement('span');
    const second = document.createElement('span');
    document.body.append(first, second);
    vi.spyOn(first, 'getBoundingClientRect').mockReturnValue({
      top: 300,
      left: 100,
      width: 20,
      height: 20,
    } as DOMRect);
    vi.spyOn(second, 'getBoundingClientRect').mockReturnValue({
      top: 500,
      left: 400,
      width: 20,
      height: 20,
    } as DOMRect);
    try {
      const { component } = render(TooltipWithMovingAnchor, {
        props: { text: TEXT, anchors: [first, second] },
      });
      const tip = screen.getByRole('tooltip');
      await vi.waitFor(() => expect(tip.style.getPropertyValue('--tooltip-top')).toBe('300px'));
      expect(tip.style.getPropertyValue('--tooltip-left')).toBe('110px');
      component.moveTo(1);
      await vi.waitFor(() => expect(tip.style.getPropertyValue('--tooltip-top')).toBe('500px'));
      expect(tip.style.getPropertyValue('--tooltip-left')).toBe('410px');
    } finally {
      first.remove();
      second.remove();
    }
  });

  it('is measured again on the side it falls back to, whose bridge gives it another size', async () => {
    const anchor = document.createElement('span');
    document.body.append(anchor);
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue({
      top: 20,
      left: 362,
      width: 24,
      height: 24,
    } as DOMRect);
    vi.stubGlobal('innerWidth', 390);
    vi.stubGlobal('innerHeight', 100);
    try {
      const props = { text: TEXT, anchor, open: false, side: 'beside' as const };
      const { rerender } = render(Tooltip, { props });
      const tip = screen.getByRole('tooltip', { hidden: true });
      vi.spyOn(tip, 'getBoundingClientRect').mockImplementation(
        () =>
          ({
            width: 200,
            height: tip.classList.contains('tooltip--beside') ? 72 : 76,
          }) as DOMRect,
      );
      await rerender({ open: true });
      // The window's 100 px less the edge room of 8 px and the 76 px it has below its trigger.
      await vi.waitFor(() => expect(tip.style.getPropertyValue('--tooltip-top')).toBe('16px'));
      expect(tip).toHaveClass('tooltip--below');
      expect(tip).not.toHaveClass('tooltip--measuring');
    } finally {
      vi.unstubAllGlobals();
      anchor.remove();
    }
  });

  it('shows nothing while it has no text', async () => {
    const { button, tip } = renderTip({ text: '' });
    await fireEvent.pointerEnter(button.parentElement as HTMLElement);
    expect(tip).toHaveAttribute('hidden');
  });

  describe('placement in a phone window of 390 by 844 pixels', () => {
    const PHONE = { width: 390, height: 844 };
    const TIP = { width: 240, height: 64 };

    /** @returns whether the placed tooltip stands inside the window, its edge kept */
    const inside = (place: { top: number; left: number }, tip = TIP) =>
      place.left >= TOOLTIP_EDGE &&
      place.left + tip.width <= PHONE.width - TOOLTIP_EDGE &&
      place.top >= TOOLTIP_EDGE &&
      place.top + tip.height <= PHONE.height - TOOLTIP_EDGE;

    it('stands above a trigger at the right and bottom edges and is pushed back inside', () => {
      const place = placeTooltip({ top: 810, left: 362, width: 24, height: 24 }, TIP, PHONE);
      expect(place.side).toBe('above');
      expect(place.top).toBe(810 - TIP.height);
      expect(place.left).toBe(PHONE.width - TOOLTIP_EDGE - TIP.width);
      expect(inside(place)).toBe(true);
    });

    it('flips below a trigger at the top edge, and above one at the bottom edge when below is preferred', () => {
      const below = placeTooltip({ top: 10, left: 4, width: 24, height: 24 }, TIP, PHONE);
      expect(below.side).toBe('below');
      expect(below.top).toBe(34);
      expect(below.left).toBe(TOOLTIP_EDGE);
      expect(inside(below)).toBe(true);
      const above = placeTooltip(
        { top: 800, left: 180, width: 24, height: 24 },
        TIP,
        PHONE,
        'below',
      );
      expect(above.side).toBe('above');
      expect(inside(above)).toBe(true);
    });

    it('stands beside its trigger where it is asked to and the width allows it, else above or below', () => {
      const WIDE = { width: 1024, height: 768 };
      const entry = { top: 200, left: 12, width: 208, height: 38 };
      const beside = placeTooltip(entry, TIP, WIDE, 'beside');
      expect(beside).toEqual({ side: 'beside', left: 220, top: 200 + 19 - 32 });
      const last = placeTooltip({ ...entry, top: 720 }, TIP, WIDE, 'beside');
      expect(last.side).toBe('beside');
      expect(last.top).toBe(WIDE.height - TOOLTIP_EDGE - TIP.height);
      const narrow = placeTooltip(entry, TIP, PHONE, 'beside');
      expect(narrow.side).toBe('above');
      expect(inside(narrow)).toBe(true);
    });

    it('takes the side with more room and stays inside when neither side fits', () => {
      const tall = { width: 240, height: 600 };
      const place = placeTooltip({ top: 300, left: 180, width: 24, height: 24 }, tall, PHONE);
      expect(place.side).toBe('below');
      expect(inside(place, tall)).toBe(true);
    });
  });

  describe('a tooltip taller than a short or zoomed window', () => {
    const SHORT = { width: 390, height: 100 };

    it('is limited to the window less the edge room, and scrolls inside', () => {
      expect(declarationsOf('components/Tooltip.svelte', '.tooltip')?.['max-block-size']).toBe(
        'calc(100dvh - 2 * var(--tooltip-edge, 8px))',
      );
      const box = declarationsOf('components/Tooltip.svelte', '.tooltip__box');
      expect(box).toMatchObject({
        'min-block-size': '0',
        'overflow-y': 'auto',
        'overflow-block': 'auto',
      });
      // The fallback stands first: a browser without `overflow-block` keeps it, and one with it takes the later one.
      const order = Object.keys(box ?? {});
      expect(order.indexOf('overflow-y')).toBeLessThan(order.indexOf('overflow-block'));
    });

    it('takes the edge room of the limit from the same constant the placement keeps', () => {
      const { tip } = renderTip({ text: 'A long text' });
      expect(tip.style.getPropertyValue('--tooltip-edge')).toBe(`${TOOLTIP_EDGE}px`);
    });

    it('is placed from the limited height inside a window of 100 pixels', () => {
      // 112 pixels of text in a window of 100: the limit leaves 100 - 2 * 8 = 84, which the placement can keep inside.
      const limited = { width: 240, height: SHORT.height - 2 * TOOLTIP_EDGE };
      const place = placeTooltip({ top: 40, left: 180, width: 24, height: 24 }, limited, SHORT);
      expect(place.top).toBe(TOOLTIP_EDGE);
      expect(place.top + limited.height).toBe(SHORT.height - TOOLTIP_EDGE);
    });
  });

  it('has no motion of its own and keeps its border under forced colours', () => {
    expect(styleOf('components/Tooltip.svelte')).not.toMatch(/transition|animation/);
    expect(
      declarationsOf(
        'components/Tooltip.svelte',
        '.tooltip__box',
        '@media (forced-colors: active)',
      ),
    ).toEqual({ 'border-color': 'CanvasText' });
  });
});

describe('Link', () => {
  it('renders a link, quiet on request', () => {
    render(Link, { href: '/samm', quiet: true, children: textSnippet('SAMM') });
    const link = screen.getByRole('link', { name: 'SAMM' });
    expect(link).toHaveAttribute('href', '/samm');
    expect(link).toHaveClass('link--quiet');
    expect(link).not.toHaveClass('link--target');
  });

  it('takes a target of its own height on request, for a link that stands alone in a line', () => {
    render(Link, { href: '/docs/policy', touchTarget: true, children: textSnippet('Policy') });
    expect(screen.getByRole('link', { name: 'Policy' })).toHaveClass('link', 'link--target');
  });

  it.each([
    ['row', ['link--row'], ['link--button']],
    ['primary', ['link--button', 'link--primary'], ['link--row']],
    ['secondary', ['link--button', 'link--secondary'], ['link--row']],
  ] as const)('shows the look %s by its own classes', (look, own, foreign) => {
    render(Link, { href: '/samm', look, children: textSnippet('Open') });
    const link = screen.getByRole('link', { name: 'Open' });
    expect(link).toHaveClass(...own);
    for (const name of foreign) expect(link).not.toHaveClass(name);
  });

  it.each([
    [true, 'link--target'],
    ['always', 'link--target-always'],
    ['flush', 'link--target-flush'],
  ] as const)('gives the target %s its own class and no other', (touchTarget, own) => {
    render(Link, { href: '/samm', touchTarget, children: textSnippet('Open') });
    const classes = [...screen.getByRole('link', { name: 'Open' }).classList];
    expect(classes.filter((name) => name.startsWith('link--target'))).toEqual([own]);
  });

  it('underlines a quiet link under the pointer and cuts its words only on request', () => {
    render(Link, {
      href: '/samm',
      quiet: true,
      hoverUnderline: true,
      truncate: true,
      children: textSnippet('Payments'),
    });
    expect(screen.getByRole('link', { name: 'Payments' })).toHaveClass(
      'link--hover-underline',
      'link--truncate',
    );
    render(Link, { href: '/due', quiet: true, children: textSnippet('Due') });
    const plain = screen.getByRole('link', { name: 'Due' });
    expect(plain).not.toHaveClass('link--hover-underline');
    expect(plain).not.toHaveClass('link--truncate');
  });

  it('sizes its targets by --target-min, the way up at 44 px, and keeps the line of a flush title', () => {
    const link = 'components/Link.svelte';
    expect(declarationsOf(link, '.link--target')?.['min-block-size']).toContain(
      'var(--target-min)',
    );
    expect(declarationsOf(link, '.link--target-always')?.['min-block-size']).toBe('44px');
    const flush = declarationsOf(link, '.link--target-flush');
    expect(flush?.['padding-block']).toContain('var(--target-min)');
    expect(flush?.['margin-block']).toContain('var(--target-min)');
  });

  it('takes the display, the height and the quiet hover ink a container sets, each with its own default', () => {
    const link = 'components/Link.svelte';
    expect(declarationsOf(link, ':where(.link:not(.link--button))')).toMatchObject({
      display: 'var(--link-display, inline)',
      'min-block-size': 'var(--link-min-block-size, auto)',
    });
    expect(declarationsOf(link, '.link--quiet:hover')?.color).toBe(
      'var(--link-quiet-hover-color, inherit)',
    );
  });

  it.each([
    ['components/Notice.svelte', '.notice__actions'],
    ['components/EmptyState.svelte', '.empty__actions'],
  ])(
    '%s makes a link among its acts a target of 44 px through the custom properties',
    (file, acts) => {
      expect(declarationsOf(file, acts)).toMatchObject({
        '--link-display': 'inline-flex',
        '--link-min-block-size': '44px',
      });
    },
  );

  it('shown as a button, fills its column only on request', () => {
    render(Link, { href: '/release', look: 'primary', fill: true, children: textSnippet('Open') });
    expect(screen.getByRole('link', { name: 'Open' })).toHaveClass('link--fill');
    render(Link, { href: '/release', look: 'primary', children: textSnippet('Plain') });
    expect(screen.getByRole('link', { name: 'Plain' })).not.toHaveClass('link--fill');
    // A link that is not shown as a button keeps its own width.
    render(Link, { href: '/release', fill: true, children: textSnippet('Text') });
    expect(screen.getByRole('link', { name: 'Text' })).not.toHaveClass('link--fill');
    expect(declarationsOf('components/Link.svelte', '.link--button.link--fill')).toEqual({
      'inline-size': '100%',
    });
  });

  it('shown as a button, lets a long label wrap only on request, from the start or centred when it fills', () => {
    render(Link, {
      href: '/release',
      look: 'secondary',
      wrap: true,
      children: textSnippet('Review the changes'),
    });
    expect(screen.getByRole('link', { name: 'Review the changes' })).toHaveClass('link--wrap');
    render(Link, { href: '/release', look: 'secondary', children: textSnippet('Plain') });
    expect(screen.getByRole('link', { name: 'Plain' })).not.toHaveClass('link--wrap');
    render(Link, { href: '/release', look: 'row', wrap: true, children: textSnippet('Row') });
    expect(screen.getByRole('link', { name: 'Row' })).not.toHaveClass('link--wrap');
    expect(declarationsOf('components/Link.svelte', '.link--button.link--wrap')).toEqual({
      'max-inline-size': '100%',
      'white-space': 'normal',
      'text-align': 'start',
    });
    expect(declarationsOf('components/Link.svelte', '.link--button.link--wrap.link--fill')).toEqual(
      { 'text-align': 'center' },
    );
  });

  it('gives a short id alone in a cell a square target only on request', () => {
    render(Link, { href: '/risks/R-7', touchTarget: 'square', children: textSnippet('R-7') });
    expect(screen.getByRole('link', { name: 'R-7' })).toHaveClass(
      'link--target',
      'link--target-square',
    );
    render(Link, { href: '/risks/R-8', touchTarget: true, children: textSnippet('R-8') });
    expect(screen.getByRole('link', { name: 'R-8' })).not.toHaveClass('link--target-square');
    expect(declarationsOf('components/Link.svelte', '.link--target.link--target-square')).toEqual({
      'justify-content': 'center',
      'min-inline-size': 'var(--target-min)',
    });
  });

  it('sets the title of an entry in the ink of the text only on request, in the ink of links under the pointer', () => {
    render(Link, {
      href: '/samm/scope/payments',
      titleInk: true,
      children: textSnippet('Payments'),
    });
    expect(screen.getByRole('link', { name: 'Payments' })).toHaveClass('link--title-ink');
    render(Link, { href: '/samm/scope/orders', children: textSnippet('Orders') });
    expect(screen.getByRole('link', { name: 'Orders' })).not.toHaveClass('link--title-ink');
    expect(declarationsOf('components/Link.svelte', '.link--title-ink')).toEqual({
      color: 'var(--color-text-primary)',
      'text-decoration-color': 'var(--color-border-strong)',
    });
    expect(declarationsOf('components/Link.svelte', '.link--title-ink:hover')).toEqual({
      color: 'var(--color-brand)',
      'text-decoration-color': 'currentcolor',
    });
  });
});

describe('Notice with acts that shrink', () => {
  it('lets its acts shrink to its room only on request', () => {
    const shrinking = render(Notice, {
      title: 'The stage Containment is open.',
      actionsShrink: true,
      actions: textSnippet('Complete'),
    });
    expect(shrinking.container.querySelector('.notice__actions')).toHaveClass(
      'notice__actions--shrink',
    );
    const plain = render(Notice, { title: 'Saved.', actions: textSnippet('Open') });
    expect(plain.container.querySelector('.notice__actions')).not.toHaveClass(
      'notice__actions--shrink',
    );
    expect(
      declarationsOf('components/Notice.svelte', '.notice__actions.notice__actions--shrink'),
    ).toEqual({ flex: '0 1 auto', 'min-inline-size': '0', 'max-inline-size': '100%' });
  });
});

describe('Stepper', () => {
  it('offers a reached step as an inline act that goes back, and the next step as text', async () => {
    const onselect = vi.fn();
    render(Stepper, {
      label: 'Steps',
      steps: [
        { id: 'scope', title: 'Scope' },
        { id: 'threats', title: 'Threats' },
        { id: 'review', title: 'Review' },
      ],
      current: 1,
      furthest: 1,
      count: 'Step 2 of 3',
      doneLabel: 'done',
      onselect,
    });
    const back = screen.getByRole('button', { name: 'Scope done' });
    expect(back).toHaveClass('btn--ghost', 'btn--inline');
    await fireEvent.click(back);
    expect(onselect).toHaveBeenCalledWith(0);
    expect(screen.queryByRole('button', { name: /Review/ })).toBeNull();
  });
});

/**
 * What a caller may change of a `Button` or a `Link` is a prop or a custom property: no file of the kit reaches into
 * their classes with `:global`. One reach is known and kept for a later change (the design concept lists it among the
 * open points): `GridTable` sets a button in a stacked cell to its own width through `td .btn`. When it goes, it goes
 * from this list too.
 */
describe('the styling API of the kit', () => {
  const lib = path.resolve(__dirname, '..');
  // `\b` would not end `btn` before `__reason`, as `_` is a word character: a class of the component is `btn` or `link`
  // followed by anything but a letter or a digit, so a modifier (`--ghost`) and an element (`__reason`) both count.
  const REACH_IN = /:global\([^)]*\.(?:btn|link)(?![A-Za-z0-9])/;
  const KNOWN = ['components/GridTable.svelte'];

  it('knows a reach-in when it sees one, and leaves the classes of other components alone', () => {
    expect(REACH_IN.test('.crumbs__step :global(.link:hover)')).toBe(true);
    expect(REACH_IN.test('.stepper :global(.btn--ghost)')).toBe(true);
    expect(REACH_IN.test('.row :global(.btn__reason)')).toBe(true);
    expect(REACH_IN.test('.row :global(.link__icon)')).toBe(true);
    expect(REACH_IN.test('.rail :global(.icon-btn)')).toBe(false);
  });

  it.each(KIT_DIRS)(
    'no component under %s reaches into the classes of a Button or a Link',
    (dir) => {
      const offenders = fs
        .readdirSync(path.join(lib, dir))
        .filter((name) => name.endsWith('.svelte'))
        .map((name) => `${dir}/${name}`)
        .filter((file) => REACH_IN.test(fs.readFileSync(path.join(lib, file), 'utf8')));
      expect(offenders).toEqual(KNOWN.filter((file) => file.startsWith(`${dir}/`)));
    },
  );
});

/**
 * Rules of the kit's source that no render shows: a modal dialog keeps the page behind it still (UA-026), a class is
 * set through the `class` attribute and never through a `class:` directive (UA-119), and an element reference that
 * `bind:this` fills is a plain `let`, not state (UA-120). Each scan is first shown a planted counter-example, so that a
 * scan that finds nothing is known to look.
 */
describe('the source rules of the kit', () => {
  const lib = path.resolve(__dirname, '..');
  const read = (file: string) => fs.readFileSync(path.join(lib, file), 'utf8');
  const kitFiles = KIT_DIRS.flatMap((dir) =>
    fs
      .readdirSync(path.join(lib, dir))
      .filter((name) => name.endsWith('.svelte'))
      .map((name) => `${dir}/${name}`),
  );
  /** @returns the source without its script and style blocks: the markup alone */
  const markupOf = (source: string) =>
    source.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');

  const holdsModalPage = (source: string) =>
    /\.dialog:modal\s*\{[^}]*overscroll-behavior:\s*contain/.test(source);

  /**
   * @param node a node of the tree the Svelte parser builds, or a list of them
   * @param seen the nodes already looked at, so that a reference back up the tree ends the walk
   * @returns whether a `class:` directive stands at or below the node
   */
  const holdsClassDirective = (node: unknown, seen = new WeakSet<object>()): boolean => {
    if (node === null || typeof node !== 'object' || seen.has(node)) return false;
    seen.add(node);
    if ((node as { type?: unknown }).type === 'ClassDirective') return true;
    return Object.values(node).some((child) => holdsClassDirective(child, seen));
  };
  // The parser reads the markup as Svelte does, so a `>` inside an attribute's value (an arrow function) does not end a
  // tag for it; the script and the style blocks are no part of the fragment it walks.
  const usesClassDirective = (source: string) =>
    holdsClassDirective(parse(source, { modern: true }).fragment);

  /**
   * The wrappers TypeScript sets around an expression without changing its value: `x as T`, `x satisfies T`, `x!` and
   * `<T>x`. The parser keeps them in the tree, as only `compile` strips the TypeScript of a script.
   */
  const TS_WRAPPERS = new Set([
    'TSAsExpression',
    'TSSatisfiesExpression',
    'TSNonNullExpression',
    'TSTypeAssertion',
  ]);

  /** @returns the expression inside every TypeScript wrapper around it */
  const unwrapped = (expression: unknown): unknown => {
    let node = expression as { type?: unknown; expression?: unknown } | null;
    while (node && typeof node.type === 'string' && TS_WRAPPERS.has(node.type)) {
      node = node.expression as typeof node;
    }
    return node;
  };

  /** @returns whether the expression, inside any TypeScript wrapper, is a call of `$state` or of `$state.raw` */
  const callsState = (expression: unknown): boolean => {
    const call = unwrapped(expression) as {
      type?: unknown;
      callee?: {
        type?: unknown;
        name?: unknown;
        object?: { name?: unknown };
        property?: { name?: unknown };
      };
    } | null;
    if (call?.type !== 'CallExpression' || !call.callee) return false;
    const { callee } = call;
    if (callee.type === 'Identifier') return callee.name === '$state';
    return (
      callee.type === 'MemberExpression' &&
      callee.object?.name === '$state' &&
      callee.property?.name === 'raw'
    );
  };

  /**
   * @param node a node of the tree the Svelte parser builds, or a list of them
   * @param names the names found so far
   * @param seen the nodes already looked at, so that a reference back up the tree ends the walk
   * @returns the names a `let` declares with `$state` or `$state.raw` as the initializer of their own declarator, also
   *   inside a TypeScript assertion: in `let a = $state(0), b;` that is `a` and not `b`
   */
  const stateLets = (node: unknown, names = new Set<string>(), seen = new WeakSet<object>()) => {
    if (node === null || typeof node !== 'object' || seen.has(node)) return names;
    seen.add(node);
    const declaration = node as {
      type?: unknown;
      kind?: unknown;
      declarations?: { id: { type?: unknown; name?: unknown }; init: unknown }[];
    };
    if (declaration.type === 'VariableDeclaration' && declaration.kind === 'let') {
      for (const { id, init } of declaration.declarations ?? []) {
        if (id.type === 'Identifier' && typeof id.name === 'string' && callsState(init)) {
          names.add(id.name);
        }
      }
    }
    for (const child of Object.values(node)) stateLets(child, names, seen);
    return names;
  };

  /**
   * @returns the names `bind:this` fills that the script declares as state. The parser reads the declarations, so a
   *   name that ends with `$` is a name like any other, and a sibling declared in the same `let` lends the bound name
   *   none of its initializer.
   */
  const stateRefs = (source: string) => {
    const tree = parse(source, { modern: true });
    const state = stateLets([tree.module, tree.instance]);
    return [...markupOf(source).matchAll(/bind:this=\{\s*([A-Za-z_$][\w$]*)\s*\}/g)]
      .map((match) => match[1])
      .filter((name) => state.has(name));
  };

  it('knows a modal dialog that lets the page behind it scroll', () => {
    expect(holdsModalPage('.dialog:modal {\n  overscroll-behavior: contain;\n}')).toBe(true);
    expect(holdsModalPage('.dialog:modal {\n  margin: 0;\n}')).toBe(false);
    expect(holdsModalPage('.dialog::backdrop {\n  overscroll-behavior: contain;\n}')).toBe(false);
  });

  it('keeps the page behind an open Dialog still (UA-026)', () => {
    expect(holdsModalPage(read('components/Dialog.svelte'))).toBe(true);
  });

  it('knows a class: directive in the markup, and not the class attribute or a style', () => {
    expect(usesClassDirective('<span class:active={on}>x</span>')).toBe(true);
    expect(usesClassDirective('<li\n  class="item"\n  class:item--open={open}\n></li>')).toBe(true);
    // A `>` inside an earlier attribute does not end the tag: the order of the attributes changes nothing.
    expect(usesClassDirective('<button onclick={() => go()} class:active={on}>x</button>')).toBe(
      true,
    );
    expect(usesClassDirective("<span class={['item', on && 'item--on']}>x</span>")).toBe(false);
    expect(usesClassDirective('<style>\n  a { content: "class:x"; }\n</style>')).toBe(false);
  });

  it('sets no class through a class: directive in the kit (UA-119)', () => {
    expect(kitFiles.length).toBeGreaterThan(0);
    expect(kitFiles.filter((file) => usesClassDirective(read(file)))).toEqual([]);
  });

  it('knows an element reference held as state, and leaves a plain let alone', () => {
    const planted = (declaration: string, name = 'element') =>
      `<script lang="ts">\n  ${declaration}\n</script>\n<div bind:this={${name}}></div>`;
    expect(stateRefs(planted('let element: HTMLElement | undefined = $state();'))).toEqual([
      'element',
    ]);
    expect(stateRefs(planted('let element = $state<HTMLElement | null>(null);'))).toEqual([
      'element',
    ]);
    expect(stateRefs(planted('let element: HTMLElement | undefined;'))).toEqual([]);
    // A name may end with `$`, where a word boundary does not stand before the `:` or the space that follows it.
    expect(
      stateRefs(planted('let element$: HTMLElement | undefined = $state();', 'element$')),
    ).toEqual(['element$']);
    expect(stateRefs(planted('let element$: HTMLElement | undefined;', 'element$'))).toEqual([]);
    // One `let` may declare several names: only the initializer of the bound name's own declarator counts.
    expect(
      stateRefs(
        planted(
          'let element$: HTMLElement | undefined = undefined, count = $state(0);',
          'element$',
        ),
      ),
    ).toEqual([]);
    expect(
      stateRefs(
        planted('let count = 0, element$: HTMLElement | undefined = $state();', 'element$'),
      ),
    ).toEqual(['element$']);
    // The parser keeps the TypeScript of the script: a call wrapped in an assertion is still a call of `$state`.
    expect(stateRefs(planted('let element = $state() as HTMLElement | undefined;'))).toEqual([
      'element',
    ]);
    expect(
      stateRefs(planted('let element = $state.raw(null) satisfies HTMLElement | null;')),
    ).toEqual(['element']);
    expect(stateRefs(planted('let element = $state<HTMLElement>()!;'))).toEqual(['element']);
    expect(stateRefs(planted('let element = <HTMLElement | undefined>$state();'))).toEqual([
      'element',
    ]);
    expect(
      stateRefs(planted('let element = ($state() as unknown) as HTMLElement | undefined;')),
    ).toEqual(['element']);
    expect(stateRefs(planted('let element = undefined as HTMLElement | undefined;'))).toEqual([]);
    expect(stateRefs(planted('let element = document.body!;'))).toEqual([]);
  });

  /**
   * The references the kit still holds as state although each is read only in a handler, a function or an effect that
   * runs after the element is bound. They are known and kept for a later change; when one goes, it goes from this list
   * too, and a new one fails the scan.
   */
  const KNOWN_STATE_REFS = [
    'components/Dialog.svelte: element',
    'forms/DataTable.svelte: grid',
    'forms/RowEditor.svelte: fieldsElement',
    'forms/SchemaForm.svelte: root',
    'forms/TableField.svelte: table',
    'forms/TableField.svelte: rowEditor',
    'shell/CommandPalette.svelte: input',
    'shell/CommandPalette.svelte: list',
    'templates/TriagePage.svelte: root',
  ];

  it('holds every other element reference bind:this fills in a plain let (UA-120)', () => {
    expect(
      kitFiles.flatMap((file) => stateRefs(read(file)).map((name) => `${file}: ${name}`)),
    ).toEqual(KNOWN_STATE_REFS);
  });
});

/**
 * The phone trigger is one rule in tokens.css that raises `--target-min`; a kit component that sizes a target asks
 * that token and asks no breakpoint of its own, and what stands inside a sheet asks the sheet's width.
 */
describe('the kit and the phone trigger', () => {
  const kit = path.resolve(__dirname);
  const source = (name: string) => fs.readFileSync(path.join(kit, name), 'utf8');

  it.each(['Toggle.svelte', 'SegmentedControl.svelte', 'Link.svelte'])(
    '%s sizes its target by --target-min and has no viewport query',
    (name) => {
      const text = source(name);
      expect(text).toContain('var(--target-min)');
      expect(text).not.toMatch(/@media\s*\(max-width/);
    },
  );

  it.each(['SheetHead.svelte', 'DeadlineClock.svelte', 'StageTabs.svelte'])(
    '%s asks the width of the sheet, not of the window',
    (name) => {
      const text = source(name);
      expect(text).toMatch(/@container sheet \(max-width: [\d.]+rem\)/);
      expect(text).not.toMatch(/@media\s*\(max-width/);
    },
  );

  it('keeps the old 599 px viewport switch out of every component', () => {
    const offenders = fs
      .readdirSync(kit)
      .filter(
        (name) => name.endsWith('.svelte') && /@media[^{]*max-width:\s*599px/.test(source(name)),
      );
    expect(offenders).toEqual([]);
  });

  it('draws the small text of the scale, the avatar and the chart with the size tokens, not in pixels', () => {
    for (const name of ['AnswerScale.svelte', 'Avatar.svelte', 'SeriesChart.svelte']) {
      expect(source(name), name).not.toMatch(/font-size:\s*\d+px/);
    }
  });
});

describe('EmptyState and Notice', () => {
  it('shows title, body and acts', () => {
    render(EmptyState, { title: 'Nothing', body: 'All done', actions: textSnippet('act') });
    expect(screen.getByRole('heading', { name: 'Nothing' })).toBeInTheDocument();
    expect(screen.getByText('All done')).toBeInTheDocument();
    expect(screen.getByText('act')).toBeInTheDocument();
  });

  it('is no live region itself: a region that comes into the page with its text is not read out', () => {
    const { container } = render(Notice, {
      tone: 'danger',
      title: 'Refused',
      body: 'Why',
      live: true,
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(container.querySelector('[aria-live]')).toBeNull();
  });

  it('says a live notice through the announcer, assertively for danger and politely otherwise', async () => {
    clearAnnouncements();
    render(Notice, { tone: 'danger', title: 'Refused', body: 'Why', live: true });
    await vi.waitFor(() => expect(announcements.assertive).toEqual(['Refused', 'Why']));
    expect(announcements.polite).toEqual([]);
    clearAnnouncements();
    render(Notice, { tone: 'attention', title: 'Degraded', live: true, actions: textSnippet('x') });
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Degraded']));
    expect(announcements.assertive).toEqual([]);
  });

  it('takes its sentences back when it goes before they are said, and leaves what another one announced', async () => {
    clearAnnouncements();
    const gone = render(Notice, { tone: 'danger', title: 'Refused', body: 'Why', live: true });
    render(Notice, { tone: 'danger', title: 'Kept', live: true });
    gone.unmount();
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
    expect(announcements.assertive).toEqual(['Kept']);
    clearAnnouncements();
  });

  it('leaves the sentence another notice shares with it: only its own part of the queue goes', async () => {
    clearAnnouncements();
    const gone = render(Notice, { tone: 'danger', title: 'Refused', live: true });
    render(Notice, { tone: 'danger', title: 'Refused', live: true });
    gone.unmount();
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
    expect(announcements.assertive).toEqual(['Refused']);
    clearAnnouncements();
  });

  it('leaves a sentence that is written when it goes: it is being read', async () => {
    clearAnnouncements();
    const said = render(Notice, { tone: 'danger', title: 'Refused', live: true });
    await vi.waitFor(() => expect(announcements.assertive).toEqual(['Refused']));
    said.unmount();
    expect(announcements.assertive).toEqual(['Refused']);
    clearAnnouncements();
  });

  it('says a live notice again when its text changes, and says nothing of a notice that is not live', async () => {
    clearAnnouncements();
    const { rerender } = render(Notice, { tone: 'danger', title: 'Refused', live: true });
    await vi.waitFor(() => expect(announcements.assertive).toEqual(['Refused']));
    await rerender({ title: 'Refused again' });
    await vi.waitFor(() => expect(announcements.assertive).toEqual(['Refused again']));
    clearAnnouncements();
    render(Notice, { tone: 'danger', title: 'Quiet' });
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
    expect(announcements.assertive).toEqual([]);
  });
});

describe('Notice title', () => {
  it('reads as text where it is the whole notice, and as a heading where a sentence follows', () => {
    const { container } = render(Notice, { title: 'Alone' });
    expect(container.querySelector('.notice__title')).toHaveClass('notice__title--lone');
    const other = render(Notice, { title: 'Head', body: 'Sentence' });
    expect(other.container.querySelector('.notice__title')).not.toHaveClass('notice__title--lone');
  });
});

describe('fields', () => {
  it('binds a text field to its label and shows the field error', () => {
    render(TextField, { label: 'Name', value: 'Alex', error: 'Fill in', testId: 'name' });
    const input = screen.getByLabelText('Name');
    expect(input).toHaveValue('Alex');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Fill in')).toBeInTheDocument();
  });

  it('offers the options of a select with the empty choice first', () => {
    render(Select, {
      label: 'Team',
      placeholder: 'Choose',
      options: [{ value: 'a', label: 'Alpha' }],
      error: 'Pick one',
    });
    const select = screen.getByLabelText('Team') as HTMLSelectElement;
    expect([...select.options].map((option) => option.text)).toEqual(['Choose', 'Alpha']);
    expect(screen.getByText('Pick one')).toBeInTheDocument();
  });

  it('reports the chosen value of a choice group', async () => {
    const onchange = vi.fn();
    render(ChoiceGroup, {
      legend: 'Theme',
      value: 'light',
      onchange,
      testId: 'theme',
      choices: [
        { value: 'light', label: 'Light' },
        { value: 'dark', label: 'Dark' },
      ],
    });
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    await fireEvent.change(screen.getByTestId('theme-dark'));
    expect(onchange).toHaveBeenCalledWith('dark');
  });
});

describe('Dialog', () => {
  /**
   * @param props what the test sets beside the title, the close label and the content
   * @returns the rendered dialog, its element and the spy of `onclose`
   */
  function renderDialog(props: Record<string, unknown> = {}) {
    const onclose = vi.fn();
    const rendered = render(Dialog, {
      open: false,
      title: 'More',
      closeLabel: 'Close',
      onclose,
      children: textSnippet('content'),
      ...props,
    });
    const dialog = rendered.container.querySelector('dialog') as HTMLDialogElement;
    return { ...rendered, dialog, onclose };
  }

  /** Lets queued close events and effects run, so a second call of `onclose` would have happened. */
  function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 20));
  }

  it('opens, closes with its button and reports the close exactly once', async () => {
    const { dialog, onclose, rerender } = renderDialog();
    expect(dialog.hasAttribute('open')).toBe(false);
    await rerender({ open: true });
    expect(dialog.hasAttribute('open')).toBe(true);
    await fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await settle();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(onclose).toHaveBeenCalledTimes(1);
  });

  it('reports a close by the browser (Escape) exactly once', async () => {
    const { dialog, onclose, rerender } = renderDialog();
    await rerender({ open: true });
    // Escape closes the native dialog, which fires its close event: the one path to onclose.
    dialog.close();
    await settle();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(onclose).toHaveBeenCalledTimes(1);
  });

  it('reports a close through the open prop exactly once', async () => {
    const { dialog, onclose, rerender } = renderDialog();
    await rerender({ open: true });
    await rerender({ open: false });
    await settle();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(onclose).toHaveBeenCalledTimes(1);
  });

  it('is named by its visible heading through aria-labelledby, not by an aria-label', async () => {
    const { dialog, rerender } = renderDialog();
    await rerender({ open: true });
    const heading = screen.getByRole('heading', { name: 'More' });
    expect(heading.id).not.toBe('');
    expect(dialog).toHaveAttribute('aria-labelledby', heading.id);
    expect(dialog).not.toHaveAttribute('aria-label');
    expect(screen.getByRole('dialog', { name: 'More' })).toBe(dialog);
  });

  it('gives the focus to the element it is told when it opens, not to the close button', async () => {
    const field = document.createElement('input');
    document.body.append(field);
    const { rerender } = renderDialog({ initialFocus: field });
    await rerender({ open: true });
    await vi.waitFor(() => expect(field).toHaveFocus());
    expect(screen.getByRole('button', { name: 'Close' })).not.toHaveFocus();
    field.remove();
  });

  describe('whose first focus is its close act', () => {
    /**
     * @param props what the test sets on the dialog
     * @param byKeyboard whether the close act's focus is keyboard focus; false stands for the focus the dialog's own
     *   opening gives after a click
     * @returns the dialog, its close act, the close act's tooltip and the spy of `onclose`
     */
    async function openOnClose(props: Record<string, unknown>, byKeyboard: boolean) {
      const rendered = renderDialog(props);
      await rendered.rerender({ open: true });
      const close = screen.getByRole('button', { name: 'Close' });
      focusAs(close, byKeyboard);
      await fireEvent.focusIn(close);
      const tip = rendered.dialog.querySelector('.dialog__header [role="tooltip"]') as HTMLElement;
      return { ...rendered, close, tip };
    }

    it("shows no tooltip, so one Escape is the dialog's own and goes on as its close request", async () => {
      const { close, tip, dialog } = await openOnClose({}, false);
      expect(tip).toHaveAttribute('hidden');
      const reachedDefault = await fireEvent.keyDown(close, { key: 'Escape', cancelable: true });
      // Not cancelled: the browser takes the key as the close request and the unchanged dialog closes at once.
      expect(reachedDefault).toBe(true);
      expect(tip).toHaveAttribute('hidden');
      expect(dialog.hasAttribute('open')).toBe(true);
    });

    it('asks about the changes on the first Escape of a changed dialog', async () => {
      const { close, tip } = await openOnClose({ changed: true }, false);
      expect(tip).toHaveAttribute('hidden');
      await fireEvent.keyDown(close, { key: 'Escape', cancelable: true });
      expect(await screen.findByTestId('dialog-discard-keep')).toBeInTheDocument();
    });

    it('shows the tooltip on keyboard focus, and one Escape dismisses it and goes on as the close request', async () => {
      const { close, tip } = await openOnClose({}, true);
      expect(tip).not.toHaveAttribute('hidden');
      const reachedDefault = await fireEvent.keyDown(close, { key: 'Escape', cancelable: true });
      // Not cancelled: inside a dialog the key is the dialog's, which the browser closes; the tooltip leaves with it.
      expect(reachedDefault).toBe(true);
      expect(tip).toHaveAttribute('hidden');
    });

    it('asks about the changes on the first Escape of a changed dialog, its tooltip shown or not', async () => {
      const { close, tip } = await openOnClose({ changed: true }, true);
      expect(tip).not.toHaveAttribute('hidden');
      await fireEvent.keyDown(close, { key: 'Escape', cancelable: true });
      expect(tip).toHaveAttribute('hidden');
      expect(await screen.findByTestId('dialog-discard-keep')).toBeInTheDocument();
    });
  });

  it('asks a getter for the element only once the dialog is open', async () => {
    const field = document.createElement('input');
    const initialFocus = vi.fn(() => field);
    const { rerender } = renderDialog({ initialFocus });
    expect(initialFocus).not.toHaveBeenCalled();
    document.body.append(field);
    await rerender({ open: true });
    await vi.waitFor(() => expect(field).toHaveFocus());
    expect(initialFocus).toHaveBeenCalled();
    field.remove();
  });

  it('says what is announced while it is open in regions of its own, and the root says it again once it closed', async () => {
    clearAnnouncements();
    const root = render(LiveRegions);
    const { dialog, rerender } = renderDialog();
    const own = within(dialog).getByTestId('dialog-announcer-polite');
    expect(own).toHaveAttribute('aria-live', 'polite');
    expect(within(dialog).getByTestId('dialog-announcer-assertive')).toHaveAttribute(
      'aria-live',
      'assertive',
    );
    await rerender({ open: true });
    announce('9 people match.');
    await vi.waitFor(() => expect(own).toHaveTextContent('9 people match.'));
    expect(root.getByTestId('announcer-polite')).toHaveTextContent('');
    // The regions inside do not change the name of the dialog.
    expect(dialogName(dialog)).toBe('More');
    await rerender({ open: false });
    await settle();
    expect(own).toHaveTextContent('');
    announce('Saved for you at 09:51');
    await vi.waitFor(() =>
      expect(root.getByTestId('announcer-polite')).toHaveTextContent('Saved for you at 09:51'),
    );
    expect(own).toHaveTextContent('');
    clearAnnouncements();
  });

  it('leaves its scope when it goes away while it is open', async () => {
    clearAnnouncements();
    const { rerender, unmount } = renderDialog();
    await rerender({ open: true });
    unmount();
    announce('Saved for you at 09:51');
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Saved for you at 09:51']));
    clearAnnouncements();
  });

  describe('the save key and the discard question', () => {
    /** The save key as a Mac sends it. */
    const SAVE_KEY = { key: 's', metaKey: true };
    /** The name of the discard question, in the English catalogue the tests load. */
    const QUESTION = 'Discard your changes?';
    /** The texts of the harness. */
    const TEXT = {
      title: 'Edit the row',
      field: 'Name',
      save: 'Apply changes',
      cancel: 'Cancel',
      stackedTitle: 'Pick a person',
      stackedField: 'Person',
      stackedSave: 'Add',
      close: 'Close',
    };

    /**
     * @param props what the test sets on the harness
     * @returns the open harness: a dialog with a save act, its element and the spies of its acts
     */
    async function openEditor(props: Record<string, unknown> = {}) {
      const onsave = vi.fn();
      const onstackedsave = vi.fn();
      const onclose = vi.fn();
      const rendered = render(DialogWithSaveAct, {
        text: TEXT,
        onsave,
        onstackedsave,
        onclose,
        ...props,
      });
      await rendered.rerender({ open: true });
      const dialog = rendered.container.querySelector('dialog') as HTMLDialogElement;
      const field = within(dialog).getByTestId('harness-field');
      const save = within(dialog).getByTestId('harness-save');
      return { ...rendered, dialog, field, save, onsave, onstackedsave, onclose };
    }

    /** @returns the discard question, once it is open */
    function openQuestion(): Promise<HTMLElement> {
      return vi.waitFor(() => {
        const questions = openDialogsNamed(QUESTION);
        expect(questions).toHaveLength(1);
        return questions[0];
      });
    }

    it.each([
      ['Meta+S', { key: 's', metaKey: true }],
      ['Control+S', { key: 's', ctrlKey: true }],
    ])('runs an enabled save act exactly once on %s', async (_, keys) => {
      const { field, onsave } = await openEditor();
      await fireEvent.keyDown(field, keys);
      expect(onsave).toHaveBeenCalledTimes(1);
    });

    it('names the keys on the save act', async () => {
      const { save } = await openEditor();
      await vi.waitFor(() => expect(save).toHaveAttribute('aria-keyshortcuts', 'Meta+S Control+S'));
    });

    it.each([
      ['says why it cannot be taken', { disabledReason: 'Enter a name first.' }],
      ['is busy', { busy: true }],
    ])('does not run a save act that %s and gives it the focus instead', async (_, props) => {
      const { field, save, onsave } = await openEditor(props);
      const clicks = vi.fn();
      save.addEventListener('click', clicks);
      field.focus();
      await fireEvent.keyDown(field, SAVE_KEY);
      await vi.waitFor(() => expect(save).toHaveFocus());
      expect(clicks).not.toHaveBeenCalled();
      expect(onsave).not.toHaveBeenCalled();
    });

    it.each([
      ['Alt+Meta+S', { key: 's', metaKey: true, altKey: true }],
      ['Shift+Meta+S', { key: 'S', metaKey: true, shiftKey: true }],
    ])('leaves %s alone, while the save key itself saves', async (_, keys) => {
      const { field, onsave } = await openEditor();
      expect(await fireEvent.keyDown(field, keys)).toBe(true);
      expect(onsave).not.toHaveBeenCalled();
      await fireEvent.keyDown(field, SAVE_KEY);
      expect(onsave).toHaveBeenCalledTimes(1);
    });

    it('keeps the browser from saving the page', async () => {
      const { field } = await openEditor();
      expect(await fireEvent.keyDown(field, SAVE_KEY)).toBe(false);
    });

    it('keeps the browser from saving the page in a dialog without a save act', async () => {
      const { dialog, rerender } = renderDialog();
      await rerender({ open: true });
      const target = within(dialog).getByText('content');
      expect(await fireEvent.keyDown(target, { key: 's', ctrlKey: true })).toBe(false);
    });

    /** @returns whether the help would list the save key of a dialog now */
    function saveKeyListed(): boolean {
      return activeBindings().some((entry) => entry.id === 'dialog-save');
    }

    it('is not listed in the help for a dialog without a save act, open or closed', async () => {
      const { rerender } = renderDialog();
      expect(saveKeyListed()).toBe(false);
      await rerender({ open: true });
      expect(saveKeyListed()).toBe(false);
    });

    it('is listed in the help while the dialog is open with a save act, and no more once it closed', async () => {
      const { rerender } = await openEditor();
      expect(saveKeyListed()).toBe(true);
      await rerender({ open: false });
      await settle();
      expect(saveKeyListed()).toBe(false);
    });

    it('is listed in the help for a save act that cannot be taken now, as the key then gives it the focus', async () => {
      await openEditor({ disabledReason: 'Enter a name first.' });
      expect(saveKeyListed()).toBe(true);
    });

    it('runs only the save act of the topmost of two stacked dialogs', async () => {
      const { onsave, onstackedsave } = await openEditor({ stacked: true });
      await fireEvent.keyDown(screen.getByTestId('harness-stacked-field'), SAVE_KEY);
      expect(onstackedsave).toHaveBeenCalledTimes(1);
      expect(onsave).not.toHaveBeenCalled();
    });

    it('leaves Return to the field, while the save key saves', async () => {
      const { dialog, field, onsave } = await openEditor({ changed: true });
      expect(await fireEvent.keyDown(field, { key: 'Enter' })).toBe(true);
      expect(onsave).not.toHaveBeenCalled();
      expect(dialog).toHaveAttribute('open');
      await fireEvent.keyDown(field, SAVE_KEY);
      expect(onsave).toHaveBeenCalledTimes(1);
    });

    it('leaves Return to a text area of the dialog', async () => {
      const { dialog, onsave } = await openEditor({ changed: true });
      const area = document.createElement('textarea');
      screen.getByTestId('harness-field').after(area);
      expect(await fireEvent.keyDown(area, { key: 'Enter' })).toBe(true);
      await settle();
      expect(onsave).not.toHaveBeenCalled();
      expect(dialog).toHaveAttribute('open');
      expect(openDialogsNamed(QUESTION)).toHaveLength(0);
      area.remove();
    });

    it('leaves the save key to an input method that composes a character', async () => {
      const { field, onsave } = await openEditor();
      expect(await fireEvent.keyDown(field, { ...SAVE_KEY, isComposing: true })).toBe(true);
      expect(onsave).not.toHaveBeenCalled();
      await fireEvent.keyDown(field, SAVE_KEY);
      expect(onsave).toHaveBeenCalledTimes(1);
    });

    it('runs no act of the dialog below on the save key inside the discard question', async () => {
      // The question holds a danger act and so passes no save act: the key only keeps the browser from saving the page.
      const { dialog, onsave } = await openEditor({ changed: true });
      await fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
      const question = await openQuestion();
      const keep = within(question).getByRole('button', { name: 'Keep editing' });
      expect(await fireEvent.keyDown(keep, SAVE_KEY)).toBe(false);
      await settle();
      expect(onsave).not.toHaveBeenCalled();
      expect(question).toHaveAttribute('open');
      expect(dialog).toHaveAttribute('open');
    });

    /** The ways a person asks to close a dialog, other than the save act. */
    const closeRequests: [
      string,
      (editor: Awaited<ReturnType<typeof openEditor>>) => Promise<unknown>,
    ][] = [
      ['Escape', ({ field }) => fireEvent.keyDown(field, { key: 'Escape' })],
      [
        'the close button',
        ({ dialog }) => fireEvent.click(within(dialog).getByRole('button', { name: 'Close' })),
      ],
      [
        'requestClose',
        async ({ component }) => {
          component.requestClose();
        },
      ],
      // The content is handed the close request as the argument of its snippet: its Cancel needs no reference.
      [
        'the Cancel of the content',
        ({ dialog }) => fireEvent.click(within(dialog).getByTestId('harness-cancel')),
      ],
    ];

    it.each(closeRequests)(
      'asks before %s closes a changed dialog, with the focus on keeping on editing',
      async (_, request) => {
        const editor = await openEditor({ changed: true });
        await request(editor);
        const question = await openQuestion();
        await vi.waitFor(() =>
          expect(within(question).getByRole('button', { name: 'Keep editing' })).toHaveFocus(),
        );
        expect(editor.dialog).toHaveAttribute('open');
        expect(editor.onclose).not.toHaveBeenCalled();
      },
    );

    it('keeps Escape from closing a changed dialog before it asks', async () => {
      const { field } = await openEditor({ changed: true });
      expect(await fireEvent.keyDown(field, { key: 'Escape' })).toBe(false);
      await openQuestion();
    });

    it('keeps a changed dialog open on a second Escape in a row, the question still showing', async () => {
      // A second close request without a user activation in between may close the dialog without a cancelable
      // `cancel` event (MDN, HTMLDialogElement: cancel event), so each Escape keydown itself is cancelled.
      const { dialog, field, onclose } = await openEditor({ changed: true });
      expect(await fireEvent.keyDown(field, { key: 'Escape' })).toBe(false);
      await openQuestion();
      expect(await fireEvent.keyDown(field, { key: 'Escape' })).toBe(false);
      await settle();
      expect(await openQuestion()).toHaveAttribute('open');
      expect(dialog).toHaveAttribute('open');
      expect(onclose).not.toHaveBeenCalled();
    });

    it('leaves an Escape from a select to the browser, and asks when it reaches the dialog as a close request', async () => {
      const { dialog, onclose } = await openEditor({ changed: true });
      const select = document.createElement('select');
      screen.getByTestId('harness-field').after(select);
      expect(await fireEvent.keyDown(select, { key: 'Escape' })).toBe(true);
      await settle();
      expect(openDialogsNamed(QUESTION)).toHaveLength(0);
      expect(dialog.dispatchEvent(new Event('cancel', { cancelable: true }))).toBe(false);
      await openQuestion();
      expect(dialog).toHaveAttribute('open');
      expect(onclose).not.toHaveBeenCalled();
      select.remove();
    });

    it('asks instead of closing when a close request reaches a changed dialog', async () => {
      const { dialog, onclose } = await openEditor({ changed: true });
      expect(dialog.dispatchEvent(new Event('cancel', { cancelable: true }))).toBe(false);
      await openQuestion();
      expect(dialog).toHaveAttribute('open');
      expect(onclose).not.toHaveBeenCalled();
    });

    it('stays open when the person keeps on editing', async () => {
      const { dialog, onclose } = await openEditor({ changed: true });
      await fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
      const question = await openQuestion();
      await fireEvent.click(within(question).getByRole('button', { name: 'Keep editing' }));
      await settle();
      expect(question).not.toHaveAttribute('open');
      expect(dialog).toHaveAttribute('open');
      expect(onclose).not.toHaveBeenCalled();
    });

    it('closes once the person discards the changes, and reports the close exactly once', async () => {
      const { dialog, onclose } = await openEditor({ changed: true });
      await fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
      const question = await openQuestion();
      await fireEvent.click(within(question).getByRole('button', { name: 'Discard changes' }));
      await settle();
      expect(question).not.toHaveAttribute('open');
      expect(dialog).not.toHaveAttribute('open');
      expect(onclose).toHaveBeenCalledTimes(1);
    });

    it('tells the host at once when the person discards, before the question and the dialog close', async () => {
      // The close events of both dialogs are queued tasks, so the host is told before any of them ran.
      const seen: { dialogOpen: boolean; questionOpen: boolean; closed: number }[] = [];
      const host: { editor?: Awaited<ReturnType<typeof openEditor>> } = {};
      const ondiscard = vi.fn(() => {
        seen.push({
          dialogOpen: host.editor?.dialog.hasAttribute('open') ?? false,
          questionOpen: openDialogsNamed(QUESTION).length === 1,
          closed: host.editor?.onclose.mock.calls.length ?? -1,
        });
      });
      const editor = await openEditor({ changed: true, ondiscard });
      host.editor = editor;
      await fireEvent.click(within(editor.dialog).getByRole('button', { name: 'Close' }));
      const question = await openQuestion();
      expect(ondiscard).not.toHaveBeenCalled();
      await fireEvent.click(within(question).getByRole('button', { name: 'Discard changes' }));
      expect(ondiscard).toHaveBeenCalledTimes(1);
      expect(seen).toEqual([{ dialogOpen: true, questionOpen: true, closed: 0 }]);
      await settle();
      expect(editor.dialog).not.toHaveAttribute('open');
      expect(editor.onclose).toHaveBeenCalledTimes(1);
      expect(ondiscard).toHaveBeenCalledTimes(1);
    });

    it('does not tell the host about a discard when the person keeps on editing or the dialog closes unasked', async () => {
      const ondiscard = vi.fn();
      const keeping = await openEditor({ changed: true, ondiscard });
      await fireEvent.click(within(keeping.dialog).getByRole('button', { name: 'Close' }));
      const question = await openQuestion();
      await fireEvent.click(within(question).getByRole('button', { name: 'Keep editing' }));
      await settle();
      expect(keeping.dialog).toHaveAttribute('open');
      expect(ondiscard).not.toHaveBeenCalled();
      keeping.unmount();

      const unchanged = await openEditor({ ondiscard });
      await fireEvent.click(within(unchanged.dialog).getByRole('button', { name: 'Close' }));
      await settle();
      expect(unchanged.dialog).not.toHaveAttribute('open');
      expect(ondiscard).not.toHaveBeenCalled();
    });

    it.each(closeRequests.slice(1))(
      'closes an unchanged dialog at once on %s',
      async (_, request) => {
        const editor = await openEditor();
        await request(editor);
        await settle();
        expect(editor.dialog).not.toHaveAttribute('open');
        expect(editor.onclose).toHaveBeenCalledTimes(1);
        expect(openDialogsNamed(QUESTION)).toHaveLength(0);
      },
    );

    it('leaves Escape to the browser in an unchanged dialog', async () => {
      const { field } = await openEditor();
      expect(await fireEvent.keyDown(field, { key: 'Escape' })).toBe(true);
      await settle();
      expect(openDialogsNamed(QUESTION)).toHaveLength(0);
    });

    it('saves a changed dialog on the save key without asking', async () => {
      const { dialog, field, onsave, onclose } = await openEditor({ changed: true });
      await fireEvent.keyDown(field, SAVE_KEY);
      await settle();
      expect(onsave).toHaveBeenCalledTimes(1);
      expect(openDialogsNamed(QUESTION)).toHaveLength(0);
      expect(dialog).toHaveAttribute('open');
      expect(onclose).not.toHaveBeenCalled();
    });
  });
});

describe('ChoiceGroup in another language (UA-073)', () => {
  it('gives a choice its own lang and leaves the others in the language of the page', () => {
    render(ChoiceGroup, {
      legend: 'Language',
      value: 'en',
      onchange: () => {},
      choices: [
        { value: 'en', label: 'English', lang: 'en' },
        { value: 'de', label: 'Deutsch', lang: 'de' },
        { value: 'x', label: 'Other' },
      ],
    });
    expect(screen.getByText('Deutsch')).toHaveAttribute('lang', 'de');
    expect(screen.getByText('English')).toHaveAttribute('lang', 'en');
    expect(screen.getByText('Other')).not.toHaveAttribute('lang');
  });
});

describe('Disclosure as a section heading (design question 18)', () => {
  it('is a heading of the given level that wraps a button with aria-expanded and aria-controls', async () => {
    render(Disclosure, {
      heading: 3,
      summary: textSnippet('Typed fields'),
      children: textSnippet('The form'),
      testId: 'fields',
    });
    const heading = screen.getByRole('heading', { level: 3, name: 'Typed fields' });
    const button = screen.getByRole('button', { name: 'Typed fields' });
    expect(heading).toContainElement(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    const body = document.getElementById(button.getAttribute('aria-controls') ?? '');
    // Folded, the content stays in the document, hidden.
    expect(body).toHaveTextContent('The form');
    expect(body).not.toBeVisible();
    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(body).toBeVisible();
    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(body).toHaveAttribute('hidden');
  });

  it('is opened by a search of the page or a link into it: hidden until found (beforematch)', async () => {
    render(Disclosure, {
      heading: 3,
      summary: textSnippet('Typed fields'),
      children: textSnippet('The form'),
    });
    const button = screen.getByRole('button', { name: 'Typed fields' });
    const body = document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement;
    // A browser that does not know the value reads the attribute as plain `hidden`: folded until the button opens it.
    expect(body).toHaveAttribute('hidden', 'until-found');
    // The browser fires `beforematch` on the folded section before it reveals a match inside it.
    await fireEvent(body, new Event('beforematch', { bubbles: true }));
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(body).not.toHaveAttribute('hidden');
    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(body).toHaveAttribute('hidden', 'until-found');
  });

  it('names its heading by the given id, and has no id of its own without one', () => {
    render(Disclosure, {
      heading: 3,
      headingId: 'fold-title',
      summary: textSnippet('Named part'),
      children: textSnippet('Inside'),
    });
    expect(screen.getByRole('heading', { level: 3, name: 'Named part' })).toHaveAttribute(
      'id',
      'fold-title',
    );
    cleanup();
    render(Disclosure, {
      heading: 3,
      summary: textSnippet('Plain part'),
      children: textSnippet('Inside'),
    });
    expect(screen.getByRole('heading', { name: 'Plain part' })).not.toHaveAttribute('id');
  });

  it('follows the state its holder gives it, and the toggle changes it', async () => {
    render(Disclosure, {
      heading: 2,
      expanded: true,
      summary: textSnippet('Held open'),
      children: textSnippet('Shown'),
    });
    const button = screen.getByRole('button', { name: 'Held open' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    // The `beforematch` event of its body opens it again, through the same state.
    const body = document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement;
    await fireEvent(body, new Event('beforematch', { bubbles: true }));
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('tells a holder that binds its state what the person chose, by the toggle and by `beforematch`', async () => {
    const told: boolean[] = [];
    // The props of a binding, as the compiler writes them for `bind:expanded`: a getter and a setter.
    render(Disclosure, {
      heading: 2,
      get expanded() {
        return told.at(-1) ?? false;
      },
      set expanded(next: boolean) {
        told.push(next);
      },
      summary: textSnippet('Bound'),
      children: textSnippet('Shown'),
    });
    const button = screen.getByRole('button', { name: 'Bound' });
    await fireEvent.click(button);
    expect(told).toEqual([true]);
    const body = document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement;
    await fireEvent(body, new Event('beforematch', { bubbles: true }));
    expect(told).toEqual([true, true]);
  });

  it('starts open on request and stays the native details without a heading', () => {
    render(Disclosure, {
      heading: 2,
      open: true,
      summary: textSnippet('Open part'),
      children: textSnippet('Shown'),
    });
    expect(screen.getByRole('button', { name: 'Open part' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    const { container } = render(Disclosure, {
      summary: textSnippet('Plain'),
      children: textSnippet('Inside'),
    });
    expect(container.querySelector('details > summary')).toHaveTextContent('Plain');
    expect(screen.queryByRole('heading', { name: 'Plain' })).toBeNull();
  });
});

/**
 * The two tag catalogs of the documents as `loadTagCatalogs` hands them over, in declared order: the companies (one
 * entry with a description) and the topics, whose declared order is not the order of their ids and of which one is
 * retired.
 */
const TAG_CATALOGS: TagCatalog[] = [
  {
    catalog: {
      id: 'company',
      descriptor: { name: { en: 'Companies', de: 'Unternehmen' } },
      readOnly: false,
      source: 'application',
      tailoredIn: null,
      tag: { appliesTo: ['persons', 'documents'], cardinality: 'one' },
    },
    entries: [
      {
        id: 'gip',
        name: 'GIP',
        description: { en: 'The own company', de: 'Das eigene Unternehmen' },
      },
      { id: 'google', name: 'Google' },
    ],
  },
  {
    catalog: {
      id: 'topic',
      descriptor: { name: { en: 'Topics', de: 'Themen' } },
      readOnly: false,
      source: 'application',
      tailoredIn: null,
      tag: { appliesTo: ['documents'], cardinality: 'many' },
    },
    entries: [
      { id: 'retention', name: { en: 'Retention', de: 'Aufbewahrung' } },
      { id: 'key-management', name: { en: 'Key management', de: 'Schlüsselverwaltung' } },
      {
        id: 'paper-archive',
        name: { en: 'Paper archive', de: 'Papierarchiv' },
        description: { en: 'Records on paper', de: 'Akten auf Papier' },
        retired: true,
      },
    ],
  },
];

describe('TagChips (AUN-WEB-12)', () => {
  /** @returns the names of the chips, in the order they stand */
  const names = (): string[] =>
    [...screen.getByRole('list', { name: 'Tags' }).querySelectorAll(':scope > li')].map(
      (item) => item.querySelector('.label__text')?.textContent?.trim() ?? '',
    );

  it('draws each tag by the descriptor of its entry, in the order of the declared catalogs and their entries', () => {
    render(TagChips, {
      catalogs: TAG_CATALOGS,
      tags: ['catalogs/topic/key-management', 'catalogs/company/gip', 'catalogs/topic/retention'],
      label: 'Tags',
      testId: 'row',
    });
    expect(names()).toEqual(['GIP', 'Retention', 'Key management']);
    // The description of the entry is the tooltip of its chip.
    expect(screen.getByTestId('row-tag-catalogs/company/gip-about')).toHaveTextContent(
      'The own company',
    );
    // Never the monospace chip of an identifier.
    expect(screen.getByRole('list', { name: 'Tags' }).querySelector('code')).toBeNull();
  });

  it('keeps the name of a retired tag and says that it is retired', () => {
    render(TagChips, {
      catalogs: TAG_CATALOGS,
      tags: ['catalogs/topic/paper-archive', 'catalogs/topic/retention'],
      label: 'Tags',
      testId: 'row',
    });
    expect(names()).toEqual(['Retention', 'Paper archive']);
    expect(screen.getByTestId('row-tag-catalogs/topic/paper-archive')).toHaveTextContent('Retired');
    expect(screen.getByTestId('row-tag-catalogs/topic/retention')).not.toHaveTextContent('Retired');
  });

  it('shows a reference the catalogs do not list as the reference, after the others, or by its id where asked', () => {
    const view = render(TagChips, {
      catalogs: TAG_CATALOGS,
      tags: ['catalogs/company/vanished', 'catalogs/topic/retention', 'other:thing'],
      label: 'Tags',
    });
    expect(names()).toEqual(['Retention', 'catalogs/company/vanished', 'other:thing']);
    view.unmount();
    render(TagChips, {
      catalogs: TAG_CATALOGS,
      tags: ['catalogs/company/vanished', 'catalogs/company/gip'],
      label: 'Tags',
      unresolved: 'id',
    });
    expect(names()).toEqual(['GIP', 'vanished']);
  });

  it('draws a tag a row lists twice once: a chip is keyed by its tag', () => {
    render(TagChips, {
      catalogs: TAG_CATALOGS,
      tags: [
        'catalogs/topic/retention',
        'catalogs/company/gip',
        'catalogs/topic/retention',
        'other:thing',
        'other:thing',
      ],
      label: 'Tags',
    });
    expect(names()).toEqual(['GIP', 'Retention', 'other:thing']);
  });

  it('shows the words for no tag where given, and nothing without them', () => {
    const view = render(TagChips, {
      catalogs: TAG_CATALOGS,
      tags: [],
      label: 'Tags',
      none: 'None',
    });
    expect(screen.queryByRole('list', { name: 'Tags' })).toBeNull();
    expect(screen.getByText('None')).toBeInTheDocument();
    view.unmount();
    const { container } = render(TagChips, { catalogs: TAG_CATALOGS, tags: [], label: 'Tags' });
    // Svelte leaves only its anchor comment: no element and no text.
    expect(container.children).toHaveLength(0);
    expect(container.textContent).toBe('');
  });
});

describe('TagFilter (AUN-WEB-12)', () => {
  /**
   * @param filter the filter to start with
   * @param errors the refusals by field
   * @returns the change handler the filter calls
   */
  function renderFilter(
    filter: TagFilterState = { all: [], any: [], none: [] },
    errors: Partial<Record<'all' | 'any' | 'none', string>> = {},
  ) {
    const onchange = vi.fn();
    render(TagFilter, { catalogs: TAG_CATALOGS, filter, errors, onchange, testId: 'tags' });
    return onchange;
  }

  it('offers three fields in a group, all of, any of and none of', () => {
    renderFilter();
    const group = screen.getByRole('group', { name: 'Filter by tags' });
    expect(group).toBe(screen.getByTestId('tags'));
    expect(screen.getByTestId('tags-all')).toHaveAccessibleName('Tagged with all of');
    expect(screen.getByTestId('tags-any')).toHaveAccessibleName('Tagged with any of');
    expect(screen.getByTestId('tags-none')).toHaveAccessibleName('Tagged with none of');
  });

  it('offers the tags of every catalog grouped by catalog, the retired one as well and marked', async () => {
    renderFilter();
    await fireEvent.input(screen.getByTestId('tags-any'), { target: { value: '' } });
    await fireEvent.focus(screen.getByTestId('tags-any'));
    const listbox = await screen.findByRole('listbox', { name: 'Tagged with any of' });
    expect(within(listbox).getByRole('group', { name: 'Companies' })).toHaveTextContent('GIP');
    const topics = within(listbox).getByRole('group', { name: 'Topics' });
    expect(
      within(topics)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      expect.stringContaining('Retention'),
      expect.stringContaining('Key management'),
      expect.stringContaining('Paper archive'),
    ]);
    // A filter accepts a retired tag, as a document may still carry it: it is offered and says so.
    expect(within(topics).getByRole('option', { name: /Paper archive/ })).toHaveTextContent(
      'Retired',
    );
  });

  it('narrows the offer to the tags whose name holds the text typed, upper and lower case alike', async () => {
    renderFilter();
    await fireEvent.input(screen.getByTestId('tags-all'), { target: { value: 'KEY' } });
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      expect.stringContaining('Key management'),
    ]);
  });

  it('hands the filter after the change to its holder, the other fields kept', async () => {
    const onchange = renderFilter({ all: [], any: [], none: ['catalogs/topic/retention'] });
    await fireEvent.input(screen.getByTestId('tags-all'), { target: { value: 'gip' } });
    await fireEvent.click(await screen.findByRole('option', { name: /GIP/ }));
    expect(onchange).toHaveBeenLastCalledWith({
      all: ['catalogs/company/gip'],
      any: [],
      none: ['catalogs/topic/retention'],
    });
  });

  it('shows a held tag by its name, a retired one marked, and an unlisted one by its id', () => {
    renderFilter({
      all: ['catalogs/company/gip', 'catalogs/company/vanished'],
      any: ['catalogs/topic/paper-archive'],
      none: [],
    });
    expect(screen.getByRole('button', { name: 'Remove GIP' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove vanished' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Paper archive' })).toBeInTheDocument();
  });

  it('shows a tag a field names twice once, and hands it on once after a change', async () => {
    const onchange = renderFilter({
      all: ['catalogs/company/gip', 'catalogs/topic/retention', 'catalogs/company/gip'],
      any: [],
      none: [],
    });
    expect(screen.getAllByRole('button', { name: 'Remove GIP' })).toHaveLength(1);
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Retention' }));
    expect(onchange).toHaveBeenLastCalledWith({ all: ['catalogs/company/gip'], any: [], none: [] });
  });

  it('places a refusal at its own field only', () => {
    renderFilter(
      { all: ['catalogs/company/gip'], any: [], none: [] },
      { all: 'form.error.reference-not-found' },
    );
    expect(screen.getByTestId('tags-all')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('tags-all')).toHaveAccessibleDescription(
      /This reference leads nowhere/,
    );
    expect(screen.getByTestId('tags-any')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByTestId('tags-none')).not.toHaveAttribute('aria-invalid');
  });
});
