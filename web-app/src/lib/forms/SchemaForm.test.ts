import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadMessages } from '../../test/catalogue-fixture';
import type { LabelsAnswer } from '../api/types';
import { fieldLabels } from '../choices/choices';
import { CONFIGURATION_CATEGORY, CONFIGURATION_KIND } from '../configuration/model';
import { currentLocale } from '../i18n';
import { isObject, messageKey, propertiesOf, resolveRef, type JsonSchema } from './schema';
import SchemaForm from './SchemaForm.svelte';
import { field, last, open } from './formHarness';
import {
  BROKEN_VALIDATION,
  CLEAN_NOTE,
  MARKED_NOTE,
  schemaOf,
  useMessages,
  useProfile,
} from './testkit';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** @returns the state of the last change */
function lastState(onchange: ReturnType<typeof vi.fn>): { errors: unknown[]; missing: string[] } {
  return onchange.mock.calls.at(-1)![1];
}

describe('SchemaForm: labels, marks and hints', () => {
  it('draws the fields of test-note with the labels of the catalogue and marks the mandatory ones', async () => {
    await open('test-note');
    for (const label of ['Title', 'Noted at', 'Status', 'Related document', 'Summary', 'Details']) {
      expect(field(label)).toBeInTheDocument();
    }
    // The catalogue and the person fields are comboboxes whose held chip and list carry the label as well: the
    // input is the one with the role.
    expect(screen.getByRole('combobox', { name: /^Service/ })).toBeInTheDocument();
    const owner = screen.getByRole('combobox', { name: /^Owner/ });
    expect(owner).toBeInTheDocument();
    expect(field('Title').closest('.field')).toHaveTextContent('required');
    expect(field('Noted at').closest('.field')).toHaveTextContent('required');
    expect(field('Status').closest('.field')).toHaveTextContent('required');
    expect(owner.closest('.field')).not.toHaveTextContent('required');
    expect(screen.getByText('Pinned')).toBeInTheDocument();
    expect(screen.getByText('Actions')).toBeInTheDocument();
  });

  it('shows the help of a field and the hint of a free text, in the order of the schema', async () => {
    await open('test-note');
    expect(screen.getByText('The service the note is about.')).toBeInTheDocument();
    expect(
      screen.getByText('A document of the register, as repository:kind/id.'),
    ).toBeInTheDocument();
    const summary = field('Summary');
    expect(summary.tagName).toBe('TEXTAREA');
    expect(summary).toHaveAccessibleDescription(/personal details or interview notes/);
    expect(field('Title').tagName).toBe('INPUT');
    expect(field('Title')).not.toHaveAccessibleDescription(/personal details/);
    const order = [...document.querySelectorAll('[data-pointer]')].map(
      (element) => (element as HTMLElement).dataset.pointer,
    );
    expect(order).toEqual([
      '/title',
      '/noted',
      '/status',
      '/pinned',
      '/service',
      '/owner',
      '/tags',
      '/company',
      '/related',
      '/summary',
      '/body',
      '/actions',
    ]);
  });

  it('puts the hint of a free text on an AsciiDoc field too', async () => {
    await open('form-sections');
    expect(field('Notes')).toHaveAccessibleDescription(/personal details or interview notes/);
  });

  it('shows a property without a label key under its name, so that a missing text is visible', async () => {
    const schema: JsonSchema = { type: 'object', properties: { mystery: { type: 'string' } } };
    useMessages('en');
    render(SchemaForm, { schema, category: 'x', kind: 'y', value: {} });
    expect(field('mystery')).toBeInTheDocument();
  });

  it('speaks German when the language is German', async () => {
    const kit = useProfile();
    useMessages('de');
    currentLocale.set('de');
    const schema = await schemaOf(kit, 'test-note');
    render(SchemaForm, {
      schema,
      category: 'test-note',
      kind: 'note',
      value: {},
      services: kit.services,
    });
    expect(screen.getByLabelText(/^Titel/)).toBeInTheDocument();
    expect(screen.getAllByText('Pflichtfeld', { selector: 'span' }).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/^Notizen|^Zusammenfassung/)).toHaveAccessibleDescription(
      /Interviewnotizen/,
    );
  });
});

