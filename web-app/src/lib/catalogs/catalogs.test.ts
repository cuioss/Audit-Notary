import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { ApiClient } from '../api/client';
import type {
  CatalogHistoryLine,
  DeclaredCatalog,
  DeclaredCatalogList,
  EffectiveNeeds,
  Session,
} from '../api/types';
import { humanizeKey } from '../i18n';
import { scenarioFetch } from '../test/scenarioFetch';
import {
  CATALOG_REPOSITORY,
  canAdminister,
  catalogDescription,
  catalogHistory,
  catalogTitle,
  colourToken,
  declaredCatalog,
  declaredCatalogs,
  entryAddress,
  entryName,
  forgetDeclaredCatalogs,
  formSchema,
  iconName,
  isCatalog,
  loadDeclaredCatalogs,
  localText,
  nameOfRef,
  refAddress,
  type DeclaredCatalogs,
} from './catalogs';

function session(...rights: { repository: string; actions: string[] }[]): Session {
  return {
    user: { pseudonym: 'p-1', name: 'Alex' },
    rights,
    csrfToken: 't',
    firstLoginRequired: false,
  } as unknown as Session;
}

/** A client over the scenario files of the mock: the global `fetch` answers from them. */
function mockClient(reference = 'workshop'): ApiClient {
  vi.stubGlobal('fetch', scenarioFetch(reference).fetch);
  return new ApiClient(vi.fn());
}

/** A declared catalog with the given id and nothing else of note. */
function declared(id: string, overrides: Partial<DeclaredCatalog> = {}): DeclaredCatalog {
  return {
    id,
    descriptor: {},
    readOnly: false,
    source: 'application',
    tailoredIn: null,
    tag: null,
    ...overrides,
  };
}

/** A client whose `listCatalogs` answers the given list, or fails. */
function listing(answer: DeclaredCatalogList | Error): ApiClient {
  const client = new ApiClient(vi.fn());
  vi.spyOn(client, 'listCatalogs').mockImplementation(() =>
    answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer),
  );
  return client;
}

