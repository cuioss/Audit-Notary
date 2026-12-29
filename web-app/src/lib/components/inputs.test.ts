import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { ANNOUNCE_DELAY_MS, announcements, clearAnnouncements } from '../shell/announcer.svelte';
import { textSnippet } from '../test/snippets';
import { declarationsOf, rulesOf, styleOf } from '../test/styles';
import AnswerScale from './AnswerScale.svelte';
import Button, { BUTTON_VARIANTS } from './Button.svelte';
import CheckboxGroup from './CheckboxGroup.svelte';
import FieldFrame from './FieldFrame.svelte';
import Link from './Link.svelte';
import Select, { groupOptions } from './Select.svelte';
import SegmentedControl from './SegmentedControl.svelte';
import TextArea from './TextArea.svelte';
import TextField from './TextField.svelte';
import Toggle from './Toggle.svelte';

const OPTIONS = [
  { value: 0, text: 'No' },
  { value: 0.5, text: 'Some' },
  { value: 1, text: 'All' },
];

describe('Select options in another language', () => {
  it('sets the lang of an option that carries one, in a group or not, and leaves the placeholder unmarked', () => {
    render(Select, {
      label: 'About',
      placeholder: 'The practice as a whole',
      options: [
        { value: 'sm-a-1', label: 'Gibt es eine Strategie?', lang: 'de' },
        { value: 'sm-a-2', label: 'Werden Kennzahlen erhoben?', lang: 'de', group: 'Strom A' },
        { value: 'other', label: 'Another question' },
      ],
      testId: 'about',
    });
    const options = [...screen.getByTestId('about').querySelectorAll('option')];
    expect(options.map((option) => [option.value, option.getAttribute('lang')])).toEqual([
      ['', null],
      ['sm-a-1', 'de'],
      ['sm-a-2', 'de'],
      ['other', null],
    ]);
    expect(screen.getByTestId('about')).not.toHaveAttribute('lang');
    expect(screen.getByTestId('about').querySelector('optgroup')).not.toHaveAttribute('lang');
  });
});

describe('AnswerScale', () => {
  it('reports the chosen answer and marks the current one', async () => {
    const onchange = vi.fn();
    render(AnswerScale, {
      labelledby: 'q',
      options: OPTIONS,
      value: 0,
      onchange,
      testId: 'answer',
    });
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-labelledby', 'q');
    expect(screen.getByTestId('answer-0')).toBeChecked();
    await fireEvent.click(screen.getByTestId('answer-2'));
    expect(onchange).toHaveBeenCalledWith(1);
  });

  it('shows the number keys with hints', () => {
    const { container } = render(AnswerScale, {
      labelledby: 'q',
      options: OPTIONS,
      value: null,
      onchange: () => {},
      hints: true,
    });
    expect([...container.querySelectorAll('kbd')].map((key) => key.textContent)).toEqual([
      '1',
      '2',
      '3',
    ]);
    expect(container.querySelector('input')).not.toHaveAttribute('data-testid');
  });

  it('keeps a read-only answer and hides the keys', async () => {
    const onchange = vi.fn();
    const { container } = render(AnswerScale, {
      labelledby: 'q',
      options: OPTIONS,
      value: 0.5,
      onchange,
      readonly: true,
      hints: true,
      testId: 'answer',
    });
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-readonly', 'true');
    expect(screen.getByTestId('answer-0')).toBeDisabled();
    expect(screen.getByTestId('answer-1')).toBeEnabled();
    await fireEvent.change(screen.getByTestId('answer-1'));
    expect(onchange).not.toHaveBeenCalled();
    expect(container.querySelector('kbd')).toBeNull();
  });

  it('keeps an unanswered read-only scale reachable: read-only by aria-readonly, no answer disabled (UA-092)', async () => {
    const onchange = vi.fn();
    render(AnswerScale, {
      labelledby: 'q',
      options: OPTIONS,
      value: null,
      onchange,
      readonly: true,
      testId: 'answer',
    });
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-readonly', 'true');
    for (const index of [0, 1, 2]) expect(screen.getByTestId(`answer-${index}`)).toBeEnabled();
    await fireEvent.click(screen.getByTestId('answer-1'));
    expect(screen.getByTestId('answer-1')).not.toBeChecked();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('draws the answers not given of a released scale in the muted token, never faded (UA-092)', () => {
    const rule = declarationsOf(
      'components/AnswerScale.svelte',
      '.scale--readonly .scale__option:not(.scale__option--chosen)',
    );
    expect(rule).toBeDefined();
    expect(rule).not.toHaveProperty('opacity');
    expect(rule?.color).toBe('var(--color-text-muted)');
  });

  it('sets the language of the answers on their texts only, and none without one', () => {
    const marked = render(AnswerScale, {
      labelledby: 'q',
      options: OPTIONS,
      value: null,
      onchange: () => {},
      hints: true,
      lang: 'de',
    });
    const texts = [...marked.container.querySelectorAll('.scale__text')];
    expect(texts).toHaveLength(3);
    for (const text of texts) expect(text).toHaveAttribute('lang', 'de');
    expect(marked.container.querySelectorAll('[lang]')).toHaveLength(3);
    marked.unmount();

    const plain = render(AnswerScale, {
      labelledby: 'q',
      options: OPTIONS,
      value: null,
      onchange: () => {},
    });
    expect(plain.container.querySelector('[lang]')).toBeNull();
  });
});

describe('SegmentedControl', () => {
  const segments = [
    { value: 'seal', label: 'Seal', icon: 'state.seal' },
    { value: 'table', label: 'Table' },
  ];

  it('reports the chosen view and shows the icons', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      label: 'View',
      options: segments,
      value: 'seal',
      onchange,
      testId: 'view',
    });
    expect(screen.getByRole('radiogroup', { name: 'View' })).toBeInTheDocument();
    expect(screen.getByTestId('view-seal')).toBeChecked();
    expect(container.querySelectorAll('.ui-icon')).toHaveLength(1);
    await fireEvent.click(screen.getByTestId('view-table'));
    expect(onchange).toHaveBeenCalledWith('table');
  });

  it('works without a test id', () => {
    const { container } = render(SegmentedControl, {
      label: 'View',
      options: segments,
      value: 'table',
      onchange: () => {},
    });
    expect(container.querySelector('[data-testid]')).toBeNull();
  });
});