describe('SchemaForm: a form under a heading that names its only part', () => {
  const section: JsonSchema = {
    type: 'object',
    properties: { frame: { type: 'object', properties: { name: { type: 'string' } } } },
  };
  const table: JsonSchema = {
    type: 'object',
    properties: {
      zones: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' } } } },
    },
  };

  it('draws the title of the only section for a screen reader alone, without its rule', () => {
    useMessages('en');
    render(SchemaForm, { schema: section, category: 'x', kind: 'y', value: {}, untitled: true });
    const title = screen.getByRole('heading', { name: 'frame' });
    expect(title).toHaveClass('sr-only');
    expect(title.closest('section')).toHaveClass('section--untitled');
    expect(field('name')).toBeInTheDocument();
  });

  it('draws the caption of the only table for a screen reader alone', () => {
    useMessages('en');
    render(SchemaForm, { schema: table, category: 'x', kind: 'y', value: {}, untitled: true });
    expect(screen.getByText('zones')).toHaveClass('sr-only');
  });

  it('keeps every title of a form of several parts, and of a form that was not asked', () => {
    useMessages('en');
    const two: JsonSchema = {
      type: 'object',
      properties: {
        frame: { type: 'object', properties: { name: { type: 'string' } } },
        more: { type: 'object', properties: { id: { type: 'string' } } },
      },
    };
    const { unmount } = render(SchemaForm, {
      schema: two,
      category: 'x',
      kind: 'y',
      value: {},
      untitled: true,
    });
    expect(screen.getByRole('heading', { name: 'frame' })).not.toHaveClass('sr-only');
    expect(screen.getByRole('heading', { name: 'more' })).not.toHaveClass('sr-only');
    unmount();
    render(SchemaForm, { schema: section, category: 'x', kind: 'y', value: {} });
    expect(screen.getByRole('heading', { name: 'frame' })).not.toHaveClass('sr-only');
  });
});