beforeEach(() => forgetDeclaredCatalogs());
afterEach(() => {
  forgetDeclaredCatalogs();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the declared catalogs', () => {
  it('name no catalog before the list is read, and every declared one once it is', async () => {
    expect(get(declaredCatalogs).state).toBe('unread');
    expect(isCatalog('data-class')).toBe(false);
    expect(refAddress('catalogs/company/gip')).toBeNull();

    const result = await loadDeclaredCatalogs(mockClient());

    expect(result.state).toBe('read');
    expect(isCatalog('data-class')).toBe(true);
    expect(isCatalog('notification-channel')).toBe(true);
    expect(refAddress('catalogs/company/gip')).toBe('/catalogs/company/gip');
    expect(isCatalog('schema')).toBe(false);
    expect(isCatalog('')).toBe(false);
  });

  it('keep the order the server declares', async () => {
    const result = await loadDeclaredCatalogs(mockClient());

    expect(result.state === 'read' && result.catalogs.map((catalog) => catalog.id)).toEqual([
      'team',
      'role',
      'service',
      'system',
      'external',
      'external-party-type',
      'company',
      'skill',
      'topic',
      'data-class',
      'incident-severity',
      'response-action',
      'notification-channel',
      'root-cause-category',
    ]);
  });

  it('carry what makes a catalog read-only and what makes it a tag catalog', async () => {
    await loadDeclaredCatalogs(mockClient());

    expect(declaredCatalog('notification-channel')).toMatchObject({
      readOnly: true,
      tailoredIn: 'incident-reports',
    });
    expect(declaredCatalog('company')?.tag).toEqual({
      appliesTo: ['persons', 'documents'],
      cardinality: 'one',
    });
    expect(declaredCatalog('skill')?.tag).toEqual({ appliesTo: ['persons'], cardinality: 'many' });
    expect(declaredCatalog('topic')?.tag).toEqual({
      appliesTo: ['documents'],
      cardinality: 'many',
    });
    expect(declaredCatalog('team')?.tag).toBeNull();
    expect(declaredCatalog('unknown')).toBeNull();
  });

  it('are read once per session: a second load asks nothing', async () => {
    const client = listing({ catalogs: [declared('team')] });

    await loadDeclaredCatalogs(client);
    await loadDeclaredCatalogs(client);

    expect(client.listCatalogs).toHaveBeenCalledTimes(1);
  });

  it('share one read between callers that ask while it is under way', async () => {
    const client = listing({ catalogs: [declared('team')] });

    const [first, second] = await Promise.all([
      loadDeclaredCatalogs(client),
      loadDeclaredCatalogs(client),
    ]);

    expect(client.listCatalogs).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);
  });

  it('name no catalog after a failed read, and ask again on the next load', async () => {
    const failing = listing(new Error('down'));

    const failed = await loadDeclaredCatalogs(failing);

    expect(failed.state).toBe('failed');
    expect(isCatalog('team')).toBe(false);
    expect(refAddress('catalogs/team/payments')).toBeNull();

    vi.restoreAllMocks();
    const read = await loadDeclaredCatalogs(listing({ catalogs: [declared('team')] }));

    expect(read.state).toBe('read');
    expect(isCatalog('team')).toBe(true);
  });

  it('fail closed on an answer that holds no list, and ask again on the next load', async () => {
    // The client hands an empty or unparseable body on as `null`.
    const empty = listing(null as unknown as DeclaredCatalogList);

    const failed = await loadDeclaredCatalogs(empty);

    expect(failed.state).toBe('failed');
    expect(get(declaredCatalogs).state).toBe('failed');
    expect(isCatalog('team')).toBe(false);

    const read = await loadDeclaredCatalogs(listing({ catalogs: [declared('team')] }));

    expect(read.state).toBe('read');
    expect(isCatalog('team')).toBe(true);
  });

  it('fail closed on an answer without a list of catalogs', async () => {
    const withoutList = listing({ items: [] } as unknown as DeclaredCatalogList);
    const notAList = listing({ catalogs: 'team' } as unknown as DeclaredCatalogList);

    expect((await loadDeclaredCatalogs(withoutList)).state).toBe('failed');
    expect((await loadDeclaredCatalogs(notAList)).state).toBe('failed');
    expect(isCatalog('team')).toBe(false);
  });

  it('read an empty list as a list that names no catalog', async () => {
    const result = await loadDeclaredCatalogs(listing({ catalogs: [] }));

    expect(result).toEqual({ state: 'read', catalogs: [] });
    expect(get(declaredCatalogs).state).toBe('read');
    expect(isCatalog('team')).toBe(false);
  });

  it.each([
    ['a record that is no object', [null]],
    ['a record without a descriptor', [{ id: 'team' }]],
    ['a record whose descriptor is no object', [{ id: 'team', descriptor: 'Teams' }]],
    ['a record without an id', [{ descriptor: {} }]],
    ['a record whose id is no string', [{ id: 7, descriptor: {} }]],
    ['a record whose id is empty', [{ id: '', descriptor: {} }]],
  ])('fail closed on a list holding %s, and do not keep it', async (_, catalogs) => {
    const client = listing({ catalogs } as unknown as DeclaredCatalogList);

    const failed = await loadDeclaredCatalogs(client);

    expect(failed.state).toBe('failed');
    expect(failed.state === 'failed' && String(failed.error)).toContain('index 0');
    expect(get(declaredCatalogs).state).toBe('failed');
    expect(isCatalog('team')).toBe(false);

    await loadDeclaredCatalogs(client);
    expect(client.listCatalogs).toHaveBeenCalledTimes(2);
  });

  it('name the malformed record by its index, whatever the records before it', async () => {
    const answer = { catalogs: [declared('team'), declared('role'), { id: 'service' }] };

    const failed = await loadDeclaredCatalogs(listing(answer as unknown as DeclaredCatalogList));

    expect(failed.state === 'failed' && String(failed.error)).toContain('index 2');
    expect(isCatalog('team')).toBe(false);
  });

  it('read the list again after a malformed one, once the server answers a well-formed list', async () => {
    const malformed = listing({ catalogs: [null] } as unknown as DeclaredCatalogList);
    expect((await loadDeclaredCatalogs(malformed)).state).toBe('failed');

    vi.restoreAllMocks();
    const read = await loadDeclaredCatalogs(listing({ catalogs: [declared('team')] }));

    expect(read.state).toBe('read');
    expect(isCatalog('team')).toBe(true);
  });

  it('drop the answer of a read that was under way when they were forgotten', async () => {
    let settle: (list: DeclaredCatalogList) => void = () => {};
    const client = new ApiClient(vi.fn());
    vi.spyOn(client, 'listCatalogs').mockImplementation(
      () => new Promise((resolve) => (settle = resolve)),
    );

    const pending = loadDeclaredCatalogs(client);
    forgetDeclaredCatalogs();
    settle({ catalogs: [declared('team')] });
    await pending;

    expect(get(declaredCatalogs).state).toBe('unread');
    expect(isCatalog('team')).toBe(false);
  });

  it('are judged against the list a caller hands in, whatever the store holds', () => {
    const list: DeclaredCatalogs = { state: 'read', catalogs: [declared('sixth')] };

    expect(isCatalog('sixth', list)).toBe(true);
    expect(refAddress('catalogs/sixth/one', list)).toBe('/catalogs/sixth/one');
    expect(isCatalog('sixth', { state: 'unread' })).toBe(false);
    expect(isCatalog('sixth', { state: 'failed', error: new Error('x') })).toBe(false);
  });
});

