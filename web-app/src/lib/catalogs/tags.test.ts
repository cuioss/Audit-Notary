import { describe, expect, it } from 'vitest';
import type { CatalogEntry, DeclaredCatalog } from '../api/types';
import type { DeclaredCatalogs } from './catalogs';
import {
  appliesTo,
  DOCUMENTS,
  filterTagOptions,
  heldTag,
  heldValues,
  offeredTags,
  tagBlockOf,
  tagCatalogsFor,
  tagOptions,
} from './tags';

/**
 * @param id the catalog id
 * @param name the name in both languages
 * @param tag the tag block, or none for a catalog that tags nothing
 * @returns a declared catalog
 */
function catalog(
  id: string,
  name: { en: string; de: string },
  tag: DeclaredCatalog['tag'] = null,
): DeclaredCatalog {
  return { id, descriptor: { name }, readOnly: false, source: 'application', tailoredIn: null, tag };
}

/** The topics as a declared catalog: tags of documents, several per document. */
const TOPIC_CATALOG = catalog(
  'topic',
  { en: 'Topics', de: 'Themen' },
  { appliesTo: [DOCUMENTS], cardinality: 'many' },
);

/** The declared list: teams tag nothing, companies tag persons and documents, topics documents, badges persons. */
const READ: DeclaredCatalogs = {
  state: 'read',
  catalogs: [
    catalog('team', { en: 'Teams', de: 'Teams' }),
    catalog(
      'company',
      { en: 'Companies', de: 'Unternehmen' },
      { appliesTo: ['persons', DOCUMENTS], cardinality: 'one' },
    ),
    TOPIC_CATALOG,
    catalog(
      'badge',
      { en: 'Badges', de: 'Abzeichen' },
      { appliesTo: ['persons'], cardinality: 'many' },
    ),
  ],
};

/** The topics in their declared order, which is not the order of the ids; one retired. */
const TOPICS: CatalogEntry[] = [
  { id: 'retention', name: { en: 'Retention', de: 'Aufbewahrung' } },
  { id: 'archive', name: { en: 'Paper archive', de: 'Papierarchiv' }, retired: true },
  { id: 'key-management', name: { en: 'Key management', de: 'Schlüsselverwaltung' } },
];

const COMPANIES: CatalogEntry[] = [{ id: 'gip', name: 'GIP' }];

/** The descriptor of an entry that declares no icon, colour or description. */
const PLAIN = { icon: null, color: null, description: null };

describe('which catalogs tag what (AUN-WEB-12)', () => {
  it('reads the tag block of a declared catalog, and none of one that tags nothing or is not declared', () => {
    expect(tagBlockOf('topic', READ)).toEqual({ appliesTo: [DOCUMENTS], cardinality: 'many' });
    expect(tagBlockOf('team', READ)).toBeNull();
    expect(tagBlockOf('unknown', READ)).toBeNull();
    expect(tagBlockOf('topic', { state: 'unread' })).toBeNull();
  });

  it('lists the catalogs whose tags apply to documents, in the declared order', () => {
    expect(tagCatalogsFor(READ).map((entry) => entry.id)).toEqual(['company', 'topic']);
    expect(tagCatalogsFor(READ, 'persons').map((entry) => entry.id)).toEqual(['company', 'badge']);
  });

  it('knows no catalog while the declared list is not read or could not be read', () => {
    expect(tagCatalogsFor({ state: 'unread' })).toEqual([]);
    expect(tagCatalogsFor({ state: 'failed', error: new Error('down') })).toEqual([]);
  });

  it('says whether the tags of a catalog apply, and that it is not known while the list is not read', () => {
    expect(appliesTo('topic', READ)).toBe(true);
    expect(appliesTo('company', READ)).toBe(true);
    expect(appliesTo('badge', READ)).toBe(false);
    expect(appliesTo('team', READ)).toBe(false);
    expect(appliesTo('unknown', READ)).toBe(false);
    expect(appliesTo('badge', READ, 'persons')).toBe(true);
    expect(appliesTo('topic', { state: 'unread' })).toBeNull();
    expect(appliesTo('topic', { state: 'failed', error: null })).toBeNull();
  });
});

