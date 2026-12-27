import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { CatalogTag, DeclaredCatalog, PersonSummary, Session } from '../api/types';
import { forgetDeclaredCatalogs } from '../catalogs/catalogs';
import { messagesStore, translate } from '../i18n';
import { mockMessages } from '../test/scenarioFetch';
import {
  byteLength,
  changedFieldLabel,
  confirmationDue,
  errorKeysByPointer,
  filterOutcome,
  hasName,
  importBudget,
  importReasonKey,
  loadTeamsAndRoles,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_DOCUMENTS,
  MAX_PERSONS_PER_REQUEST,
  membershipsComplete,
  membershipText,
  nameKey,
  namesOf,
  narrowPersons,
  personInitials,
  personMatches,
  personStateKey,
  referenceName,
  sameMemberships,
  sameTags,
  sizeParts,
  tagErrors,
} from './directory';
import {
  emptyTagFilter,
  loadTagCatalogs,
  orderTags,
  PERSONS,
  tagCatalogOf,
  tagCatalogsFor,
  tagFilterErrors,
  tagFilterSet,
  tagsMatch,
  type TagCatalog,
} from '../catalogs/tags';

afterEach(() => {
  messagesStore.set({});
  forgetDeclaredCatalogs();
  vi.restoreAllMocks();
});

/**
 * @param id the catalog id
 * @param tag the tag block, `null` for a catalog whose entries tag nothing
 * @returns a declared catalog of the application
 */
const CATALOG = (id: string, tag: CatalogTag | null): DeclaredCatalog => ({
  id,
  descriptor: { name: { en: id } },
  readOnly: false,
  source: 'application',
  tailoredIn: null,
  tag,
});

const SESSION: Session = {
  user: { pseudonym: 'p-1', name: 'Alex' },
  rights: [],
  csrfToken: 't',
  firstLoginRequired: false,
};

const PERSON = (name: string | null, pseudonym = 'p-1'): PersonSummary => ({
  pseudonym,
  name,
  state: 'bound',
  memberships: [],
});

describe('the limit of the entry', () => {
  // The entry of the page refuses one more row at this limit (views/directory/persons.test.ts reaches it with 100 rows).
  it('takes at most 100 persons in one request', () => {
    expect(MAX_PERSONS_PER_REQUEST).toBe(100);
  });
});

describe('confirmationDue', () => {
  it('is true only for a session that says so and has no first login to do', () => {
    expect(confirmationDue(null)).toBe(false);
    expect(confirmationDue(SESSION)).toBe(false);
    expect(confirmationDue({ ...SESSION, directoryConfirmationDue: false })).toBe(false);
    expect(confirmationDue({ ...SESSION, directoryConfirmationDue: true })).toBe(true);
    expect(
      confirmationDue({ ...SESSION, directoryConfirmationDue: true, firstLoginRequired: true }),
    ).toBe(false);
  });
});