describe('the rights', () => {
  it('let only the right on the directory administer the catalogs', () => {
    const admin = { repository: CATALOG_REPOSITORY, actions: ['read', 'administer-catalogs'] };
    expect(CATALOG_REPOSITORY).toBe('directory');
    expect(canAdminister(session(admin))).toBe(true);
    expect(canAdminister(session({ repository: 'directory', actions: ['read', 'edit'] }))).toBe(
      false,
    );
    // The right on another repository is no right on the catalogs.
    expect(
      canAdminister(session({ repository: 'test-notes', actions: ['administer-catalogs'] })),
    ).toBe(false);
    expect(canAdminister(session())).toBe(false);
    expect(canAdminister(null)).toBe(false);
  });
});

describe('the words of a catalog and of an entry', () => {
  const payments = { en: 'Payments', de: 'Zahlungsverkehr' };

  it('read a name per language in the language of the user', () => {
    expect(entryName(payments, 'en')).toBe('Payments');
    expect(entryName(payments, 'de')).toBe('Zahlungsverkehr');
  });

  it('fall back to the other language, then to the id', () => {
    expect(entryName({ en: 'Payments' }, 'de')).toBe('Payments');
    expect(entryName({ de: 'Zahlungsverkehr' }, 'en')).toBe('Zahlungsverkehr');
    expect(entryName({ en: '  ', de: 'Zahlungsverkehr' }, 'en')).toBe('Zahlungsverkehr');
    expect(entryName({}, 'en', 'payments')).toBe('payments');
    expect(entryName(undefined, 'en', 'payments')).toBe('payments');
  });

  it('read a plain name as itself in every language, and an empty one as the id', () => {
    expect(entryName('Payments', 'en')).toBe('Payments');
    expect(entryName('Payments', 'de')).toBe('Payments');
    expect(entryName('', 'de', 'payments')).toBe('payments');
  });

  it('take a text per language only from the languages of the interface', () => {
    expect(localText({ en: 'Teams' }, 'en')).toBe('Teams');
    expect(localText({ fr: 'Équipes' } as never, 'en')).toBeNull();
    expect(localText(null, 'en')).toBeNull();
  });

  it('name a catalog by its descriptor, else by its id in words', () => {
    const teams = declared('team', {
      descriptor: { name: { en: 'Teams', de: 'Teams' }, description: { en: 'The teams' } },
    });
    expect(catalogTitle(teams, 'de')).toBe('Teams');
    expect(catalogDescription(teams, 'de')).toBe('The teams');
    expect(catalogTitle(declared('data-class'), 'en')).toBe(humanizeKey('data-class'));
    expect(catalogDescription(declared('data-class'), 'en')).toBeNull();
    expect(catalogTitle('external', 'en')).toBe(humanizeKey('external'));
  });
});

describe('the colour and the icon of a descriptor', () => {
  it('draw the six colours of the closed set with their tokens, by name and by code', () => {
    expect(colourToken('grey')).toBe('--color-neutral');
    expect(colourToken('blue')).toBe('--color-series-1');
    expect(colourToken('orange')).toBe('--color-series-2');
    expect(colourToken('green')).toBe('--color-series-3');
    expect(colourToken('yellow')).toBe('--color-series-4');
    expect(colourToken('pink')).toBe('--color-series-5');
    expect(colourToken('#6f7889')).toBe('--color-neutral');
    expect(colourToken('#EE7FAC')).toBe('--color-series-5');
  });

  it('draw no colour outside the set, and compute no nearest one', () => {
    expect(colourToken('#123456')).toBeNull();
    expect(colourToken('red')).toBeNull();
    expect(colourToken('')).toBeNull();
    expect(colourToken(undefined)).toBeNull();
  });

  it('turn an icon written with a hyphen into the name of the set, when the set has it', () => {
    expect(iconName('state-lock')).toBe('state.lock');
    expect(iconName('act-external')).toBe('act.external');
    expect(iconName('state-unicorn')).toBeNull();
    expect(iconName('state.lock')).toBeNull();
    expect(iconName('lock')).toBeNull();
    expect(iconName(undefined)).toBeNull();
  });
});