describe('SchemaForm: the titled sections at the top fold when asked (foldSections)', () => {
  const folding: JsonSchema = {
    type: 'object',
    properties: {
      alpha: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string' },
          deep: { type: 'object', properties: { inner: { type: 'string' } } },
        },
      },
      beta: { type: 'object', properties: { other: { type: 'string' } } },
      rows: {
        type: 'array',
        items: { type: 'object', properties: { id: { type: 'string' } } },
      },
    },
  };

  /** @returns the toggle of the fold of a section, by the title of the section */
  function toggle(title: string): HTMLElement {
    return screen.getByRole('button', { name: title });
  }

  /** @returns the folded content a toggle controls */
  function bodyOf(button: HTMLElement): HTMLElement {
    return document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement;
  }

  function renderFolding(props: Record<string, unknown> = {}) {
    useMessages('en');
    return render(SchemaForm, {
      schema: folding,
      category: 'x',
      kind: 'y',
      value: {},
      foldSections: true,
      ...props,
    });
  }

  it('draws no disclosure by default: every section is a plain heading over its fields', () => {
    useMessages('en');
    const { container } = render(SchemaForm, {
      schema: folding,
      category: 'x',
      kind: 'y',
      value: {},
    });
    expect(container.querySelector('.disclosure')).toBeNull();
    expect(screen.queryByRole('button', { name: 'alpha' })).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'alpha' })).toBeInTheDocument();
    expect(field('name')).toBeVisible();
  });

  it('folds each titled section at the top behind its heading, and leaves tables and nested sections as they are', () => {
    renderFolding();
    for (const title of ['alpha', 'beta']) {
      const heading = screen.getByRole('heading', { level: 2, name: title });
      expect(heading).toContainElement(toggle(title));
      expect(toggle(title)).toHaveAttribute('aria-expanded', 'false');
      expect(bodyOf(toggle(title))).not.toBeVisible();
    }
    // The table is no section: it is drawn open, with its own act.
    expect(screen.queryByRole('button', { name: 'rows' })).toBeNull();
    expect(screen.getByText('rows')).toBeVisible();
    // A nested section keeps its plain heading, below the folded one (which holds it folded: hence `hidden`).
    expect(
      screen.getByRole('heading', { level: 3, name: 'deep', hidden: true }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'deep', hidden: true })).toBeNull();
  });

  it('keeps each section a section named by its heading, at the same level and in the same order', () => {
    renderFolding();
    const sections = [...document.querySelectorAll('section[data-pointer]')];
    expect(sections.map((section) => (section as HTMLElement).dataset.pointer)).toEqual([
      '/alpha',
      '/alpha/deep',
      '/beta',
    ]);
    for (const section of sections) {
      const heading = document.getElementById(section.getAttribute('aria-labelledby') ?? '');
      expect(heading?.tagName).toBe(
        section.getAttribute('data-pointer') === '/alpha/deep' ? 'H3' : 'H2',
      );
      expect(section).toContainElement(heading);
    }
    expect(screen.getByRole('region', { name: 'alpha' })).toBe(sections[0]);
  });

  it('opens on the toggle, and keeps its state through a change of the value, also in another section', async () => {
    const { rerender } = renderFolding();
    await fireEvent.click(toggle('alpha'));
    expect(toggle('alpha')).toHaveAttribute('aria-expanded', 'true');
    expect(field('name')).toBeVisible();
    await fireEvent.click(toggle('beta'));
    await fireEvent.input(field('other'), { target: { value: 'x' } });
    expect(toggle('alpha')).toHaveAttribute('aria-expanded', 'true');
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'true');
    // A new value from the holder (a reload of the configuration) is the same form, not a new one.
    await rerender({ value: { alpha: { name: 'kept' } } });
    expect(toggle('alpha')).toHaveAttribute('aria-expanded', 'true');
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'true');
    expect((field('name') as HTMLInputElement).value).toBe('kept');
    await fireEvent.click(toggle('alpha'));
    await rerender({ value: { alpha: { name: 'again' } } });
    expect(toggle('alpha')).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens a section that shows an error by itself, and not the others', () => {
    renderFolding({ errors: [{ pointer: '/alpha/name', code: 'MAX_LENGTH' }] });
    expect(toggle('alpha')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('This text is too long.')).toBeVisible();
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens a section whose mandatory field is empty once the form says so', () => {
    renderFolding({ showMissing: true });
    expect(toggle('alpha')).toHaveAttribute('aria-expanded', 'true');
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens a section when an error appears in it, and does not reopen one the person folded again for the same error', async () => {
    const { rerender } = renderFolding();
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
    await rerender({ errors: [{ pointer: '/beta/other', code: 'MAX_LENGTH' }] });
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(toggle('beta'));
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
    // The same verdict again changes nothing for a section that was folded after it was read ...
    await rerender({ errors: [{ pointer: '/beta/other', code: 'MAX_LENGTH' }] });
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
    // ... a new error opens it again.
    await rerender({ errors: null });
    await rerender({ errors: [{ pointer: '/beta/other', code: 'MAX_LENGTH' }] });
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens a folded section again when a later verdict adds or changes an error while another one stays', async () => {
    const { rerender } = renderFolding();
    await rerender({ errors: [{ pointer: '/beta/other', code: 'MAX_LENGTH' }] });
    await fireEvent.click(toggle('beta'));
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
    // The first error stands and a second one comes with the next verdict: the section shows it.
    await rerender({
      errors: [
        { pointer: '/beta/other', code: 'MAX_LENGTH' },
        { pointer: '/beta/other', code: 'PATTERN' },
      ],
    });
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(toggle('beta'));
    // An error that changes its code is a new error as well.
    await rerender({ errors: [{ pointer: '/beta/other', code: 'REQUIRED' }] });
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens the sections around a field before it takes the focus, and the focus is the field, not the toggle', () => {
    const { component } = renderFolding();
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
    expect(component.focusField('/beta/other')).toBe(true);
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'true');
    expect(document.activeElement).toBe(field('other'));
    // The section itself leads to its first field, and the section holds no other.
    expect(component.focusField('/alpha')).toBe(true);
    expect(document.activeElement).toBe(field('name'));
  });

  it('folds the read form the same way', () => {
    renderFolding({ readonly: true, value: { beta: { other: 'seen' } } });
    expect(toggle('beta')).toHaveAttribute('aria-expanded', 'false');
    expect(bodyOf(toggle('beta'))).toHaveTextContent('seen');
  });

  it('does not fold a part that a heading above already names', () => {
    useMessages('en');
    const { container } = render(SchemaForm, {
      schema: {
        type: 'object',
        properties: { frame: { type: 'object', properties: { name: { type: 'string' } } } },
      },
      category: 'x',
      kind: 'y',
      value: {},
      untitled: true,
      foldSections: true,
    });
    expect(container.querySelector('.disclosure')).toBeNull();
  });
});