describe('the tags a field and a filter offer', () => {
  it('makes every entry an option with its reference and its name in the language, retired ones marked', () => {
    expect(tagOptions('topic', TOPICS, 'de', 'Themen')).toEqual([
      { value: 'topic:retention', label: 'Aufbewahrung', group: 'Themen', retired: false, descriptor: PLAIN },
      { value: 'topic:archive', label: 'Papierarchiv', group: 'Themen', retired: true, descriptor: PLAIN },
      {
        value: 'topic:key-management',
        label: 'Schlüsselverwaltung',
        group: 'Themen',
        retired: false,
        descriptor: PLAIN,
      },
    ]);
    // An entry without a name is named by its id.
    expect(tagOptions('topic', [{ id: 'bare', name: '' }], 'en')).toEqual([
      { value: 'topic:bare', label: 'bare', group: undefined, retired: false, descriptor: PLAIN },
    ]);
  });

  it('gives each option the display descriptor of its entry, the description in the language', () => {
    const described: CatalogEntry = {
      id: 'audit',
      name: 'Audit',
      icon: 'doc-seal',
      color: 'teal',
      description: { en: 'Audits', de: 'Prüfungen' },
    };
    expect(tagOptions('topic', [described], 'de')[0].descriptor).toEqual({
      icon: 'doc-seal',
      color: 'teal',
      description: 'Prüfungen',
    });
    expect(heldTag('topic:audit', 'topic', [described], 'en').descriptor).toEqual({
      icon: 'doc-seal',
      color: 'teal',
      description: 'Audits',
    });
  });

  it('offers a field the entries that are not retired, in the declared order', () => {
    expect(offeredTags('topic', TOPICS, 'en').map((option) => option.value)).toEqual([
      'topic:retention',
      'topic:key-management',
    ]);
    expect(offeredTags('topic', [], 'en')).toEqual([]);
  });

  it('offers a filter the entries of every catalog that tags documents, retired ones included, grouped by catalog', () => {
    const entries = new Map([
      ['topic', TOPICS],
      ['company', COMPANIES],
      ['badge', [{ id: 'gold', name: 'Gold' }]],
    ]);
    expect(filterTagOptions(READ, entries, 'en')).toEqual([
      { value: 'company:gip', label: 'GIP', group: 'Companies', retired: false, descriptor: PLAIN },
      { value: 'topic:retention', label: 'Retention', group: 'Topics', retired: false, descriptor: PLAIN },
      { value: 'topic:archive', label: 'Paper archive', group: 'Topics', retired: true, descriptor: PLAIN },
      { value: 'topic:key-management', label: 'Key management', group: 'Topics', retired: false, descriptor: PLAIN },
    ]);
  });

  it('groups nothing when one catalog tags documents, and offers nothing of a catalog not read', () => {
    const one: DeclaredCatalogs = { state: 'read', catalogs: [TOPIC_CATALOG] };
    expect(filterTagOptions(one, new Map([['topic', TOPICS]]), 'en').map((o) => o.group)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(filterTagOptions(READ, new Map([['topic', TOPICS]]), 'en').map((o) => o.value)).toEqual([
      'topic:retention',
      'topic:archive',
      'topic:key-management',
    ]);
    expect(filterTagOptions({ state: 'unread' }, new Map([['topic', TOPICS]]), 'en')).toEqual([]);
  });
});

describe('how a held tag is shown', () => {
  it('names a known tag in the language, and marks a retired one', () => {
    expect(heldTag('topic:retention', 'topic', TOPICS, 'de')).toEqual({
      value: 'topic:retention',
      label: 'Aufbewahrung',
      state: 'current',
      descriptor: PLAIN,
    });
    expect(heldTag('topic:archive', 'topic', TOPICS, 'en')).toEqual({
      value: 'topic:archive',
      label: 'Paper archive',
      state: 'retired',
      descriptor: PLAIN,
    });
  });

  it('shows a reference to no entry, into another catalog or of no shape as it is, marked unknown', () => {
    for (const value of ['topic:gone', 'company:gip', 'retention', 'topic:', 'topicx:retention']) {
      expect(heldTag(value, 'topic', TOPICS, 'en'), value).toEqual({
        value,
        label: value,
        state: 'unknown',
      });
    }
  });

  it('shows a tag by its id while the entries are not read', () => {
    expect(heldTag('topic:retention', 'topic', null, 'en')).toEqual({
      value: 'topic:retention',
      label: 'retention',
      state: 'current',
    });
    // Another catalog is unknown whether or not the entries are read.
    expect(heldTag('company:gip', 'topic', null, 'en').state).toBe('unknown');
  });

  it('reads the held tags of one tag, a list of them, or nothing', () => {
    expect(heldValues('topic:retention')).toEqual(['topic:retention']);
    expect(heldValues('')).toEqual([]);
    expect(heldValues(['topic:a', '', 7, null, 'topic:b'])).toEqual(['topic:a', 'topic:b']);
    expect(heldValues(undefined)).toEqual([]);
    expect(heldValues({ tag: 'topic:a' })).toEqual([]);
  });
});
