import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  activeBindings,
  SCOPES,
  setCharacterKeys,
  shortcutScope,
} from '../components/shortcuts';
import { currentLocale, messagesStore } from '../i18n';
import { loadMessages } from '../../test/catalogue-fixture';
import DialogWithSaveAct from '../test/DialogWithSaveAct.svelte';
import { textSnippet } from '../test/snippets';
import AppShell from './AppShell.svelte';
import ShortcutHelp from './ShortcutHelp.svelte';

/**
 * The keyboard-shortcut help (AUN-WEB-11): its list is the registry's bindings of the place it is opened at, grouped by
 * scope; the help key opens it outside a text field, the command palette opens it too, and the general setting that
 * switches the single-key shortcuts off lists them as off and silences the help key.
 */
const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  document.body.replaceChildren();
});

function shell() {
  return render(AppShell, {
    place: { answer: 'view', entry: 'due', title: 'Due', root: null },
    onnavigate: () => {},
    content: textSnippet('content'),
  });
}

/** @returns the help's dialog */
function helpDialog(): HTMLDialogElement {
  const dialog = screen.getByTestId('shortcut-help').closest('dialog');
  if (!dialog) throw new Error('The help stands in no dialog.');
  return dialog;
}

async function pressHelpKey(target: Element = document.body) {
  await fireEvent.keyDown(target, { key: '?', shiftKey: true });
  await tick();
}

describe('the shortcut help', () => {
  it('is a kit dialog named by its heading, closed until it is asked for', async () => {
    shell();
    const dialog = helpDialog();
    expect(dialog).not.toHaveAttribute('open');
    await pressHelpKey();
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleName('Keyboard shortcuts');
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it("lists the registry's bindings of the place it is opened at, grouped by scope from the shell up", async () => {
    shell();
    // A sheet that saves stands in the view: its scope is part of the place.
    cleanups.push(shortcutScope('sheet', { save: () => {} }));
    await pressHelpKey();
    const help = screen.getByTestId('shortcut-help');
    const groups = [...help.querySelectorAll<HTMLElement>('[data-testid^="shortcut-help-group-"]')];
    const active = activeBindings();
    const expected = SCOPES.filter((scope) => active.some((entry) => entry.scope === scope));
    expect(groups.map((group) => group.dataset.testid)).toEqual(
      expected.map((scope) => `shortcut-help-group-${scope}`),
    );
    for (const group of groups) {
      const scope = group.dataset.testid?.replace('shortcut-help-group-', '');
      const rows = [...group.querySelectorAll<HTMLElement>('.help__row')].map(
        (row) => row.dataset.testid,
      );
      expect(rows).toEqual(
        active
          .filter((entry) => entry.scope === scope)
          .map((entry) => `shortcut-help-${entry.id}`),
      );
    }
    expect(within(groups[0]).getByRole('heading', { name: 'Everywhere' })).toBeInTheDocument();
    const sheet = screen.getByTestId('shortcut-help-group-sheet');
    expect(within(sheet).getByRole('heading', { name: 'On this sheet' })).toBeInTheDocument();
    expect(within(sheet).getByTestId('shortcut-help-save')).toHaveTextContent('Save');
  });

  it("names each binding's keys as the keyboard does, with its label", async () => {
    shell();
    await pressHelpKey();
    const search = screen.getByTestId('shortcut-help-search');
    expect(within(search).getByRole('term')).toHaveTextContent('Open the search');
    // jsdom names no Apple platform: the modifier is Ctrl.
    expect(within(search).getByRole('definition')).toHaveTextContent('Ctrl+K');
    expect(screen.getByTestId('shortcut-help-help')).toHaveTextContent('?');
    expect(screen.queryByTestId('shortcut-help-off-note')).toBeNull();
  });

  it('is not opened by the help key in a text field', async () => {
    shell();
    const field = document.createElement('input');
    field.type = 'text';
    document.body.append(field);
    await pressHelpKey(field);
    expect(helpDialog()).not.toHaveAttribute('open');
    await pressHelpKey();
    expect(helpDialog()).toHaveAttribute('open');
  });

  it('opens from the command palette', async () => {
    shell();
    await fireEvent.click(screen.getByTestId('search-open'));
    await fireEvent.click(screen.getByTestId('search-command-help'));
    await tick();
    expect(helpDialog()).toHaveAttribute('open');
    expect(screen.getByTestId('search-input').closest('dialog')).not.toHaveAttribute('open');
  });

  it('lists the single-key shortcuts as off while the setting is off, and the help key no longer opens it', async () => {
    setCharacterKeys(false);
    shell();
    await pressHelpKey();
    expect(helpDialog()).not.toHaveAttribute('open');
    await fireEvent.click(screen.getByTestId('search-open'));
    await fireEvent.click(screen.getByTestId('search-command-help'));
    await tick();
    expect(helpDialog()).toHaveAttribute('open');
    expect(screen.getByTestId('shortcut-help-off-note')).toHaveTextContent(
      'The single-key shortcuts are switched off in Settings, under Keyboard.',
    );
    expect(screen.getByTestId('shortcut-help-off-help')).toHaveTextContent('Off');
    // A binding with Ctrl or Cmd is no single-key shortcut and stays on.
    expect(screen.queryByTestId('shortcut-help-off-search')).toBeNull();
    expect(screen.queryByTestId('shortcut-help-off-page-save')).toBeNull();
  });

  it('lists no save key of a dialog where no open dialog has a save act', async () => {
    shell();
    await pressHelpKey();
    // The help is itself an open dialog without a save act, and the palette's dialog is closed.
    expect(screen.queryByTestId('shortcut-help-group-dialog')).toBeNull();
    expect(screen.queryByTestId('shortcut-help-dialog-save')).toBeNull();
  });

  it('lists the save key of a dialog where an open dialog has a save act', async () => {
    const editor = render(DialogWithSaveAct, {
      text: {
        title: 'Edit the row',
        field: 'Name',
        save: 'Apply changes',
        cancel: 'Cancel',
        stackedTitle: 'Pick a person',
        stackedField: 'Person',
        stackedSave: 'Add',
        close: 'Close',
      },
    });
    await editor.rerender({ open: true });
    render(ShortcutHelp, { open: true });
    const group = screen.getByTestId('shortcut-help-group-dialog');
    expect(within(group).getByTestId('shortcut-help-dialog-save')).toHaveTextContent('Save');
  });

  it('reads the place again at every opening', async () => {
    shell();
    await pressHelpKey();
    expect(screen.queryByTestId('shortcut-help-group-sheet')).toBeNull();
    await fireEvent.click(within(helpDialog()).getByRole('button', { name: 'Close' }));
    cleanups.push(shortcutScope('sheet', { save: () => {} }));
    await pressHelpKey();
    expect(screen.getByTestId('shortcut-help-group-sheet')).toBeInTheDocument();
  });

  it('is read in German', async () => {
    currentLocale.set('de');
    messagesStore.set(loadMessages('de'));
    shell();
    await pressHelpKey();
    expect(helpDialog()).toHaveAccessibleName('Tastenkürzel');
    expect(screen.getByTestId('shortcut-help-search')).toHaveTextContent('Strg+K');
    expect(
      within(screen.getByTestId('shortcut-help-group-global')).getByRole('heading', {
        name: 'Überall',
      }),
    ).toBeInTheDocument();
  });
});