describe('SchemaForm: editing the kinds', () => {
  it('stores a text, and removes the property when the field is emptied', async () => {
    const { onchange } = await open('test-note');
    await fireEvent.input(field('Title'), { target: { value: 'Key rotation' } });
    expect(last(onchange)).toEqual({ title: 'Key rotation' });
    await fireEvent.input(field('Title'), { target: { value: '' } });
    expect(last(onchange)).toEqual({});
  });

  it('stores the member of an enum with its type, and shows its text', async () => {
    const { onchange } = await open('test-note');
    const status = field('Status') as HTMLSelectElement;
    expect([...status.options].map((option) => option.textContent)).toEqual([
      'Choose…',
      'Open',
      'Agreed',
      'Dropped',
    ]);
    await fireEvent.change(status, { target: { value: '1' } });
    expect(last(onchange)).toEqual({ status: 'agreed' });
    await fireEvent.change(status, { target: { value: '' } });
    expect(last(onchange)).toEqual({});
  });

  it('keeps the type of an enum of numbers and booleans', async () => {
    useMessages('en');
    const schema: JsonSchema = {
      type: 'object',
      properties: { n: { enum: [1, 2.5] }, b: { enum: [true, false] } },
    };
    const onchange = vi.fn();
    render(SchemaForm, { schema, category: 'x', kind: 'y', value: {}, onchange });
    await fireEvent.change(field('n'), { target: { value: '1' } });
    await fireEvent.change(field('b'), { target: { value: '0' } });
    expect(last(onchange)).toEqual({ n: 2.5, b: true });
  });

  it('shows a held value that is no member of the enum, and keeps it until another is chosen', async () => {
    const { onchange } = await open('form-validation', { severity: 'urgent' });
    const severity = field('Severity') as HTMLSelectElement;
    expect(severity.selectedOptions[0].textContent).toBe('urgent');
    await fireEvent.change(severity, { target: { value: '2' } });
    expect(last(onchange)).toEqual({ severity: 'high' });
  });

  it('stores a switch as a boolean and shows it on, off and in error', async () => {
    const { onchange } = await open('test-note');
    const pinned = screen.getByRole('switch', { name: 'Pinned' });
    expect(pinned).toHaveAttribute('aria-checked', 'false');
    await fireEvent.click(pinned);
    expect(last(onchange)).toEqual({ pinned: true });
    await fireEvent.click(screen.getByRole('switch', { name: 'Pinned' }));
    expect(last(onchange)).toEqual({ pinned: false });
  });

  it('stores a number as a number, parses an empty field as no property, and ignores what is no number', async () => {
    const { onchange } = await open('form-sections');
    const count = field('Count');
    expect(count).toHaveAttribute('type', 'number');
    expect(count).toHaveAttribute('step', '1');
    expect(field('Ratio')).toHaveAttribute('step', 'any');
    await fireEvent.input(count, { target: { value: '42' } });
    expect(last(onchange)).toMatchObject({ metrics: { count: 42 } });
    await fireEvent.input(field('Ratio'), { target: { value: '0.25' } });
    expect(last(onchange)).toMatchObject({ metrics: { count: 42, ratio: 0.25 } });
    await fireEvent.input(count, { target: { value: '' } });
    expect(last(onchange)).toEqual({ metrics: { ratio: 0.25 } });
  });

  it('stores a date and time in UTC to the second, and leaves an untouched value as it was', async () => {
    const { onchange } = await open('test-note', { ...MARKED_NOTE });
    const noted = field('Noted at') as HTMLInputElement;
    expect(noted).toHaveAttribute('type', 'datetime-local');
    expect(noted).toHaveAttribute('step', '1');
    // The held instant, 13:00 UTC, as the wall clock of whichever time zone the suite runs in (not only whole hours).
    const wall = new Date('2025-03-02T14:00:00+01:00');
    const pad = (n: number) => String(n).padStart(2, '0');
    expect(noted.value.slice(0, 16)).toBe(
      `2025-03-02T${pad(wall.getHours())}:${pad(wall.getMinutes())}`,
    );
    // Another field changes: the offset of the held value stays.
    await fireEvent.input(field('Title'), { target: { value: 'Changed' } });
    expect(last(onchange).noted).toBe('2025-03-02T14:00:00+01:00');
    // The same value typed again is no change.
    const before = onchange.mock.calls.length;
    await fireEvent.input(noted, { target: { value: noted.value } });
    expect(onchange.mock.calls.length).toBe(before);
    await fireEvent.input(noted, { target: { value: '2026-11-24T10:30:15' } });
    expect(last(onchange).noted).toBe(
      new Date(2026, 10, 24, 10, 30, 15).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    );
    // A half-typed entry reads as empty: it does not delete the value.
    const half = onchange.mock.calls.length;
    Object.defineProperty(noted, 'validity', { value: { badInput: true }, configurable: true });
    await fireEvent.input(noted, { target: { value: '' } });
    expect(onchange.mock.calls.length).toBe(half);
    Object.defineProperty(noted, 'validity', { value: { badInput: false }, configurable: true });
    await fireEvent.input(noted, { target: { value: '' } });
    expect(last(onchange).noted).toBeUndefined();
  });

  it('stores a date as it is typed, in its date-only mode', async () => {
    const { onchange } = await open('form-sections');
    const from = field('From');
    expect(from).toHaveAttribute('type', 'date');
    await fireEvent.input(from, { target: { value: '2026-12-01' } });
    expect(last(onchange)).toEqual({ metrics: { window: { from: '2026-12-01' } } });
  });

  it('shows a date that does not exist on the calendar as empty, with the text as it is stored', async () => {
    await open('form-validation', { closed: '2026-02-30' });
    const closed = field('Closed on') as HTMLInputElement;
    expect(closed.value).toBe('');
    expect(closed.closest('.field')).toHaveTextContent('Stored as');
    expect(closed.closest('.field')).toHaveTextContent('2026-02-30');
  });

  it('shows a held date that is no date as empty, with the text as it is stored', async () => {
    await open('form-validation', { opened: 'yesterday' });
    const opened = field('Opened at') as HTMLInputElement;
    expect(opened.value).toBe('');
    expect(opened.closest('.field')).toHaveTextContent('Stored as');
    expect(opened.closest('.field')).toHaveTextContent('yesterday');
  });
});

