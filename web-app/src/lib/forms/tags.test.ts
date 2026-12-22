import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogTag } from '../api/types';
import { currentLocale } from '../i18n';
import { mockMessages } from '../test/scenarioFetch';
import { errorKeyOf } from './fieldErrors';
import { last } from './formHarness';
import type { JsonObject } from './schema';
import SchemaForm from './SchemaForm.svelte';
import { useMessages, useProfile, withTagBlocks } from './testkit';

afterEach(() => {
  vi.unstubAllGlobals();
  currentLocale.set('en');
  useMessages('en');
});

/** The tags of a test-note apply to documents, several per document, as the workshop declares the topics. */
const TOPICS_MANY: CatalogTag = { appliesTo: ['documents'], cardinality: 'many' };

/**
 * Opens the form of a test-note over the workshop, with the tag blocks of some catalogs replaced.
 *
 * @param value the value to edit
 * @param options the tag blocks to replace, and more properties of the form
 * @returns the change spy
 */
async function openNote(
  value: JsonObject = {},
  options: { blocks?: Record<string, CatalogTag | null>; props?: Record<string, unknown> } = {},
): Promise<{ onchange: ReturnType<typeof vi.fn> }> {
  const kit = useProfile();
  const { id: kind, schema } = (await kit.client.getCategorySchema('test-note')).kinds[0];
  useMessages('en');
  const onchange = vi.fn();
  render(SchemaForm, {
    schema,
    category: 'test-note',
    kind,
    value,
    services: withTagBlocks(kit.services, options.blocks ?? {}),
    onchange,
    ...options.props,
  });
  return { onchange };
}

/**
 * @param name the start of the label
 * @returns the input of the tag field
 */
function tagInput(name: string): HTMLElement {
  // eslint-disable-next-line security/detect-non-literal-regexp -- a label of a test
  return screen.getByRole('combobox', { name: new RegExp(`^${name}`) });
}

/** @returns the frame of the field that holds the input */
function frameOf(input: HTMLElement): HTMLElement {
  return input.closest('.field') as HTMLElement;
}

/** Opens the list of a combobox without typing, as Alt+Down does. */
async function openList(input: HTMLElement): Promise<void> {
  await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
}

/** @returns the labels of the options the combobox offers now; none while its list is closed or empty */
function offered(input: HTMLElement): string[] {
  const list = document.getElementById(input.getAttribute('aria-controls') ?? '') as HTMLElement;
  if (list.hidden) return [];
  return [...list.querySelectorAll('.combobox__option-label')].map(
    (label) => label.textContent?.trim() ?? '',
  );
}

/** @returns the option of the open list whose label is the text */
function option(input: HTMLElement, label: string): HTMLElement {
  const list = document.getElementById(input.getAttribute('aria-controls') ?? '') as HTMLElement;
  const found = [...list.querySelectorAll<HTMLElement>('[role="option"]')].find(
    (candidate) => candidate.querySelector('.combobox__option-label')?.textContent?.trim() === label,
  );
  if (!found) throw new Error(`no option ${label}`);
  return found;
}