describe('the addresses', () => {
  it('write the address of an entry', () => {
    expect(entryAddress('service', 'payment-api')).toBe('/catalogs/service/payment-api');
    expect(entryAddress('service', 'a b')).toBe('/catalogs/service/a%20b');
  });

  it('write the address of a reference only into a declared catalog', async () => {
    await loadDeclaredCatalogs(mockClient());

    expect(refAddress('catalogs/external/psp-provider')).toBe('/catalogs/external/psp-provider');
    expect(refAddress('unknown:x')).toBeNull();
    expect(refAddress('service:')).toBeNull();
    expect(refAddress('service')).toBeNull();
    expect(refAddress(':x')).toBeNull();
  });

  it('name a reference by the service itself, by a dependency, or by its id', () => {
    const own = { ref: 'catalogs/service/a', name: 'Alpha' };
    const effective = {
      dependencies: [{ ref: 'catalogs/service/b', name: 'Beta' }],
    } as unknown as EffectiveNeeds;
    expect(nameOfRef('catalogs/service/a', own, effective, 'en')).toBe('Alpha');
    expect(nameOfRef('catalogs/service/b', own, effective, 'en')).toBe('Beta');
    expect(nameOfRef('catalogs/service/c', own, effective, 'en')).toBe('c');
    expect(nameOfRef('catalogs/service/c', own, null, 'en')).toBe('c');
  });

  it('name a reference in the language of the user, the service itself and a dependency alike', () => {
    const own = { ref: 'catalogs/service/a', name: { en: 'Payments', de: 'Zahlungsverkehr' } };
    const effective = {
      dependencies: [
        { ref: 'catalogs/service/b', name: { en: 'Customer database', de: 'Kundendatenbank' } },
      ],
    } as unknown as EffectiveNeeds;
    expect(nameOfRef('catalogs/service/a', own, effective, 'de')).toBe('Zahlungsverkehr');
    expect(nameOfRef('catalogs/service/b', own, effective, 'de')).toBe('Kundendatenbank');
    expect(nameOfRef('catalogs/service/b', own, effective, 'en')).toBe('Customer database');
  });
});

describe('the schema of the form', () => {
  const schema = {
    type: 'object',
    required: ['id', 'name'],
    properties: { id: { type: 'string', pattern: '^x$' }, name: { type: 'string' } },
  };

  it('leaves the schema of a new entry as it is: the id is chosen', () => {
    expect(formSchema(schema, false)).toBe(schema);
  });

  it('reads the id of an entry that exists, and no longer asks for it', () => {
    const shown = formSchema(schema, true) as {
      required: string[];
      properties: Record<string, Record<string, unknown>>;
    };
    expect(shown.required).toEqual(['name']);
    expect(shown.properties.id).toEqual({ type: 'string', pattern: '^x$', readOnly: true });
    expect(shown.properties.name).toEqual({ type: 'string' });
    // The schema of the catalog itself is not changed.
    expect(schema.required).toEqual(['id', 'name']);
    expect(Object.hasOwn(schema.properties.id, 'readOnly')).toBe(false);
  });

  it('leaves a schema without properties alone, and one without a property id gets one that is read', () => {
    expect(formSchema({ type: 'object' }, true)).toEqual({ type: 'object' });
    const bare = formSchema({ type: 'object', properties: {} }, true) as {
      required: string[];
      properties: Record<string, unknown>;
    };
    expect(bare.required).toEqual([]);
    expect(bare.properties.id).toEqual({ readOnly: true });
  });
});

describe('the history', () => {
  const lines: CatalogHistoryLine[] = [
    { kind: 'retire', at: '2026-11-26T08:00:00Z', by: { pseudonym: 'p-1', name: 'Noor Haddad' } },
    { kind: 'create', at: '2026-02-11T13:40:00Z', by: { pseudonym: 'p-2', name: 'Jordan Weber' } },
  ];
  const t = (key: string) => `[${key}]`;

  it('words each line with who, what and when: ago for today, the date otherwise', () => {
    const [retired, created] = catalogHistory(lines, t, 'en', new Date('2026-11-26T10:00:00Z'));
    expect(retired.who).toBe('Noor Haddad');
    expect(retired.what).toBe('[catalogs.history.retire]');
    expect(retired.when).toMatch(/hours? ago/);
    expect(retired.datetime).toBe('2026-11-26T08:00:00Z');
    expect(created.what).toBe('[catalogs.history.create]');
    expect(created.when).toMatch(/2026/);
    expect(created.release).toBeUndefined();
    expect(retired.key).not.toBe(created.key);
  });
});