describe('SchemaForm: the time zone of the date-and-time fields is said once (AUN-WEB-4, Values)', () => {
  const ZONE = 'A date with a time is shown and entered in the time zone Europe/Berlin.';
  const instant = { type: 'string', format: 'date-time' } as const;
  /** A table whose row holds a date and time. */
  const STEPS: JsonSchema = {
    type: 'array',
    items: { type: 'object', properties: { what: { type: 'string' }, at: instant } },
  };
  /** Two date-and-time fields, one of them in a section, a date, and the table. */
  const TIMES: JsonSchema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      aware: instant,
      day: { type: 'string', format: 'date' },
      window: { type: 'object', properties: { from: instant, note: { type: 'string' } } },
      steps: STEPS,
    },
  };

  /** @returns the form of a schema with the web app's texts */
  function draw(schema: JsonSchema, props: Record<string, unknown> = {}) {
    useMessages('en');
    return render(SchemaForm, { schema, category: 'times', kind: 'times', value: {}, ...props });
  }

  /** @returns the ids a control names as its description */
  function describedBy(control: HTMLElement): string[] {
    return (control.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  }

  it('says the sentence once, above the first field, and every date-and-time field refers to it', () => {
    const { container } = draw(TIMES);
    const notes = screen.getAllByText(ZONE);
    expect(notes).toHaveLength(1);
    const note = notes[0];
    expect(note.id).not.toBe('');
    // Above the first field: the first thing in the fields of the form.
    expect(container.querySelector('.schema-form__fields')?.firstElementChild).toBe(note);
    expect(describedBy(screen.getByLabelText('aware'))).toContain(note.id);
    expect(describedBy(screen.getByLabelText('from'))).toContain(note.id);
    // A date is not converted, and a text field has nothing to do with the zone.
    expect(describedBy(screen.getByLabelText('day'))).not.toContain(note.id);
    expect(describedBy(screen.getByLabelText('title'))).not.toContain(note.id);
  });

  it('says nothing in a form without a date-and-time field, in one that is read, and for one the server owns', () => {
    const { unmount } = draw({
      type: 'object',
      properties: { title: { type: 'string' }, day: { type: 'string', format: 'date' } },
    });
    expect(screen.queryByText(ZONE)).toBeNull();
    unmount();

    const read = draw(TIMES, { readonly: true, value: { aware: '2027-03-27T09:00:00Z' } });
    expect(screen.queryByText(ZONE)).toBeNull();
    read.unmount();

    draw(
      { type: 'object', properties: { stamped: { ...instant, readOnly: true } } },
      { value: { stamped: '2027-03-27T09:00:00Z' } },
    );
    expect(screen.queryByText(ZONE)).toBeNull();
  });

  it('says it once in the row editor of a row with a date and time, whose field refers to that line', async () => {
    draw({ type: 'object', properties: { steps: STEPS } });
    // The page holds no date-and-time control: the field stands in the row editor.
    expect(screen.queryByText(ZONE)).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Add row: steps' }));
    const dialog = await screen.findByRole('dialog', { name: 'steps: new row' });
    const notes = screen.getAllByText(ZONE);
    expect(notes).toHaveLength(1);
    expect(dialog).toContainElement(notes[0]);
    expect(dialog.querySelector('.editor__fields')?.firstElementChild).toBe(notes[0]);
    expect(describedBy(screen.getByLabelText('at'))).toContain(notes[0].id);
  });

  it('keeps a line of its own for the row editor over a form that has one', async () => {
    draw(TIMES);
    await fireEvent.click(screen.getByRole('button', { name: 'Add row: steps' }));
    const dialog = await screen.findByRole('dialog', { name: 'steps: new row' });
    const notes = screen.getAllByText(ZONE);
    expect(notes).toHaveLength(2);
    const [ofForm, ofRow] = notes;
    expect(dialog).not.toContainElement(ofForm);
    expect(dialog).toContainElement(ofRow);
    expect(ofRow.id).not.toBe(ofForm.id);
    expect(describedBy(screen.getByLabelText('at'))).toContain(ofRow.id);
    expect(describedBy(screen.getByLabelText('at'))).not.toContain(ofForm.id);
    expect(describedBy(screen.getByLabelText('aware'))).toContain(ofForm.id);
  });
});