describe('the tag field of a list of tags (AUN-WEB-12, rule 2 of AUN-WEB-4)', () => {
  it('offers the tags that are not retired in the declared order, and adds the chosen one to the list', async () => {
    const { onchange } = await openNote();
    const tags = tagInput('Tags');
    await openList(tags);
    await waitFor(() =>
      expect(offered(tags)).toEqual(['Key management', 'Retention', 'Suppliers']),
    );
    await fireEvent.click(option(tags, 'Retention'));
    expect(last(onchange)).toEqual({ tags: ['topic:retention'] });
    expect(await screen.findByRole('button', { name: 'Remove Retention' })).toBeInTheDocument();
    // A held tag is not offered a second time.
    await openList(tags);
    await waitFor(() => expect(offered(tags)).toEqual(['Key management', 'Suppliers']));
    await fireEvent.click(option(tags, 'Suppliers'));
    expect(last(onchange)).toEqual({ tags: ['topic:retention', 'topic:supplier'] });
  });

  it('narrows the offered tags by the typed text', async () => {
    await openNote();
    const tags = tagInput('Tags');
    await openList(tags);
    await waitFor(() => expect(offered(tags)).toHaveLength(3));
    await fireEvent.input(tags, { target: { value: 'ret' } });
    await waitFor(() => expect(offered(tags)).toEqual(['Retention']));
  });

  it('removes a tag by its chip, and holds nothing once the last is removed', async () => {
    const { onchange } = await openNote({ tags: ['topic:retention', 'topic:key-management'] });
    await fireEvent.click(await screen.findByRole('button', { name: 'Remove Retention' }));
    expect(last(onchange)).toEqual({ tags: ['topic:key-management'] });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Key management' }));
    expect(last(onchange)).toEqual({});
  });

  it('holds a retired tag with its name and the mark retired, and never offers it again', async () => {
    const { onchange } = await openNote({ tags: ['topic:paper-archive'] });
    const tags = tagInput('Tags');
    expect(await screen.findByRole('button', { name: 'Remove Paper archive' })).toBeInTheDocument();
    const frame = frameOf(tags);
    expect(within(frame).getByText('Retired')).toBeInTheDocument();
    expect(
      within(frame).getByText('A retired tag stays on the document but cannot be set again.'),
    ).toBeInTheDocument();
    // The note is part of the field's description.
    expect(tags).toHaveAccessibleDescription(/cannot be set again/);
    await openList(tags);
    await waitFor(() =>
      expect(offered(tags)).toEqual(['Key management', 'Retention', 'Suppliers']),
    );
    // Nothing is changed by holding it.
    expect(onchange).not.toHaveBeenCalled();
  });

  it('shows a held tag that names no entry, or one of another catalog, as the reference itself, marked not found', async () => {
    await openNote({ tags: ['topic:gone', 'company:google', 'topic:retention'] });
    // The known tag is named once the catalog is read; the other two keep their references.
    const known = await screen.findByRole('button', { name: 'Remove Retention' });
    const gone = screen.getByRole('button', { name: 'Remove topic:gone' });
    const foreign = screen.getByRole('button', { name: 'Remove company:google' });
    // The two that name no entry of the field's catalog carry the mark the read-only view gives them; the known one none.
    const chipOf = (button: HTMLElement): HTMLElement => button.closest('.combobox__held') as HTMLElement;
    expect(within(chipOf(gone)).getByText('Not found')).toBeInTheDocument();
    expect(within(chipOf(foreign)).getByText('Not found')).toBeInTheDocument();
    expect(within(chipOf(known)).queryByText('Not found')).toBeNull();
    expect(within(frameOf(tagInput('Tags'))).getAllByText('Not found')).toHaveLength(2);
  });

  it('holds at most one tag for a catalog whose tags are one per document', async () => {
    const one: CatalogTag = { appliesTo: ['documents'], cardinality: 'one' };
    const { onchange } = await openNote({}, { blocks: { topic: one } });
    const tags = tagInput('Tags');
    await openList(tags);
    await waitFor(() => expect(offered(tags)).toHaveLength(3));
    await fireEvent.click(option(tags, 'Retention'));
    expect(last(onchange)).toEqual({ tags: ['topic:retention'] });
    // With its one tag held the field offers nothing more.
    await openList(tags);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(offered(tags)).toEqual([]);
    // Scoped to the tag field's own list: the form holds other fields whose lists have options.
    const list = document.getElementById(tags.getAttribute('aria-controls') ?? '') as HTMLElement;
    expect(within(list).queryByRole('option')).toBeNull();
  });

  it('offers further tags for a catalog of several tags per document', async () => {
    await openNote({ tags: ['topic:retention'] }, { blocks: { topic: TOPICS_MANY } });
    const tags = tagInput('Tags');
    await openList(tags);
    await waitFor(() => expect(offered(tags)).toEqual(['Key management', 'Suppliers']));
  });

  it('offers nothing for a catalog whose tags do not apply to documents, and says so', async () => {
    await openNote(
      { tags: ['topic:retention'] },
      { blocks: { topic: { appliesTo: ['persons'], cardinality: 'many' } } },
    );
    const tags = tagInput('Tags');
    expect(
      await within(frameOf(tags)).findByText(
        'The tags of this catalog do not apply to documents, so the field offers none.',
      ),
    ).toBeInTheDocument();
    await openList(tags);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(offered(tags)).toEqual([]);
    // The held tag stays, and can still be removed.
    expect(screen.getByRole('button', { name: 'Remove Retention' })).toBeInTheDocument();
  });

  it('shows a tag held twice once, and keeps the stored value until the person changes the field', async () => {
    const { onchange } = await openNote({ tags: ['topic:retention', 'topic:retention'] });
    const chips = await screen.findAllByRole('button', { name: 'Remove Retention' });
    expect(chips).toHaveLength(1);
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.click(chips[0]);
    expect(last(onchange)).toEqual({});
  });

  it('offers nothing before the tag block answers, and the tags once it has', async () => {
    const kit = useProfile();
    const { id: kind, schema } = (await kit.client.getCategorySchema('test-note')).kinds[0];
    useMessages('en');
    let answer: (block: CatalogTag | null) => void = () => undefined;
    const pending = new Promise<CatalogTag | null>((resolve) => {
      answer = resolve;
    });
    render(SchemaForm, {
      schema,
      category: 'test-note',
      kind,
      value: { tags: ['topic:retention'] },
      services: {
        ...kit.services,
        tagBlock: async () => ({ state: 'found', value: await pending }),
      },
    });
    const tags = tagInput('Tags');
    // The entries are read, but what the tags apply to and how many are held is not known yet.
    await openList(tags);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(offered(tags)).toEqual([]);
    answer(TOPICS_MANY);
    await waitFor(() => expect(offered(tags)).toEqual(['Key management', 'Suppliers']));
  });

  it('offers nothing and says so when the tag block could not be read', async () => {
    const kit = useProfile();
    const { id: kind, schema } = (await kit.client.getCategorySchema('test-note')).kinds[0];
    useMessages('en');
    render(SchemaForm, {
      schema,
      category: 'test-note',
      kind,
      value: { tags: ['topic:retention'] },
      services: { ...kit.services, tagBlock: () => Promise.resolve({ state: 'failed' }) },
    });
    const tags = tagInput('Tags');
    expect(
      await within(frameOf(tags)).findByText('The list could not be loaded.'),
    ).toBeInTheDocument();
    await openList(tags);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(offered(tags)).toEqual([]);
    expect(screen.getByRole('button', { name: 'Remove Retention' })).toBeInTheDocument();
  });

  it('says that a list that could not be read could not be read, and keeps the held tag', async () => {
    const kit = useProfile();
    const { id: kind, schema } = (await kit.client.getCategorySchema('test-note')).kinds[0];
    useMessages('en');
    vi.spyOn(kit.client, 'getCatalog').mockRejectedValue(new Error('down'));
    render(SchemaForm, {
      schema,
      category: 'test-note',
      kind,
      value: { tags: ['topic:retention'] },
      services: kit.services,
    });
    const frame = frameOf(tagInput('Tags'));
    expect(await within(frame).findByText('The list could not be loaded.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Remove / })).toBeInTheDocument();
  });
});

describe('the tag field of one tag', () => {
  it('holds one tag by its name, and replaces it by the chosen one', async () => {
    const { onchange } = await openNote({ company: 'company:google' });
    const company = tagInput('Company');
    expect(await screen.findByRole('button', { name: 'Remove Google' })).toBeInTheDocument();
    await openList(company);
    await waitFor(() => expect(offered(company)).toEqual(['GIP', 'Amazon']));
    await fireEvent.click(option(company, 'GIP'));
    expect(last(onchange)).toEqual({ company: 'company:gip' });
  });

  it('holds nothing once its tag is removed', async () => {
    const { onchange } = await openNote({ company: 'company:google' });
    await fireEvent.click(await screen.findByRole('button', { name: 'Remove Google' }));
    expect(last(onchange)).toEqual({});
  });
});

describe('the refusals of a tag at the tag field', () => {
  /** The four codes the server refuses a tag with (rest-api.adoc), at the field or at one of its tags. */
  const REFUSALS: { code: string; pointer: string }[] = [
    { code: 'REFERENCE_NOT_FOUND', pointer: '/tags/0' },
    { code: 'TAG_NOT_APPLICABLE', pointer: '/tags' },
    { code: 'MAX_ITEMS', pointer: '/tags' },
    { code: 'TAG_RETIRED', pointer: '/tags/0' },
  ];

  for (const lang of ['en', 'de'] as const) {
    for (const { code, pointer } of REFUSALS) {
      it(`shows ${code} at ${pointer} with its own text at the field, in ${lang}`, async () => {
        const words = mockMessages(lang);
        // The text the tag field of a document words: its own key where it has one, else the general one of the code.
        const own = `form.tag.error.${code.toLowerCase().replaceAll('_', '-')}`;
        const key = Object.hasOwn(words, own) ? own : errorKeyOf(code);
        expect(Object.hasOwn(words, key)).toBe(true);
        // Not the text the directory shows for a person.
        if (Object.hasOwn(words, own)) expect(words[own]).not.toBe(words[errorKeyOf(code)]);
        await openNote(
          { tags: ['topic:paper-archive', 'topic:retention'] },
          { props: { errors: [{ pointer, code }] } },
        );
        currentLocale.set(lang);
        useMessages(lang);
        const tags = tagInput('Tags');
        const frame = frameOf(tags);
        await waitFor(() =>
          expect(frame.querySelector('.frame__error')?.textContent).toBe(words[key]),
        );
        expect(tags).toHaveAttribute('aria-invalid', 'true');
        expect(tags).toHaveAccessibleDescription(expect.stringContaining(words[key]));
      });
    }
  }

  it('words the refusals of a tag in German with the word Tag', () => {
    const de = mockMessages('de');
    expect(de['form.tag.error.tag-retired']).toMatch(/\bTag\b/);
    expect(de['form.tag.error.tag-not-applicable']).toMatch(/\bTags\b/);
    expect(de['form.tag.retired']).toMatch(/\bTag\b/);
    expect(de['form.tag.nothing']).toMatch(/\bTag\b/);
  });
});
