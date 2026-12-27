import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { textSnippet } from '../test/snippets';
import Combobox, { type ComboboxHeld, type ComboboxOption } from './Combobox.svelte';
import Dialog from './Dialog.svelte';

/**
 * The Combobox of the kit: an editable combobox with a listbox popup after the WAI-ARIA Authoring Practices pattern
 * (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). The focus stays in the input; the option in reach is named by
 * `aria-activedescendant`.
 */
const PERSONS: ComboboxOption[] = [
  { value: 'p-1', label: 'Zoë Müller', group: 'Platform', initials: 'ZM', detail: 'Lead' },
  { value: 'p-2', label: 'Alex Example', group: 'Payments', detail: 'Engineer' },
  { value: 'p-3', label: 'Noor Haddad', group: 'Platform' },
];

const TEAM: ComboboxOption = {
  value: 'catalogs/team/payments',
  label: 'Platform › Payments',
  kind: 'narrow',
};

interface Setup {
  options?: ComboboxOption[];
  multiple?: boolean;
  value?: string;
  values?: string[];
  held?: ComboboxHeld[];
  text?: string;
  hint?: string;
  error?: string | null;
  mark?: string;
}

function setup(props: Setup = {}) {
  const onchange = vi.fn();
  const oninput = vi.fn();
  const onnarrow = vi.fn();
  const view = render(Combobox, {
    label: 'Assessor',
    options: PERSONS,
    onchange,
    oninput,
    onnarrow,
    ...props,
  });
  const input = screen.getByRole('combobox', { name: /Assessor/ });
  return { ...view, input, onchange, oninput, onnarrow };
}

/** @returns the listbox, also while it is hidden */
function listbox(): HTMLElement {
  return screen.getByRole('listbox', { hidden: true });
}

/** @returns the option the input names as the one in reach, or null */
function activeOption(input: HTMLElement): HTMLElement | null {
  const id = input.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id) : null;
}