describe('SchemaForm: the state it reports', () => {
  it('lists the empty mandatory fields and no error for them', async () => {
    const { onchange } = await open('test-note');
    await fireEvent.input(field('Title'), { target: { value: 'x' } });
    expect(lastState(onchange)).toEqual({ errors: [], missing: ['/noted', '/status'] });
    expect(screen.queryByText(/Fill in this field before/)).toBeNull();
  });

  it('says which mandatory fields are empty when asked to', async () => {
    await open('test-note', { title: 'x' }, { showMissing: true });
    expect(field('Noted at').closest('.field')).toHaveTextContent(
      'Fill in this field before you go on.',
    );
    expect(field('Title').closest('.field')).not.toHaveTextContent('Fill in this field before');
  });

  it('gives a table the width of the form only where the form asks, and a field of text never', async () => {
    await open('test-note');
    expect(document.querySelector('.field--wide')).toBeNull();
    cleanup();
    await open('test-note', {}, { wide: true });
    const wide = [...document.querySelectorAll('.field--wide')];
    expect(wide.length).toBeGreaterThan(0);
    expect(wide.every((holder) => holder.querySelector('table, .table') !== null)).toBe(true);
  });

  it('leads a field of a row to the first act of that row', async () => {
    const { component } = await open('test-note', {
      actions: [{ what: 'first' }, { what: 'second' }],
    });
    expect(component.focusField('/actions/1/what')).toBe(true);
    expect(document.activeElement?.tagName).toBe('BUTTON');
    expect(document.activeElement?.closest('tr')).toHaveAttribute('data-row', '1');
  });

  it('shows each new verdict of the server whole again, after a change took one of its errors away', async () => {
    const verdict = () => [{ pointer: '/title', code: 'MAX_LENGTH' }];
    const { rerender } = await open('test-note', { ...CLEAN_NOTE }, { errors: verdict() });
    const titleError = () =>
      field('Title').closest('.field')?.querySelector('.field__error')?.textContent ?? '';
    expect(titleError()).toBe('This text is too long.');
    await fireEvent.input(field('Title'), { target: { value: 'Shorter' } });
    expect(titleError()).toBe('');
    await rerender({ errors: verdict() });
    expect(titleError()).toBe('This text is too long.');
    await rerender({ errors: null });
    expect(titleError()).toBe('');
  });

  it('moves the focus to a field, or to the nearest field that has a control', async () => {
    const { component } = await open('test-note');
    expect(component.focusField('/summary')).toBe(true);
    expect(document.activeElement).toBe(field('Summary'));
    expect(component.focusField('/actions/1/what')).toBe(true);
    expect(document.activeElement?.closest('[data-pointer="/actions"]')).not.toBeNull();
    expect(component.focusField('/nowhere')).toBe(false);
    expect(component.focusField('')).toBe(false);
  });
});