describe('the limits of the import', () => {
  it('measures the descriptors in bytes of UTF-8, not in characters', () => {
    expect(byteLength('abc')).toBe(3);
    expect(byteLength('äöü')).toBe(6);
  });

  it('counts the documents and their size together', () => {
    const budget = importBudget([
      { name: 'a', content: 'abc' },
      { name: 'b', content: 'äö' },
    ]);
    expect(budget).toEqual({ count: 2, bytes: 7, tooMany: false, tooLarge: false });
  });

  it('tells too many documents and too large a size apart, each at its limit and not before', () => {
    const many = Array.from({ length: MAX_IMPORT_DOCUMENTS }, (_, n) => ({
      name: `d${n}`,
      content: '',
    }));
    expect(importBudget(many).tooMany).toBe(false);
    expect(importBudget([...many, { name: 'one more', content: '' }]).tooMany).toBe(true);
    const full = [{ name: 'big', content: 'x'.repeat(MAX_IMPORT_BYTES) }];
    expect(importBudget(full).tooLarge).toBe(false);
    expect(importBudget([...full, { name: 'a byte', content: 'x' }]).tooLarge).toBe(true);
  });

  it.each([
    [0, 'en', '0', 'B'],
    [0, 'de', '0', 'B'],
    [1023, 'en', '1,023', 'B'],
    [1023, 'de', '1.023', 'B'],
    [1024, 'en', '1', 'KiB'],
    [1024, 'de', '1', 'KiB'],
    [1536, 'en', '1.5', 'KiB'],
    [1536, 'de', '1,5', 'KiB'],
    [1_048_575, 'en', '1,024', 'KiB'],
    [1_048_575, 'de', '1.024', 'KiB'],
    [MAX_IMPORT_BYTES, 'en', '2', 'MiB'],
    [MAX_IMPORT_BYTES, 'de', '2', 'MiB'],
    [MAX_IMPORT_BYTES + 512 * 1024, 'en', '2.5', 'MiB'],
    [MAX_IMPORT_BYTES + 512 * 1024, 'de', '2,5', 'MiB'],
  ])('writes %i bytes in %s as %s %s', (bytes, locale, value, unit) => {
    expect(sizeParts(bytes, locale)).toEqual({ value, unit });
  });
});

/** The reasons of the import as the register of `doc/specification/rest-api.adoc` names them. */
function registeredReasons(): string[] {
  const spec = fs.readFileSync(
    path.resolve(__dirname, '../../../../doc/specification/rest-api.adoc'),
    'utf8',
  );
  const from = spec.indexOf('The reasons are the ones AUN-DIR-6');
  const to = spec.indexOf('The text of a reason is', from);
  if (from < 0 || to < 0)
    throw new Error('the register of the reasons of the import was not found');
  return [...new Set(spec.slice(from, to).match(/`[A-Z_]+`/g) ?? [])].map((code) =>
    code.slice(1, -1),
  );
}

describe('the reasons of the import', () => {
  it('has a text in both languages for every reason of the register and a general one for another', () => {
    const reasons = registeredReasons();
    expect(reasons.length).toBeGreaterThanOrEqual(5);
    for (const lang of ['en', 'de'] as const) {
      const messages = mockMessages(lang);
      messagesStore.set(messages);
      for (const reason of reasons) {
        const key = `import.reason.${reason.toLowerCase().replaceAll('_', '-')}`;
        expect(Object.hasOwn(messages, key), `${key} in ${lang}`).toBe(true);
        expect(importReasonKey(reason)).toBe(key);
      }
      expect(importReasonKey('SOMETHING_NEW')).toBe('import.reason.unknown');
    }
  });

  it('names a changed field as the form of the catalog does, or in words', () => {
    const messages = mockMessages('en');
    expect(changedFieldLabel(messages, 'service', 'lifecycle')).toBe('Lifecycle');
    expect(changedFieldLabel(messages, 'service', 'owner.team')).toBe('Team');
    expect(changedFieldLabel(messages, 'service', 'spec.unheard-of')).toBe('Unheard of');
  });
});