describe('TextArea as the text of a file', () => {
  it('is set as code: the monospace face, never wrapped, not spell-checked', () => {
    render(TextArea, { label: 'File', value: 'a: 1', code: true });
    const area = screen.getByLabelText('File');
    expect(area).toHaveClass('area__input--code');
    expect(area).toHaveAttribute('wrap', 'off');
    expect(area).toHaveAttribute('spellcheck', 'false');
  });

  it('is plain text without it', () => {
    render(TextArea, { label: 'Comment' });
    const area = screen.getByLabelText('Comment');
    expect(area).not.toHaveClass('area__input--code');
    expect(area).not.toHaveAttribute('wrap');
  });

  it('puts the cursor on a place of the text and scrolls to it', () => {
    const { component } = render(TextArea, { label: 'File', value: 'one\ntwo\nthree', code: true });
    const area = screen.getByLabelText('File') as HTMLTextAreaElement;
    const lineHeight = vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      lineHeight: '20px',
    } as CSSStyleDeclaration);
    (component as unknown as { select: (start: number, end: number) => void }).select(8, 13);
    expect(document.activeElement).toBe(area);
    expect(area.selectionStart).toBe(8);
    expect(area.selectionEnd).toBe(13);
    // The third line, two lines down; the area has no height here, so a third of it is nothing.
    expect(area.scrollTop).toBe(40);
    lineHeight.mockRestore();
  });

  it('leaves the scroll alone where the browser has no line height', () => {
    const { component } = render(TextArea, { label: 'File', value: 'one\ntwo', code: true });
    const area = screen.getByLabelText('File') as HTMLTextAreaElement;
    (component as unknown as { select: (start: number, end: number) => void }).select(4, 7);
    expect(area.selectionStart).toBe(4);
  });
});