describe('SchemaForm: when the errors of the browser show (AUN-WEB-4, Validation)', () => {
  /** @returns the error text under the field of a label */
  function errorOf(label: string): string {
    return field(label).closest('.field')?.querySelector('.field__error')?.textContent ?? '';
  }

  it('shows no error while the person types, then after the field is left, and follows every input from then on', async () => {
    await open('form-validation');
    await fireEvent.input(field('Title'), { target: { value: 'No' } });
    expect(errorOf('Title')).toBe('');
    await fireEvent.focusOut(field('Title'));
    expect(errorOf('Title')).toBe('This text is too short.');
    // No second leave: the next input that makes the value right takes the error away at once, and the next wrong one brings it back.
    await fireEvent.input(field('Title'), { target: { value: 'A title' } });
    expect(errorOf('Title')).toBe('');
    await fireEvent.input(field('Title'), { target: { value: 'No' } });
    expect(errorOf('Title')).toBe('This text is too short.');
  });

  it('does not count a move of the focus within the field as leaving it', async () => {
    await open('form-validation');
    await fireEvent.input(field('Title'), { target: { value: 'No' } });
    await fireEvent.focusOut(field('Title'), { relatedTarget: field('Title') });
    expect(errorOf('Title')).toBe('');
    await fireEvent.focusOut(field('Title'), { relatedTarget: field('Code') });
    expect(errorOf('Title')).toBe('This text is too short.');
  });

  it('shows only the errors of the field that was left', async () => {
    await open('form-validation', { ...BROKEN_VALIDATION });
    await fireEvent.focusOut(field('Title'));
    expect(errorOf('Title')).toBe('This text is too short.');
    expect(errorOf('Code')).toBe('');
    expect(errorOf('Score')).toBe('');
  });

  it('shows every error of the browser at once when a transition was refused, without any leave', async () => {
    await open('form-validation', { ...BROKEN_VALIDATION }, { showMissing: true });
    expect(errorOf('Title')).toBe('This text is too short.');
    expect(errorOf('Code')).toBe('This does not have the expected form.');
    expect(errorOf('Score')).toBe('This number is too large.');
  });

  it('reports with a change only the errors it shows', async () => {
    const { onchange } = await open('form-validation');
    await fireEvent.input(field('Title'), { target: { value: 'No' } });
    expect(lastState(onchange).errors).toEqual([]);
    await fireEvent.focusOut(field('Title'));
    await fireEvent.input(field('Title'), { target: { value: 'Nn' } });
    const errors = lastState(onchange).errors as { pointer: string }[];
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((error) => error.pointer === '/title')).toBe(true);
  });

  it('reports the error a leave shows, with the value it already reported, before any further input', async () => {
    const { onchange } = await open('form-validation');
    await fireEvent.input(field('Title'), { target: { value: 'No' } });
    const typed = onchange.mock.calls.length;
    expect(lastState(onchange).errors).toEqual([]);
    await fireEvent.focusOut(field('Title'));
    expect(onchange.mock.calls).toHaveLength(typed + 1);
    expect(last(onchange)).toEqual({ title: 'No' });
    expect(lastState(onchange).errors).toEqual([
      expect.objectContaining({ pointer: '/title', code: 'MIN_LENGTH' }),
    ]);
  });

  it('reports nothing when leaving shows no new error', async () => {
    const { onchange } = await open('form-validation');
    await fireEvent.input(field('Title'), { target: { value: 'A title' } });
    const typed = onchange.mock.calls.length;
    await fireEvent.focusOut(field('Title'));
    await fireEvent.focusOut(field('Code'));
    expect(onchange.mock.calls).toHaveLength(typed);
  });

  it('reports nothing for a leave once a refused transition shows every error already', async () => {
    const { onchange } = await open(
      'form-validation',
      { ...BROKEN_VALIDATION },
      { showMissing: true },
    );
    await fireEvent.focusOut(field('Title'));
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('SchemaForm: the texts of a draft', () => {
  const TYPED = {
    'category.test-note.note.field.title': 'Headline',
    'category.test-note.note.field.status': 'Stage',
    'category.test-note.note.field.status.option.open': 'Still open',
    'category.test-note.note.field.actions': 'To do',
    'category.test-note.note.field.actions.what': 'Task',
  };

  it('takes its labels, options and table from the messages it is given, and not from the catalogue', async () => {
    await open('test-note', {}, { messages: TYPED });
    expect(field('Headline')).toBeInTheDocument();
    expect(field('Stage')).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Title/)).toBeNull();
    // A text the draft does not have shows the name of the property, on purpose, even where the catalogue has one.
    expect(field('noted')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Still open' })).toBeInTheDocument();
    expect(screen.getByText('To do')).toBeInTheDocument();
  });

  it('reads the options of a read-only form from them too', async () => {
    await open('test-note', { status: 'open' }, { messages: TYPED, readonly: true });
    expect(screen.getAllByText('Still open').length).toBeGreaterThan(0);
  });

  it('gives the row editor of a table the same texts', async () => {
    await open('test-note', { actions: [{ what: 'Rotate the keys' }] }, { messages: TYPED });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of To do' }));
    expect(screen.getByLabelText(/^Task/)).toBeInTheDocument();
  });
});

describe('SchemaForm: the label of a kept enum comes from the server (AUN-WEB-4, Choices by Their Source)', () => {
  const SCHEMA: JsonSchema = {
    type: 'object',
    properties: {
      status: { enum: ['open', 'agreed', 'dropped'] },
      steps: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            what: { type: 'string' },
            weight: { enum: ['light', 'heavy'] },
            sorts: { type: 'array', items: { enum: ['light', 'heavy'] } },
          },
        },
      },
      marks: { type: 'array', items: { enum: ['light', 'heavy'] }, uniqueItems: true },
    },
  };
  // What the server serves for the form: a label that is not the catalogue's, one in German only, none for `dropped`.
  const ANSWER: LabelsAnswer = {
    labels: {
      'note.status': [
        { id: 'open', name: { en: 'Served open', de: 'Offen laut Server' } },
        { id: 'agreed', name: { de: 'Vereinbart' } },
      ],
      'note.steps.weight': [{ id: 'heavy', name: { en: 'Served heavy' } }],
      'note.steps.sorts': [{ id: 'light', name: { en: 'Served sort' } }],
      'note.marks': [{ id: 'light', name: { en: 'Served light' } }],
    },
  };
  const draw = (props: Record<string, unknown> = {}) => {
    useMessages('en');
    return render(SchemaForm, {
      schema: SCHEMA,
      category: 'test-note',
      kind: 'note',
      labels: fieldLabels(ANSWER, 'note'),
      value: {},
      ...props,
    });
  };
  const options = (label: string) =>
    [...(field(label) as HTMLSelectElement).options].map((option) => option.textContent);

  it('offers the served label, the catalogue text where the server serves none, in the user language', () => {
    draw();
    // `Dropped` is the text of the mock's catalogue for the value: the server names no label for it.
    expect(options('Status')).toEqual(['Choose…', 'Served open', 'Vereinbart', 'Dropped']);
    cleanup();
    currentLocale.set('de');
    try {
      draw();
      expect(options('Status').slice(1, 3)).toEqual(['Offen laut Server', 'Vereinbart']);
    } finally {
      currentLocale.set('en');
    }
  });

  it('shows the raw member only when the server serves no label and the catalogue has no text', () => {
    draw({ kind: 'unknown', labels: fieldLabels(ANSWER, 'unknown') });
    expect(options('status')).toEqual(['Choose…', 'open', 'agreed', 'dropped']);
  });

  it('shows the catalogue text without served labels, as a form of a custom category does', () => {
    draw({ labels: undefined });
    expect(options('Status')).toEqual(['Choose…', 'Open', 'Agreed', 'Dropped']);
  });

  it('reads the served label in a read-only form, for one value and for a list of values', () => {
    draw({
      readonly: true,
      value: {
        status: 'open',
        marks: ['light', 'heavy'],
        steps: [{ what: 'Rotate the keys', weight: 'heavy', sorts: ['light', 'heavy'] }],
      },
    });
    expect(screen.getByText('Served open')).toBeInTheDocument();
    expect(screen.queryByText('Open')).toBeNull();
    // A list of values is a table of one column; a list inside a row is one line.
    const marks = document.querySelector('[data-pointer="/marks"]') as HTMLElement;
    expect([...marks.querySelectorAll('td')].map((cell) => cell.textContent?.trim())).toEqual([
      'Served light',
      'heavy',
    ]);
    expect(screen.getByText('Served heavy')).toBeInTheDocument();
    expect(screen.getByText('Served sort and heavy')).toBeInTheDocument();
  });

  it('gives the row editor of a table the served labels of its columns', async () => {
    draw({ value: { steps: [{ what: 'Rotate the keys', weight: 'heavy' }] } });
    await fireEvent.click(screen.getByRole('button', { name: /^Edit row 1 of/ }));
    expect(options('weight')).toEqual(['Choose…', 'light', 'Served heavy']);
  });

  it('takes labels that are served after the form was drawn', async () => {
    const view = draw({ labels: fieldLabels(null, 'note') });
    expect(options('Status')).toEqual(['Choose…', 'Open', 'Agreed', 'Dropped']);
    await view.rerender({ labels: fieldLabels(ANSWER, 'note') });
    expect(options('Status')).toEqual(['Choose…', 'Served open', 'Vereinbart', 'Dropped']);
  });
});