describe('Combobox roles and states', () => {
  it('is a collapsed combobox that controls its listbox, which is hidden', () => {
    const { input } = setup();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
    expect(input).toHaveAttribute('aria-controls', listbox().id);
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(listbox()).not.toBeVisible();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('opens when the person types, says the text and names no option in reach yet', async () => {
    const { input, oninput } = setup();
    await fireEvent.input(input, { target: { value: 'z' } });
    expect(oninput).toHaveBeenCalledWith('z');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(screen.getByRole('listbox', { name: 'Assessor' })).toBeVisible();
  });

  it('stays collapsed while there is no option to offer', async () => {
    const { input } = setup({ options: [] });
    await fireEvent.input(input, { target: { value: 'xy' } });
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('groups the options under their labels, each group named by its label', async () => {
    const { input } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    const platform = screen.getByRole('group', { name: 'Platform' });
    const payments = screen.getByRole('group', { name: 'Payments' });
    const inPlatform = within(platform).getAllByRole('option');
    expect(inPlatform).toHaveLength(2);
    expect(inPlatform[0]).toHaveTextContent('Zoë Müller');
    expect(inPlatform[1]).toHaveTextContent('Noor Haddad');
    const inPayments = within(payments).getAllByRole('option');
    expect(inPayments).toHaveLength(1);
    expect(inPayments[0]).toHaveTextContent('Alex Example');
  });

  it('names a group whose label holds blanks by its heading', async () => {
    const { input } = setup({
      options: [{ value: 'p-1', label: 'Zoë Müller', group: 'Find by team' }],
    });
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    const group = screen.getByRole('group', { name: 'Find by team' });
    // The heading is one id: blanks in `aria-labelledby` separate several ids.
    expect(group.getAttribute('aria-labelledby')).not.toMatch(/\s/);
  });

  it('lists one value twice in one group, as one person under two teams of one path', async () => {
    const twice = { value: 'p-1', label: 'Zoë Müller', group: 'Payments' };
    const { input } = setup({ options: [twice, twice] });
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    const inPayments = within(screen.getByRole('group', { name: 'Payments' })).getAllByRole(
      'option',
    );
    expect(inPayments).toHaveLength(2);
    expect(inPayments[0].id).not.toBe(inPayments[1].id);
  });

  it('shows the initials of an option in its avatar and its detail line', async () => {
    const { input } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    const zoe = screen.getByRole('option', { name: /Zoë Müller/ });
    expect(zoe.querySelector('.avatar')).toHaveAttribute('data-initials', 'ZM');
    expect(zoe).toHaveTextContent('Lead');
  });

  it('describes the field by its hint and its error, and marks the label', () => {
    const { input } = setup({
      hint: 'Who leads the workshop.',
      error: 'Choose a person.',
      mark: 'required',
    });
    expect(input).toHaveAccessibleDescription(/Who leads the workshop\..*Choose a person\./);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('required')).toBeInTheDocument();
  });
});

describe('Combobox keys', () => {
  it('Down opens on the first option and moves to the next; Up moves back', async () => {
    const { input } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(activeOption(input)).toHaveTextContent('Zoë Müller');
    expect(activeOption(input)).toHaveAttribute('aria-selected', 'true');
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(activeOption(input)).toHaveTextContent('Noor Haddad');
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(activeOption(input)).toHaveTextContent('Alex Example');
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(activeOption(input)).toHaveTextContent('Alex Example');
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(activeOption(input)).toHaveTextContent('Noor Haddad');
  });

  it('Up on a closed list opens it on the last option', async () => {
    const { input } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(activeOption(input)).toHaveTextContent('Alex Example');
  });

  it('Home and End go to the first and the last option while the list is open', async () => {
    const { input } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(await fireEvent.keyDown(input, { key: 'End' })).toBe(false);
    expect(activeOption(input)).toHaveTextContent('Alex Example');
    expect(await fireEvent.keyDown(input, { key: 'Home' })).toBe(false);
    expect(activeOption(input)).toHaveTextContent('Zoë Müller');
  });

  it('leaves Home and End to the text while the list is closed', async () => {
    const { input } = setup();
    expect(await fireEvent.keyDown(input, { key: 'Home' })).toBe(true);
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('Alt+Down opens without moving to an option, and Alt+Up closes', async () => {
    const { input } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    await fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('Enter chooses the option in reach, closes the list and holds it as a chip', async () => {
    const { input, onchange, oninput } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(await fireEvent.keyDown(input, { key: 'Enter' })).toBe(false);
    expect(onchange).toHaveBeenCalledWith('p-3', ['p-3']);
    expect(oninput).toHaveBeenLastCalledWith('');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Remove Noor Haddad' })).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription('Noor Haddad');
    expect(document.activeElement).toBe(input);
  });

  it('leaves the keys of an input method composition to the input method', async () => {
    const { input, onchange } = setup();
    expect(await fireEvent.keyDown(input, { key: 'ArrowDown', isComposing: true })).toBe(true);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(await fireEvent.keyDown(input, { key: 'Enter', isComposing: true })).toBe(true);
    expect(onchange).not.toHaveBeenCalled();
  });

  it('Enter with no option in reach does nothing', async () => {
    const { input, onchange } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    expect(await fireEvent.keyDown(input, { key: 'Enter' })).toBe(true);
    expect(onchange).not.toHaveBeenCalled();
  });

  it('Escape closes the list; a second Escape clears the text', async () => {
    const { input, oninput } = setup();
    await fireEvent.input(input, { target: { value: 'no' } });
    expect(await fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveValue('no');
    expect(await fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
    expect(input).toHaveValue('');
    expect(oninput).toHaveBeenLastCalledWith('');
  });

  it('leaves an Escape on a closed, empty field alone', async () => {
    const { input } = setup();
    expect(await fireEvent.keyDown(input, { key: 'Escape' })).toBe(true);
  });

  it('a pointer chooses an option', async () => {
    const { input, onchange } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    await fireEvent.click(screen.getByRole('option', { name: /Alex Example/ }));
    expect(onchange).toHaveBeenCalledWith('p-2', ['p-2']);
  });

  it('the open button shows the options and stays out of the tab order', async () => {
    const { input } = setup();
    const toggle = screen.getByRole('button', { name: 'Show the options' });
    expect(toggle).toHaveAttribute('tabindex', '-1');
    await fireEvent.click(toggle);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes when the focus leaves the field', async () => {
    const { input } = setup();
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    await fireEvent.focusOut(input, { relatedTarget: document.body });
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Combobox inside a Dialog', () => {
  it('Escape closes the list and not the dialog', async () => {
    render(Dialog, { open: true, title: 'Choose', closeLabel: 'Close', children: textSnippet('') });
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    const body = dialog.querySelector('.dialog__body') as HTMLElement;
    render(Combobox, { target: body, props: { label: 'Assessor', options: PERSONS } });
    const input = within(dialog).getByRole('combobox', { name: 'Assessor' });
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    // A cancelled key event sends the dialog no close request
    // (https://html.spec.whatwg.org/multipage/interaction.html#close-requests).
    expect(await fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(dialog).toHaveAttribute('open');
  });

  it('Escape that closes the list does not ask to discard the changes; the next one does', async () => {
    render(Dialog, {
      open: true,
      title: 'Choose',
      closeLabel: 'Close',
      changed: true,
      children: textSnippet(''),
    });
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    const body = dialog.querySelector('.dialog__body') as HTMLElement;
    render(Combobox, { target: body, props: { label: 'Assessor', options: PERSONS } });
    const input = within(dialog).getByRole('combobox', { name: 'Assessor' });
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(await fireEvent.keyDown(input, { key: 'Escape' })).toBe(false);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
    // With the list closed and nothing typed, the Escape is the dialog's: it asks.
    await fireEvent.keyDown(input, { key: 'Escape' });
    expect(await within(dialog).findByTestId('dialog-discard-keep')).toBeInTheDocument();
  });
});

describe('Combobox narrowing', () => {
  it('a narrow option sets the narrowing chip and keeps the list open', async () => {
    const { input, onnarrow, onchange } = setup({ options: [TEAM, ...PERSONS] });
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onnarrow).toHaveBeenCalledWith(TEAM);
    expect(onchange).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Remove the filter Platform › Payments' }),
    ).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('Backspace in an empty field removes the narrowing', async () => {
    const { input, onnarrow } = setupNarrowed();
    expect(await fireEvent.keyDown(input, { key: 'Backspace' })).toBe(false);
    expect(onnarrow).toHaveBeenCalledWith(null);
    expect(screen.queryByRole('button', { name: /Remove the filter/ })).toBeNull();
  });

  it('Backspace with text keeps the narrowing', async () => {
    const { input, onnarrow } = setupNarrowed('Al');
    expect(await fireEvent.keyDown(input, { key: 'Backspace' })).toBe(true);
    expect(onnarrow).not.toHaveBeenCalled();
  });

  it('the narrowing chip is removed by its button, and the focus goes back to the input', async () => {
    const { input, onnarrow } = setupNarrowed();
    await fireEvent.click(
      screen.getByRole('button', { name: 'Remove the filter Platform › Payments' }),
    );
    expect(onnarrow).toHaveBeenCalledWith(null);
    await vi.waitFor(() => expect(document.activeElement).toBe(input));
  });

  /** A combobox whose list the caller has narrowed already. */
  function setupNarrowed(text = '') {
    const onnarrow = vi.fn();
    render(Combobox, { label: 'Reviewer', options: PERSONS, narrowing: TEAM, text, onnarrow });
    return { input: screen.getByRole('combobox', { name: 'Reviewer' }), onnarrow };
  }
});

describe('Combobox held values', () => {
  it('holds several values as chips, each named after what it removes', async () => {
    const { input, onchange } = setup({ multiple: true, values: ['p-1'] });
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenLastCalledWith('p-2', ['p-1', 'p-2']);
    expect(screen.getByRole('button', { name: 'Remove Zoë Müller' })).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Zoë Müller' }));
    expect(onchange).toHaveBeenLastCalledWith('p-1', ['p-2']);
    expect(screen.queryByRole('button', { name: 'Remove Zoë Müller' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Alex Example' })).toBeInTheDocument();
    await vi.waitFor(() => expect(document.activeElement).toBe(input));
  });

  it('does not hold a value twice', async () => {
    const { input, onchange } = setup({ multiple: true, values: ['p-1'] });
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenLastCalledWith('p-1', ['p-1']);
    expect(screen.getAllByRole('button', { name: 'Remove Zoë Müller' })).toHaveLength(1);
  });

  it('removing the one value of the single mode empties it', async () => {
    const { onchange } = setup({ value: 'p-2' });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Alex Example' }));
    expect(onchange).toHaveBeenCalledWith('', []);
  });

  it('shows a held value by the label the caller gives, never by the value', () => {
    setup({ value: 'pseudo-77', held: [{ value: 'pseudo-77', label: 'Sam Former' }] });
    expect(screen.getByRole('button', { name: 'Remove Sam Former' })).toBeInTheDocument();
    expect(screen.queryByText('pseudo-77')).toBeNull();
  });

  it.each([
    ['former', 'Former member'],
    ['retired', 'Retired'],
  ] as const)('marks a %s value with its word, for information', (mark, word) => {
    const { container } = setup({
      value: 'p-9',
      held: [{ value: 'p-9', label: 'Held one', mark }],
    });
    expect(container.querySelector('.status')).toHaveTextContent(word);
    expect(container.querySelector('.reason')).toBeNull();
  });

  it('marks an unknown value with a box: it needs the person', () => {
    setup({ value: 'p-9', held: [{ value: 'p-9', label: 'p-9', mark: 'unknown' }] });
    expect(screen.getByText('Unknown person')).toBeInTheDocument();
  });
});

describe('Combobox catalog entries', () => {
  /** Two entries of a tag catalog, the first with its whole descriptor, the second with a detail line of its own. */
  const SKILLS: ComboboxOption[] = [
    {
      value: 'catalogs/skill/threat-modelling',
      label: 'Threat modelling',
      descriptor: {
        icon: 'state-seal',
        color: 'pink',
        description: 'Leads threat modelling workshops',
      },
    },
    {
      value: 'catalogs/skill/secure-coding',
      label: 'Secure coding',
      detail: 'Own detail',
      descriptor: { icon: null, color: null, description: 'Reviews code' },
    },
  ];
  /**
   * @param element an option or a chip
   * @returns the glyphs of its descriptor: the icon and the swatch, hidden from assistive technology
   */
  const glyphsOf = (element: HTMLElement) =>
    element.querySelector<HTMLElement>('.label__name[aria-hidden="true"]');

  it('shows the icon and the colour of an option before its label, and its description as detail', async () => {
    const { input } = setup({ options: SKILLS });
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    const option = screen.getByRole('option', { name: /Threat modelling/ });
    const glyphs = glyphsOf(option);
    expect(glyphs?.querySelector('[data-icon="state.seal"]')).not.toBeNull();
    expect(
      glyphs
        ?.querySelector<HTMLElement>('.label__swatch')
        ?.style.getPropertyValue('--label-swatch'),
    ).toBe('var(--color-series-5)');
    expect(option.querySelector('.combobox__option-detail')).toHaveTextContent(
      'Leads threat modelling workshops',
    );
    // The name is read once, where it stands: the glyphs carry no text of their own.
    expect(glyphs?.textContent?.trim()).toBe('');
  });

  it('keeps the detail of its own over the description, and draws no glyphs for an empty descriptor', async () => {
    const { input } = setup({ options: SKILLS });
    await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    const option = screen.getByRole('option', { name: /Secure coding/ });
    expect(option.querySelector('.combobox__option-detail')).toHaveTextContent('Own detail');
    expect(option).not.toHaveTextContent('Reviews code');
    expect(glyphsOf(option)).toBeNull();
  });

  it('shows the icon and the colour on the chip of a held entry, from its option', () => {
    setup({ options: SKILLS, multiple: true, values: ['catalogs/skill/threat-modelling'] });
    const chip = screen.getByRole('button', { name: 'Remove Threat modelling' });
    expect(glyphsOf(chip)?.querySelector('[data-icon="state.seal"]')).not.toBeNull();
    expect(chip.querySelector('.label__swatch')).not.toBeNull();
  });

  it('takes the descriptor of a held entry the caller describes over the one of its option', () => {
    setup({
      options: [],
      value: 'catalogs/skill/trainee',
      held: [
        {
          value: 'catalogs/skill/trainee',
          label: 'Trainee',
          mark: 'retired',
          descriptor: { icon: 'act-external', color: 'yellow' },
        },
      ],
    });
    const chip = screen.getByRole('button', { name: 'Remove Trainee' });
    expect(glyphsOf(chip)?.querySelector('[data-icon="act.external"]')).not.toBeNull();
    expect(
      chip.querySelector<HTMLElement>('.label__swatch')?.style.getPropertyValue('--label-swatch'),
    ).toBe('var(--color-series-4)');
    expect(screen.getByText('Retired')).toBeInTheDocument();
  });

  it('shows a chip without glyphs for a held value without a descriptor', () => {
    setup({ value: 'p-2' });
    const chip = screen.getByRole('button', { name: 'Remove Alex Example' });
    expect(glyphsOf(chip)).toBeNull();
  });
});