describe('TextArea', () => {
  it('binds the text, says hint and error and reports every change', async () => {
    const oninput = vi.fn();
    render(TextArea, {
      label: 'Comment',
      hint: 'No personal details.',
      error: 'Too long.',
      rows: 5,
      oninput,
      testId: 'comment',
    });
    const area = screen.getByLabelText('Comment');
    expect(area).toHaveAttribute('rows', '5');
    expect(area).toHaveAttribute('aria-invalid', 'true');
    expect(area.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
    expect(screen.getByText('No personal details.')).toBeInTheDocument();
    expect(screen.getByText('Too long.')).toBeInTheDocument();
    await fireEvent.input(area, { target: { value: 'Fine' } });
    expect(oninput).toHaveBeenCalledWith('Fine');
  });

  it('stays plain and read-only without hint or error', async () => {
    render(TextArea, { label: 'Comment', value: 'Given', readonly: true });
    const area = screen.getByLabelText('Comment');
    expect(area).toHaveValue('Given');
    expect(area).toHaveAttribute('readonly');
    expect(area).not.toHaveAttribute('aria-describedby');
    expect(area).not.toHaveAttribute('aria-invalid');
    await fireEvent.input(area, { target: { value: 'Other' } });
    expect(area).toHaveValue('Other');
  });
});

describe('Toggle', () => {
  it('is a switch that reports the opposite of its state', async () => {
    const onchange = vi.fn();
    render(Toggle, { label: 'Key hints', checked: true, onchange, testId: 'hints' });
    const toggle = screen.getByRole('switch', { name: 'Key hints' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    await fireEvent.click(toggle);
    expect(onchange).toHaveBeenCalledWith(false);
  });

  it('draws the danger border when invalid, like every other field (UA-103)', () => {
    render(Toggle, { label: 'Key hints', checked: false, onchange: () => {}, invalid: true });
    expect(screen.getByRole('switch')).toHaveAttribute('aria-invalid', 'true');
    expect(
      declarationsOf('components/Toggle.svelte', ".toggle[aria-invalid='true'] .toggle__track"),
    ).toEqual({ 'border-color': 'var(--color-danger)' });
  });
});

describe('CheckboxGroup (design question 9)', () => {
  const options = [
    { value: 'mail', label: 'Mail' },
    { value: 'chat', label: 'Chat' },
    { value: 'phone', label: 'Phone' },
  ];

  it('is a fieldset named by its legend with a native checkbox per option, its label the target', () => {
    render(CheckboxGroup, {
      legend: 'Channels',
      options,
      values: ['chat'],
      onchange: () => {},
      testId: 'channels',
    });
    const group = screen.getByRole('group', { name: 'Channels' });
    expect(group.tagName).toBe('FIELDSET');
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([false, true, false]);
    expect(screen.getByLabelText('Mail')).toBe(screen.getByTestId('channels-mail'));
    expect(screen.getByTestId('channels-mail').closest('label')).toHaveClass('checkboxes__option');
    expect(
      declarationsOf('components/CheckboxGroup.svelte', '.checkboxes__option')?.['min-block-size'],
    ).toBe('max(32px, var(--target-min))');
  });

  it('reports the values chosen in the order of the options', async () => {
    const onchange = vi.fn();
    render(CheckboxGroup, { legend: 'Channels', options, values: ['phone'], onchange });
    await fireEvent.click(screen.getByLabelText('Mail'));
    expect(onchange).toHaveBeenLastCalledWith(['mail', 'phone']);
    await fireEvent.click(screen.getByLabelText('Phone'));
    expect(onchange).toHaveBeenLastCalledWith([]);
  });

  it('says its hint and its error and can be disabled', () => {
    render(CheckboxGroup, {
      legend: 'Channels',
      options,
      values: [],
      onchange: () => {},
      hint: 'Choose any.',
      error: 'Choose at least one.',
      disabled: true,
    });
    const group = screen.getByRole('group', { name: 'Channels' });
    expect(group).toHaveAccessibleDescription('Choose any. Choose at least one.');
    expect(group).toBeDisabled();
    for (const box of screen.getAllByRole('checkbox')) expect(box).toBeDisabled();
  });

  it('marks every box invalid while it shows an error, the group keeping the description', async () => {
    const { rerender } = render(CheckboxGroup, {
      legend: 'Channels',
      options,
      values: [],
      onchange: () => {},
      error: 'Choose at least one.',
    });
    expect(screen.getByRole('group', { name: 'Channels' })).toHaveAccessibleDescription(
      'Choose at least one.',
    );
    for (const box of screen.getAllByRole('checkbox')) expect(box).toBeInvalid();
    await rerender({ error: null });
    for (const box of screen.getAllByRole('checkbox')) {
      expect(box).not.toBeInvalid();
      expect(box).not.toHaveAttribute('aria-invalid');
    }
  });

  it('keeps its focus visible under forced colours', () => {
    expect(
      declarationsOf(
        'components/CheckboxGroup.svelte',
        '.checkboxes__option:has(input:focus-visible)',
        '@media (forced-colors: active)',
      ),
    ).toEqual({ 'outline-color': 'Highlight' });
  });
});

describe('Button with a reason', () => {
  it('stays focusable, ignores clicks and says why', async () => {
    const onclick = vi.fn();
    render(Button, {
      variant: 'primary',
      disabledReason: 'Answer every question first.',
      onclick,
      children: textSnippet('Submit'),
    });
    const button = screen.getByRole('button', { name: 'Submit' });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveClass('btn--unavailable');
    expect(button).toHaveAccessibleDescription('Answer every question first.');
    await fireEvent.click(button);
    expect(onclick).not.toHaveBeenCalled();
  });

  it('is natively disabled on request', () => {
    render(Button, { disabled: true, children: textSnippet('Submit') });
    expect(screen.getByRole('button')).toBeDisabled();
  });

  /*
   * jsdom matches no `:hover`, so each hover rule is matched without it against the rendered button: a rule that still
   * matched an unavailable button would replace its look on hover, since it stands later with the same weight.
   */
  const hoverRules = rulesOf(styleOf('components/Button.svelte')).filter(
    (rule) => rule.selector.includes(':hover') && !rule.selector.includes('unavailable'),
  );
  const matchesOnHover = (button: HTMLElement) =>
    hoverRules.filter((rule) => button.matches(rule.selector.replace(':hover', '')));

  it.each(BUTTON_VARIANTS)(
    'keeps the unavailable look of a %s button under the pointer',
    (variant) => {
      expect(hoverRules).toHaveLength(BUTTON_VARIANTS.length);
      render(Button, { variant, disabledReason: 'Not now.', children: textSnippet('Unavailable') });
      render(Button, { variant, busy: true, children: textSnippet('Busy') });
      render(Button, { variant, children: textSnippet('Available') });
      expect(matchesOnHover(screen.getByRole('button', { name: 'Unavailable' }))).toEqual([]);
      expect(matchesOnHover(screen.getByRole('button', { name: 'Busy' }))).toEqual([]);
      expect(matchesOnHover(screen.getByRole('button', { name: 'Available' }))).toHaveLength(1);
    },
  );
});

describe('Link with a look', () => {
  it('looks like a button and stays a link', () => {
    render(Link, { href: '/samm/scope/release', look: 'primary', children: textSnippet('Review') });
    const link = screen.getByRole('link', { name: 'Review' });
    expect(link).toHaveClass('link--button', 'link--primary');
    expect(link).not.toHaveClass('link--quiet');
  });
});

describe('TextField of a password', () => {
  it('hides what is typed', () => {
    render(TextField, { label: 'Password', type: 'password', testId: 'password' });
    expect(screen.getByTestId('password')).toHaveAttribute('type', 'password');
  });

  it('is a text field by default', () => {
    render(TextField, { label: 'Name', testId: 'name' });
    expect(screen.getByTestId('name')).toHaveAttribute('type', 'text');
  });

  it('takes a web address (UA-104)', () => {
    render(TextField, { label: 'Evidence', type: 'url', testId: 'address' });
    expect(screen.getByTestId('address')).toHaveAttribute('type', 'url');
  });
});

describe('the fields of the form kit (AUN-WEB-4)', () => {
  it('lets a text field take a number or a date, a step, a mark, hints and content below', async () => {
    const oninput = vi.fn();
    render(TextField, {
      label: 'Count',
      type: 'number',
      step: '1',
      mark: 'required',
      hint: ['First line.', 'Second line.'],
      error: 'Too large.',
      oninput,
      after: textSnippet('below'),
      testId: 'count',
    });
    const input = screen.getByTestId('count');
    expect(input).toHaveAttribute('type', 'number');
    expect(input).toHaveAttribute('step', '1');
    expect(screen.getByLabelText(/^Count/)).toBe(input);
    expect(screen.getByText('required')).toBeInTheDocument();
    // The content below the field (the marks of a picker) is part of its description.
    expect(input).toHaveAccessibleDescription('First line. Second line. below Too large.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('below')).toBeInTheDocument();
    await fireEvent.input(input, { target: { value: '12' } });
    expect(oninput).toHaveBeenCalledWith('12', input);
  });

  it('leaves the description alone where there is no content below', () => {
    render(TextField, { label: 'Name', hint: 'Your name.', testId: 'plain' });
    expect(screen.getByTestId('plain')).toHaveAttribute(
      'aria-describedby',
      expect.not.stringContaining('-after'),
    );
    render(Select, {
      label: 'Team',
      options: [],
      placeholder: 'Choose…',
      testId: 'plain-select',
    });
    expect(screen.getByTestId('plain-select')).not.toHaveAttribute('aria-describedby');
  });

  it('keeps the bound value of a text field the text', async () => {
    render(TextField, { label: 'Name', value: 'Alex', testId: 'name' });
    const input = screen.getByTestId('name') as HTMLInputElement;
    expect(input.value).toBe('Alex');
    await fireEvent.input(input, { target: { value: 'Alexa' } });
    expect(input.value).toBe('Alexa');
  });

  it('gives a select a mark, hints, content below and a change callback', async () => {
    const onchange = vi.fn();
    render(Select, {
      label: 'Status',
      options: [{ value: '0', label: 'Open' }],
      placeholder: 'Choose…',
      mark: 'required',
      hint: 'Pick one.',
      onchange,
      after: textSnippet('below'),
      testId: 'status',
    });
    const select = screen.getByTestId('status');
    expect(select).toHaveAccessibleDescription('Pick one. below');
    expect(screen.getByText('required')).toBeInTheDocument();
    expect(screen.getByText('below')).toBeInTheDocument();
    await fireEvent.change(select, { target: { value: '0' } });
    expect(onchange).toHaveBeenCalledWith('0');
  });

  it('draws the options of a group under its heading, and the others as they come', () => {
    render(Select, {
      label: 'Depends on',
      options: [
        { value: 'a:1', label: 'One', group: 'Services' },
        { value: 'x', label: 'Loose' },
        { value: 'b:1', label: 'Other', group: 'External' },
        { value: 'a:2', label: 'Two', group: 'Services' },
      ],
      placeholder: 'Choose…',
      testId: 'grouped',
    });
    const select = screen.getByTestId('grouped') as HTMLSelectElement;
    const groups = [...select.querySelectorAll('optgroup')].map((group) => [
      group.label,
      [...group.querySelectorAll('option')].map((option) => option.textContent),
    ]);
    expect(groups).toEqual([
      ['Services', ['One', 'Two']],
      ['External', ['Other']],
    ]);
    expect([...select.children].map((child) => child.tagName)).toEqual([
      'OPTION',
      'OPTGROUP',
      'OPTION',
      'OPTGROUP',
    ]);
    expect(groupOptions([])).toEqual([]);
  });

  it('gives a text area a mark, hints and content below', () => {
    render(TextArea, {
      label: 'Notes',
      mark: 'required',
      hint: ['One.', 'Two.'],
      after: textSnippet('below'),
      testId: 'notes',
    });
    expect(screen.getByTestId('notes')).toHaveAccessibleDescription('One. Two.');
    expect(screen.getByText('required')).toBeInTheDocument();
    expect(screen.getByText('below')).toBeInTheDocument();
  });

  it('names the help and the error of a switch for assistive technology', () => {
    const onchange = vi.fn();
    const { container } = render(FieldFrame, {
      hint: 'A hint.',
      error: 'An error.',
      children: createRawSnippet((described: () => string | undefined) => ({
        render: () => `<span data-described="${described()}">control</span>`,
      })),
    });
    const described = container.querySelector('[data-described]')!.getAttribute('data-described')!;
    const ids = described.split(' ');
    expect(ids).toHaveLength(2);
    expect(container.querySelector(`#${ids[0]}`)).toHaveTextContent('A hint.');
    expect(container.querySelector(`#${ids[1]}`)).toHaveTextContent('An error.');
    render(Toggle, { label: 'Pinned', checked: false, onchange, describedby: 'x', invalid: true });
    const toggle = screen.getByRole('switch', { name: 'Pinned' });
    expect(toggle).toHaveAttribute('aria-describedby', 'x');
    expect(toggle).toHaveAttribute('aria-invalid', 'true');
    expect(within(container).queryByRole('switch')).toBeNull();
  });

  it('says an error that comes to show politely, once, and not the one it is drawn with or one that goes', async () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      const children = createRawSnippet(() => ({ render: () => '<span>control</span>' }));
      const { rerender } = render(FieldFrame, { error: 'Drawn with.', children });
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual([]);

      await rerender({ error: 'Choose one.' });
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Choose one.']);
      expect(announcements.assertive).toEqual([]);

      clearAnnouncements();
      await rerender({ error: 'Choose one.' });
      await rerender({ error: null });
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual([]);

      await rerender({ error: 'Choose one.' });
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Choose one.']);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('draws no help and no error when it has none', () => {
    const { container } = render(FieldFrame, {
      children: createRawSnippet((described: () => string | undefined) => ({
        render: () => `<span data-described="${described() ?? 'none'}">control</span>`,
      })),
    });
    expect(container.querySelector('[data-described="none"]')).not.toBeNull();
    expect(container.querySelector('p')).toBeNull();
  });
});
