import { describe, expect, it } from 'vitest';
import type { CatalogEntry, DeclaredCatalog } from '../api/types';
import type { DeclaredCatalogs } from './catalogs';
import {
  DOCUMENTS,
  heldChip,
  heldTag,
  heldTagOf,
  heldValues,
  offeredTags,
  orderTags,
  tagCatalogsFor,
  tagFilterOptions,
  tagIdOf,
  tagOptions,
  uniqueTags,
  type TagCatalog,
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
  return {
    id,
    descriptor: { name },
    readOnly: false,
    source: 'application',
    tailoredIn: null,
    tag,
  };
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
  it('lists the catalogs whose tags apply to documents, in the declared order', () => {
    expect(tagCatalogsFor(READ).map((entry) => entry.id)).toEqual(['company', 'topic']);
    expect(tagCatalogsFor(READ, 'persons').map((entry) => entry.id)).toEqual(['company', 'badge']);
  });

  it('knows no catalog while the declared list is not read or could not be read', () => {
    expect(tagCatalogsFor({ state: 'unread' })).toEqual([]);
    expect(tagCatalogsFor({ state: 'failed', error: new Error('down') })).toEqual([]);
  });
});

describe('the tags a field and a filter offer', () => {
  it('makes every entry an option with its reference and its name in the language, retired ones marked', () => {
    expect(tagOptions('topic', TOPICS, 'de', 'Themen')).toEqual([
      {
        value: 'catalogs/topic/retention',
        label: 'Aufbewahrung',
        group: 'Themen',
        retired: false,
        descriptor: PLAIN,
      },
      {
        value: 'catalogs/topic/archive',
        label: 'Papierarchiv',
        group: 'Themen',
        retired: true,
        descriptor: PLAIN,
      },
      {
        value: 'catalogs/topic/key-management',
        label: 'Schlüsselverwaltung',
        group: 'Themen',
        retired: false,
        descriptor: PLAIN,
      },
    ]);
    // An entry without a name is named by its id.
    expect(tagOptions('topic', [{ id: 'bare', name: '' }], 'en')).toEqual([
      {
        value: 'catalogs/topic/bare',
        label: 'bare',
        group: undefined,
        retired: false,
        descriptor: PLAIN,
      },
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
    expect(heldTag('catalogs/topic/audit', 'topic', [described], 'en').descriptor).toEqual({
      icon: 'doc-seal',
      color: 'teal',
      description: 'Audits',
    });
  });

  it('offers a field the entries that are not retired, in the declared order', () => {
    expect(offeredTags('topic', TOPICS, 'en').map((option) => option.value)).toEqual([
      'catalogs/topic/retention',
      'catalogs/topic/key-management',
    ]);
    expect(offeredTags('topic', [], 'en')).toEqual([]);
  });

  it('offers a filter the entries of every tag catalog it is given, retired ones included, each under its catalog', () => {
    const catalogs: TagCatalog[] = [
      { catalog: READ.state === 'read' ? READ.catalogs[1] : TOPIC_CATALOG, entries: COMPANIES },
      { catalog: TOPIC_CATALOG, entries: TOPICS },
    ];
    expect(tagFilterOptions(catalogs, 'en')).toEqual([
      {
        value: 'catalogs/company/gip',
        label: 'GIP',
        group: 'Companies',
        retired: false,
        descriptor: PLAIN,
      },
      {
        value: 'catalogs/topic/retention',
        label: 'Retention',
        group: 'Topics',
        retired: false,
        descriptor: PLAIN,
      },
      {
        value: 'catalogs/topic/archive',
        label: 'Paper archive',
        group: 'Topics',
        retired: true,
        descriptor: PLAIN,
      },
      {
        value: 'catalogs/topic/key-management',
        label: 'Key management',
        group: 'Topics',
        retired: false,
        descriptor: PLAIN,
      },
    ]);
    expect(tagFilterOptions(catalogs, 'de').map((option) => [option.label, option.group])).toEqual([
      ['GIP', 'Unternehmen'],
      ['Aufbewahrung', 'Themen'],
      ['Papierarchiv', 'Themen'],
      ['Schlüsselverwaltung', 'Themen'],
    ]);
  });

  it('names the catalog of an option when the filter has one catalog too, and offers nothing without a catalog', () => {
    const one: TagCatalog[] = [{ catalog: TOPIC_CATALOG, entries: TOPICS }];
    expect(tagFilterOptions(one, 'en').map((option) => option.group)).toEqual([
      'Topics',
      'Topics',
      'Topics',
    ]);
    expect(tagFilterOptions([], 'en')).toEqual([]);
  });
});

describe('how a held tag is shown', () => {
  it('names a known tag in the language, and marks a retired one', () => {
    expect(heldTag('catalogs/topic/retention', 'topic', TOPICS, 'de')).toEqual({
      value: 'catalogs/topic/retention',
      label: 'Aufbewahrung',
      state: 'current',
      descriptor: PLAIN,
    });
    expect(heldTag('catalogs/topic/archive', 'topic', TOPICS, 'en')).toEqual({
      value: 'catalogs/topic/archive',
      label: 'Paper archive',
      state: 'retired',
      descriptor: PLAIN,
    });
  });

  it('shows a reference to no entry, into another catalog or of no shape as it is, marked unknown', () => {
    for (const value of [
      'catalogs/topic/gone',
      'catalogs/company/gip',
      'retention',
      'topic:',
      'topicx:retention',
    ]) {
      expect(heldTag(value, 'topic', TOPICS, 'en'), value).toEqual({
        value,
        label: value,
        state: 'unknown',
      });
    }
  });

  it('shows a tag by its id while the entries are not read', () => {
    expect(heldTag('catalogs/topic/retention', 'topic', null, 'en')).toEqual({
      value: 'catalogs/topic/retention',
      label: 'retention',
      state: 'current',
    });
    // Another catalog is unknown whether or not the entries are read.
    expect(heldTag('catalogs/company/gip', 'topic', null, 'en').state).toBe('unknown');
  });

  it('reads the held tags of one tag, a list of them, or nothing', () => {
    expect(heldValues('catalogs/topic/retention')).toEqual(['catalogs/topic/retention']);
    expect(heldValues('')).toEqual([]);
    expect(heldValues(['catalogs/topic/a', '', 7, null, 'catalogs/topic/b'])).toEqual([
      'catalogs/topic/a',
      'catalogs/topic/b',
    ]);
    expect(heldValues(undefined)).toEqual([]);
    expect(heldValues({ tag: 'catalogs/topic/a' })).toEqual([]);
  });
});

describe('a held tag of whatever catalog, and its chip', () => {
  /** The tag catalogs of a list: the topics with their entries. */
  const CATALOGS: TagCatalog[] = [{ catalog: TOPIC_CATALOG, entries: TOPICS }];

  it('shows a tag by the entry of its own catalog, and one of a catalog not among them as unknown', () => {
    expect(heldTagOf('catalogs/topic/archive', CATALOGS, 'de')).toEqual({
      value: 'catalogs/topic/archive',
      label: 'Papierarchiv',
      state: 'retired',
      descriptor: PLAIN,
    });
    for (const tag of ['catalogs/company/gip', 'catalogs/topic/gone', 'retention']) {
      expect(heldTagOf(tag, CATALOGS, 'en'), tag).toEqual({
        value: tag,
        label: tag,
        state: 'unknown',
      });
    }
  });

  it('draws a current tag with its descriptor and a retired one with the mark retired', () => {
    expect(heldChip(heldTagOf('catalogs/topic/retention', CATALOGS, 'en'))).toEqual({
      value: 'catalogs/topic/retention',
      label: 'Retention',
      mark: undefined,
      descriptor: PLAIN,
    });
    expect(heldChip(heldTagOf('catalogs/topic/archive', CATALOGS, 'en')).mark).toBe('retired');
  });

  it('draws a tag that names no entry as its reference marked not found, or by its id without a mark', () => {
    const unknown = heldTagOf('catalogs/topic/gone', CATALOGS, 'en');
    expect(heldChip(unknown)).toEqual({
      value: 'catalogs/topic/gone',
      label: 'catalogs/topic/gone',
      mark: 'not-found',
    });
    expect(heldChip(unknown, 'reference')).toEqual(heldChip(unknown));
    expect(heldChip(unknown, 'id')).toEqual({ value: 'catalogs/topic/gone', label: 'gone' });
  });

  it('reads the id of a tag, and a text that is no reference as it is', () => {
    expect(tagIdOf('catalogs/topic/key-management')).toBe('key-management');
    expect(tagIdOf('catalogs/topic/a:b')).toBe('catalogs/topic/a:b');
    expect(tagIdOf('topic:key-management')).toBe('topic:key-management');
    expect(tagIdOf('retention')).toBe('retention');
  });
});

describe('a tag listed twice', () => {
  it('stands once, where it first stood', () => {
    expect(
      uniqueTags([
        'catalogs/topic/a',
        'catalogs/topic/b',
        'catalogs/topic/a',
        'catalogs/topic/c',
        'catalogs/topic/b',
      ]),
    ).toEqual(['catalogs/topic/a', 'catalogs/topic/b', 'catalogs/topic/c']);
    expect(uniqueTags([])).toEqual([]);
  });

  it('is one chip in the order of the chips: a chip is keyed by its tag', () => {
    const catalogs: TagCatalog[] = [{ catalog: TOPIC_CATALOG, entries: TOPICS }];
    expect(
      orderTags(
        [
          'catalogs/topic/key-management',
          'catalogs/topic/retention',
          'catalogs/topic/key-management',
          'catalogs/topic/gone',
          'catalogs/topic/gone',
        ],
        catalogs,
      ),
    ).toEqual(['catalogs/topic/retention', 'catalogs/topic/key-management', 'catalogs/topic/gone']);
  });
});