/**
 * The property paths of a schema, as the form kit names their labels: a section adds its name, the rows of a table take
 * the name of the table.
 *
 * @param schema a schema or subschema
 * @param root the schema of the file, for `$ref`
 * @param path the names from the root down to the schema
 * @returns every path below the schema
 */
function propertyPaths(schema: JsonSchema, root: JsonSchema, path: string[] = []): string[][] {
  const resolved = resolveRef(schema, root);
  const rows = resolved.items;
  if (isObject(rows)) return propertyPaths(rows as JsonSchema, root, path);
  return propertiesOf(resolved).flatMap(([name, sub]) => [
    [...path, name],
    ...propertyPaths(sub, root, [...path, name]),
  ]);
}

describe('SchemaForm: the labels of the configuration (AUN-WEB-4, Labels and Texts)', () => {
  it('has a label for every property of the schema of audit-notary.yaml, in English and in German', async () => {
    const kit = useProfile('config-admin');
    const { schema } = await kit.client.getConfiguration();
    const paths = propertyPaths(schema, schema);
    expect(paths).toContainEqual(['categories', 'off']);
    for (const lang of ['en', 'de'] as const) {
      const messages = loadMessages(lang);
      const missing = paths
        .map((path) => messageKey(CONFIGURATION_CATEGORY, CONFIGURATION_KIND, path))
        .filter((key) => !Object.hasOwn(messages, key));
      expect(missing, `labels missing in messages_${lang}.properties`).toEqual([]);
    }
  });
});