describe('memberships in words', () => {
  const teams = namesOf(
    [
      { id: 'payments', name: 'Payments' },
      { id: 'identity', name: 'Identity Platform' },
    ],
    'en',
  );
  const roles = namesOf([{ id: 'developer', name: 'Developer' }], 'en');
  const words = (team: string, role: string) => `${team}, ${role}`;

  it('names an entry in the language of the user, a plain name as it is, and an unnamed one by its id', () => {
    const entries = [
      { id: 'payments', name: { en: 'Payments', de: 'Zahlungsverkehr' } },
      { id: 'identity', name: 'Identity Platform' },
      { id: 'unnamed', name: {} },
    ];
    expect(namesOf(entries, 'de')).toEqual(
      new Map([
        ['payments', 'Zahlungsverkehr'],
        ['identity', 'Identity Platform'],
        ['unnamed', 'unnamed'],
      ]),
    );
    expect(namesOf(entries, 'en').get('payments')).toBe('Payments');
  });

  it('uses the name of the entry, and its id when the catalog does not know it', () => {
    expect(referenceName('catalogs/team/payments', teams)).toBe('Payments');
    expect(referenceName('catalogs/team/gone', teams)).toBe('gone');
    expect(
      membershipText(
        { team: 'catalogs/team/identity', role: 'catalogs/role/developer' },
        teams,
        roles,
        words,
      ),
    ).toBe('Identity Platform, Developer');
    expect(
      membershipText({ team: 'catalogs/team/x', role: 'catalogs/role/y' }, teams, roles, words),
    ).toBe('x, y');
  });

  it('is complete with one to five rows that each name a team and a role', () => {
    const row = { team: 'catalogs/team/payments', role: 'catalogs/role/developer' };
    expect(membershipsComplete([])).toBe(false);
    expect(membershipsComplete([row])).toBe(true);
    expect(membershipsComplete([row, { team: 'catalogs/team/payments', role: '' }])).toBe(false);
    expect(membershipsComplete([{ team: '', role: 'catalogs/role/developer' }])).toBe(false);
    expect(membershipsComplete(Array.from({ length: 5 }, () => row))).toBe(true);
    expect(membershipsComplete(Array.from({ length: 6 }, () => row))).toBe(false);
  });

  it('compares memberships by team and role in order', () => {
    const a = { team: 'catalogs/team/a', role: 'catalogs/role/x' };
    const b = { team: 'catalogs/team/b', role: 'catalogs/role/y' };
    expect(sameMemberships([a, b], [{ ...a }, { ...b }])).toBe(true);
    expect(sameMemberships([a, b], [b, a])).toBe(false);
    expect(sameMemberships([a], [a, b])).toBe(false);
  });
});

describe('persons', () => {
  it('compares names without regard to case and blanks, and finds a typed text anywhere in a name', () => {
    expect(nameKey('  Alex   EXAMPLE ')).toBe('alex example');
    const persons = [
      PERSON('Alex Example', 'p-1'),
      PERSON('Jordan Weber', 'p-2'),
      PERSON(null, 'p-3'),
    ];
    expect(narrowPersons(persons, '').map((p) => p.pseudonym)).toEqual(['p-1', 'p-2', 'p-3']);
    expect(narrowPersons(persons, ' WEB ').map((p) => p.pseudonym)).toEqual(['p-2']);
    expect(narrowPersons(persons, 'jw').map((p) => p.pseudonym)).toEqual(['p-2']);
    expect(narrowPersons(persons, 'nobody')).toEqual([]);
  });

  it('matches a person by a part of the name or of the initials, case and diacritics alike', () => {
    const zoe = PERSON('Zoë Müller', 'p-4');
    for (const typed of ['zoe', 'müll', 'ZM', 'Zoë', 'MULLER', 'z', ' zoe ', '']) {
      expect(personMatches(zoe, typed), typed).toBe(true);
    }
    for (const typed of ['xy', 'MZ', 'zoem']) {
      expect(personMatches(zoe, typed), typed).toBe(false);
    }
    expect(personMatches(PERSON(null), 'a')).toBe(false);
    const narrowed = narrowPersons([PERSON('Alex Example', 'p-1'), zoe], 'zm');
    expect(narrowed.map((p) => p.pseudonym)).toEqual(['p-4']);
  });

  it('matches the letters that have no decomposition by the letters the library reads them as', () => {
    const pairs = [
      ['Łukasz Đorđević', 'lukasz dordevic'],
      ['Søren Strauß', 'soren strauss'],
      ['Ægir Þór', 'aegir thor'],
      ['Işıl Œuvrard', 'isil oeuvrard'],
      ['Ħamid Guðrún', 'hamid gudrun'],
      ['STRAUẞ', 'strauß'],
      ['Νίκος', 'ΝΙΚΟΣ'],
      ['Νίκος Σ', 'νικοσ'],
    ];
    for (const [name, typed] of pairs) {
      expect(personMatches(PERSON(name), typed), `${typed} in ${name}`).toBe(true);
    }
  });

  it('takes the initials of the row, and derives them from the name for a row without them', () => {
    expect(personInitials({ ...PERSON('Zoë Müller'), initials: 'ZM' })).toBe('ZM');
    expect(personInitials({ ...PERSON('Ana Lucía de la Cruz'), initials: 'AC' })).toBe('AC');
    expect(personInitials(PERSON('Zoë Müller'))).toBe('ZM');
    expect(personInitials({ ...PERSON('Ana Lucía de la Cruz'), initials: null })).toBe('AC');
    expect(personInitials(PERSON('  madonna '))).toBe('M');
    expect(personInitials(PERSON(null))).toBe('');
    expect(personMatches({ ...PERSON('Jordan Weber'), initials: 'JX' }, 'jx')).toBe(true);
    expect(personMatches({ ...PERSON('Zara Meyer'), initials: 'ZMR' }, 'mr')).toBe(true);
  });

  it('knows a former member by the missing name, and words every state', () => {
    expect(hasName(PERSON('Alex'))).toBe(true);
    expect(hasName(PERSON(null))).toBe(false);
    expect(personStateKey('unbound')).toBe('directory.persons.state.unbound');
  });
});

