import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import type { TagCatalog } from '../../catalogs/tags';
import TagsEditor from './TagsEditor.svelte';

/** The tag catalogs of the persons: one company per person, several skills. */
const CATALOGS: TagCatalog[] = [
  {
    catalog: {
      id: 'company',
      descriptor: { name: { en: 'Companies', de: 'Unternehmen' } },
      readOnly: false,
      source: 'application',
      tailoredIn: null,
      tag: { appliesTo: ['persons'], cardinality: 'one' },
    },
    entries: [{ id: 'gip', name: 'GIP' }],
  },
  {
    catalog: {
      id: 'skill',
      descriptor: { name: { en: 'Skills', de: 'Fähigkeiten' } },
      readOnly: false,
      source: 'application',
      tailoredIn: null,
      tag: { appliesTo: ['persons'], cardinality: 'many' },
    },
    entries: [
      { id: 'secure-coding', name: 'Secure coding' },
      { id: 'threat-modelling', name: 'Threat modelling' },
    ],
  },
];

describe('the tags editor of a person entry', () => {
  it('shows a tag the entry lists twice once: the combobox keys its chips by the tag', () => {
    render(TagsEditor, {
      catalogs: CATALOGS,
      tags: ['skill:secure-coding', 'skill:threat-modelling', 'skill:secure-coding'],
      testId: 'tags',
    });
    expect(screen.getAllByRole('button', { name: 'Remove Secure coding' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Remove Threat modelling' })).toHaveLength(1);
  });

  it('shows a tag of a catalog of one tag that is listed twice as the one tag it is', () => {
    render(TagsEditor, {
      catalogs: CATALOGS,
      tags: ['company:gip', 'company:gip'],
      testId: 'tags',
    });
    // One tag of a catalog of cardinality `one`: the field holds one value, not a list with a refusal to clear.
    expect(screen.getByTestId('tags-company')).not.toHaveAttribute('aria-multiselectable');
    expect(screen.getAllByRole('button', { name: 'Remove GIP' })).toHaveLength(1);
  });

  it('keeps the list without a repeat once the person changes a field', async () => {
    // The list the editor is bound to: what it hands on is what the save sends.
    let held = ['skill:secure-coding', 'company:gip', 'skill:secure-coding', 'company:gip'];
    const view = render(TagsEditor, {
      catalogs: CATALOGS,
      get tags() {
        return held;
      },
      set tags(next: string[]) {
        held = next;
      },
      testId: 'tags',
    });
    await fireEvent.input(screen.getByTestId('tags-skill'), { target: { value: 'threat' } });
    await fireEvent.click(await screen.findByRole('option', { name: /Threat modelling/ }));
    expect(held).toEqual(['company:gip', 'skill:secure-coding', 'skill:threat-modelling']);
    expect(screen.getAllByRole('button', { name: 'Remove Secure coding' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Remove Threat modelling' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Remove GIP' })).toHaveLength(1);
    view.unmount();
  });
});