describe('the answers of the server', () => {
  it('turns field errors into the texts of the form, the first of a pointer winning', () => {
    messagesStore.set(mockMessages('en'));
    expect(
      errorKeysByPointer([
        { pointer: '/name', code: 'REQUIRED' },
        { pointer: '/name', code: 'MAX_LENGTH' },
        { pointer: '/memberships/0/team', code: 'REFERENCE_NOT_FOUND' },
        { pointer: '/persons', code: 'TOO_MANY' },
      ]),
    ).toEqual({
      '/name': 'form.error.required',
      '/memberships/0/team': 'form.error.reference-not-found',
      '/persons': 'form.error.invalid',
    });
  });

  it('reads the teams and the roles together, and fails when either does', async () => {
    const get = vi.spyOn(apiClient, 'getCatalog');
    get.mockImplementation(async (catalog) => ({
      entries: [{ id: `${catalog}-1`, name: catalog }],
    }));
    expect(await loadTeamsAndRoles()).toEqual({
      teams: [{ id: 'team-1', name: 'team' }],
      roles: [{ id: 'role-1', name: 'role' }],
    });
    get.mockImplementation(async (catalog) => {
      if (catalog === 'role') throw new ApiError('NETWORK', 0);
      return { entries: [] };
    });
    await expect(loadTeamsAndRoles()).rejects.toMatchObject({ outcome: 'NETWORK' });
  });
});

describe('tags on persons', () => {
  const COMPANY = CATALOG('company', { appliesTo: ['persons'], cardinality: 'one' });
  const SKILL = CATALOG('skill', { appliesTo: ['documents', 'persons'], cardinality: 'many' });
  const DATA_CLASS = CATALOG('data-class', { appliesTo: ['documents'], cardinality: 'one' });
  const TEAM = CATALOG('team', null);

  it('takes the tag catalogs that apply to persons, in declared order', () => {
    expect(
      tagCatalogsFor({ state: 'read', catalogs: [TEAM, SKILL, DATA_CLASS, COMPANY] }, PERSONS),
    ).toEqual([SKILL, COMPANY]);
    expect(tagCatalogsFor({ state: 'read', catalogs: [TEAM, DATA_CLASS] }, PERSONS)).toEqual([]);
    expect(tagCatalogsFor({ state: 'read', catalogs: [] }, PERSONS)).toEqual([]);
  });

  it('reads the declared list once and the entries of each tag catalog of persons', async () => {
    const list = vi
      .spyOn(apiClient, 'listCatalogs')
      .mockResolvedValue({ catalogs: [TEAM, COMPANY, DATA_CLASS, SKILL] });
    const get = vi.spyOn(apiClient, 'getCatalog').mockImplementation(async (catalog) => ({
      entries: [{ id: `${catalog}-1`, name: catalog }],
    }));
    expect(await loadTagCatalogs(PERSONS)).toEqual([
      { catalog: COMPANY, entries: [{ id: 'company-1', name: 'company' }] },
      { catalog: SKILL, entries: [{ id: 'skill-1', name: 'skill' }] },
    ]);
    expect(get.mock.calls.map(([catalog]) => catalog)).toEqual(['company', 'skill']);
    await loadTagCatalogs(PERSONS);
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('reads nothing more when no declared catalog tags persons', async () => {
    vi.spyOn(apiClient, 'listCatalogs').mockResolvedValue({ catalogs: [TEAM, DATA_CLASS] });
    const get = vi.spyOn(apiClient, 'getCatalog');
    expect(await loadTagCatalogs(PERSONS)).toEqual([]);
    expect(get).not.toHaveBeenCalled();
  });

  it('fails with the error of the declared list, or of the entries of a catalog', async () => {
    const list = vi.spyOn(apiClient, 'listCatalogs').mockRejectedValue(new ApiError('NETWORK', 0));
    await expect(loadTagCatalogs(PERSONS)).rejects.toMatchObject({ outcome: 'NETWORK' });
    list.mockResolvedValue({ catalogs: [COMPANY, SKILL] });
    vi.spyOn(apiClient, 'getCatalog').mockImplementation(async (catalog) => {
      if (catalog === 'skill') throw new ApiError('FORBIDDEN', 403);
      return { entries: [] };
    });
    await expect(loadTagCatalogs(PERSONS)).rejects.toMatchObject({ outcome: 'FORBIDDEN' });
  });

  it('names the catalog of a tag, and none for a text that is no reference', () => {
    expect(tagCatalogOf('catalogs/company/gip')).toBe('company');
    expect(tagCatalogOf('catalogs/skill/a:b')).toBeNull();
    expect(tagCatalogOf('skill:trainee')).toBeNull();
    expect(tagCatalogOf('gip')).toBeNull();
    expect(tagCatalogOf(':gip')).toBeNull();
  });

  it('compares tags as a set, in whatever order', () => {
    expect(
      sameTags(
        ['catalogs/company/gip', 'catalogs/skill/a'],
        ['catalogs/skill/a', 'catalogs/company/gip'],
      ),
    ).toBe(true);
    expect(sameTags([], [])).toBe(true);
    expect(sameTags(['catalogs/company/gip'], ['catalogs/company/gip', 'catalogs/skill/a'])).toBe(
      false,
    );
    expect(sameTags(['catalogs/company/gip', 'catalogs/skill/a'], ['catalogs/company/gip'])).toBe(
      false,
    );
    expect(sameTags(['catalogs/company/gip'], ['catalogs/company/amazon'])).toBe(false);
  });

  it('places the refusal of the n-th tag sent at the field of its catalog, with its text', () => {
    messagesStore.set(mockMessages('en'));
    const sent = [
      'catalogs/company/nowhere',
      'catalogs/data-class/secret',
      'catalogs/company/gip',
      'catalogs/skill/trainee',
    ];
    expect(
      tagErrors(
        [
          { pointer: '/tags/1', code: 'TAG_NOT_APPLICABLE' },
          { pointer: '/tags/3', code: 'TAG_RETIRED' },
          { pointer: '/tags/0', code: 'REFERENCE_NOT_FOUND' },
        ],
        '/tags',
        sent,
      ),
    ).toEqual({
      'data-class': 'form.error.tag-not-applicable',
      skill: 'form.error.tag-retired',
      company: 'form.error.reference-not-found',
    });
    // The first refusal of a catalog wins: one field shows one error.
    expect(
      tagErrors(
        [
          { pointer: '/tags/2', code: 'MAX_ITEMS' },
          { pointer: '/tags/0', code: 'REFERENCE_NOT_FOUND' },
        ],
        '/tags',
        sent,
      ),
    ).toEqual({ company: 'form.error.tag-max-items' });
  });

  it('reads the pointers of one person of a list, and leaves every other pointer alone', () => {
    messagesStore.set(mockMessages('en'));
    expect(
      tagErrors(
        [
          { pointer: '/persons/0/tags/0', code: 'REFERENCE_NOT_FOUND' },
          { pointer: '/persons/1/tags/0', code: 'TAG_RETIRED' },
          { pointer: '/persons/0/tags', code: 'MAX_ITEMS' },
          { pointer: '/persons/0/tags/x', code: 'TAG_RETIRED' },
          { pointer: '/persons/0/tags/7', code: 'TAG_RETIRED' },
          { pointer: '/persons/0/name', code: 'REQUIRED' },
        ],
        '/persons/0/tags',
        ['catalogs/skill/nowhere'],
      ),
    ).toEqual({ skill: 'form.error.reference-not-found' });
    expect(tagErrors([], '/tags', ['catalogs/company/gip'])).toEqual({});
  });

  it('words a code the catalogue does not know as an invalid entry', () => {
    messagesStore.set(mockMessages('en'));
    expect(
      tagErrors([{ pointer: '/tags/0', code: 'SOMETHING_NEW' }], '/tags', ['catalogs/skill/a']),
    ).toEqual({ skill: 'form.error.invalid' });
  });
});

describe('the chips and the tag filter of the persons table', () => {
  const COMPANY = CATALOG('company', { appliesTo: ['persons'], cardinality: 'one' });
  const SKILL = CATALOG('skill', { appliesTo: ['persons'], cardinality: 'many' });
  const CATALOGS: TagCatalog[] = [
    {
      catalog: COMPANY,
      entries: [
        { id: 'gip', name: 'GIP' },
        { id: 'google', name: 'Google' },
      ],
    },
    {
      catalog: SKILL,
      entries: [
        { id: 'threat-modelling', name: 'Threat modelling' },
        { id: 'secure-coding', name: 'Secure coding' },
        { id: 'trainee', name: 'Trainee', retired: true },
      ],
    },
  ];
  const TAGGED = (tags: string[] | undefined): PersonSummary => ({ ...PERSON('Alex'), tags });

  it('orders the chips by the declared order of the catalogs, then by the order of the entries', () => {
    expect(
      orderTags(
        [
          'catalogs/skill/secure-coding',
          'catalogs/skill/threat-modelling',
          'catalogs/company/google',
        ],
        CATALOGS,
      ),
    ).toEqual([
      'catalogs/company/google',
      'catalogs/skill/threat-modelling',
      'catalogs/skill/secure-coding',
    ]);
    expect(orderTags(['catalogs/skill/trainee', 'catalogs/company/gip'], CATALOGS)).toEqual([
      'catalogs/company/gip',
      'catalogs/skill/trainee',
    ]);
    expect(orderTags([], CATALOGS)).toEqual([]);
  });

  it('puts a tag of an unknown catalog or entry after the others, in the order it came', () => {
    expect(
      orderTags(
        [
          'vendor:acme',
          'catalogs/skill/secure-coding',
          'catalogs/company/vanished',
          'catalogs/company/gip',
        ],
        CATALOGS,
      ),
    ).toEqual([
      'catalogs/company/gip',
      'catalogs/skill/secure-coding',
      'vendor:acme',
      'catalogs/company/vanished',
    ]);
    expect(orderTags(['catalogs/skill/secure-coding', 'catalogs/company/gip'], [])).toEqual([
      'catalogs/skill/secure-coding',
      'catalogs/company/gip',
    ]);
  });

  it('keeps every person with an empty filter, and knows when a filter is set', () => {
    const none = emptyTagFilter();
    expect(tagFilterSet(none)).toBe(false);
    expect(tagsMatch(TAGGED(undefined).tags, none)).toBe(true);
    expect(tagsMatch(TAGGED([]).tags, none)).toBe(true);
    expect(tagFilterSet({ ...none, none: ['catalogs/company/gip'] })).toBe(true);
    // A new filter each time: the fields are not shared.
    expect(emptyTagFilter()).not.toBe(none);
    expect(emptyTagFilter().all).not.toBe(none.all);
  });

  it('keeps the persons with all of, at least one of, and none of the tags, the three together', () => {
    const lea = TAGGED(['catalogs/company/gip', 'catalogs/skill/trainee']);
    const jordan = TAGGED(['catalogs/company/gip', 'catalogs/skill/secure-coding']);
    const mira = TAGGED(['catalogs/company/google']);
    const sam = TAGGED(undefined);
    const filter = (all: string[], any: string[], none: string[]) => ({ all, any, none });
    // Every person of catalogs/company/gip.
    const gip = filter(['catalogs/company/gip'], [], []);
    expect([lea, jordan, mira, sam].map((person) => tagsMatch(person.tags, gip))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    const any = filter([], ['catalogs/skill/trainee', 'catalogs/company/google'], []);
    expect([lea, jordan, mira, sam].map((person) => tagsMatch(person.tags, any))).toEqual([
      true,
      false,
      true,
      false,
    ]);
    const not = filter([], [], ['catalogs/company/gip']);
    expect([lea, jordan, mira, sam].map((person) => tagsMatch(person.tags, not))).toEqual([
      false,
      false,
      true,
      true,
    ]);
    const together = filter(
      ['catalogs/company/gip'],
      ['catalogs/skill/secure-coding', 'catalogs/skill/trainee'],
      ['catalogs/skill/trainee'],
    );
    expect([lea, jordan, mira, sam].map((person) => tagsMatch(person.tags, together))).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });

  it('places the refusal of a tag of the filter at its field, the first per field', () => {
    messagesStore.set(mockMessages('en'));
    expect(
      tagFilterErrors([
        { pointer: '/tagAny/1', code: 'REFERENCE_NOT_FOUND' },
        { pointer: '/tagNone/0', code: 'SOMETHING_NEW' },
        { pointer: '/tagAny/0', code: 'TAG_RETIRED' },
        { pointer: '/tagAll', code: 'REFERENCE_NOT_FOUND' },
        { pointer: '/tagAll/x', code: 'REFERENCE_NOT_FOUND' },
        { pointer: '/q', code: 'REQUIRED' },
      ]),
    ).toEqual({ any: 'form.error.reference-not-found', none: 'form.error.invalid' });
    expect(tagFilterErrors([])).toEqual({});
  });

  it('says how many persons the search or the filter lists, that nobody matches, and nothing without either', () => {
    const gip = { all: ['catalogs/company/gip'], any: [], none: [] };
    expect(filterOutcome(false, emptyTagFilter(), 8)).toBeNull();
    expect(filterOutcome(false, gip, 3)).toEqual({
      key: 'directory.persons.filter.count',
      count: 3,
    });
    expect(filterOutcome(true, emptyTagFilter(), 1)).toEqual({
      key: 'directory.persons.filter.count',
      count: 1,
    });
    expect(filterOutcome(false, gip, 0)).toEqual({
      key: 'directory.persons.filter.none',
      count: 0,
    });
  });

  it('words the summary of the filter in English and German', () => {
    messagesStore.set(mockMessages('en'));
    expect(translate('directory.persons.filter.count', { count: 1 })).toBe('One person matches.');
    expect(translate('directory.persons.filter.count', { count: 3 })).toBe('3 people match.');
    expect(translate('directory.persons.filter.none')).toBe('No person matches.');
    messagesStore.set(mockMessages('de'));
    expect(translate('directory.persons.filter.count', { count: 3 })).toBe('3 Personen passen.');
  });
});
