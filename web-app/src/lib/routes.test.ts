import { describe, expect, it } from 'vitest';
import canonical from '../main/resources/META-INF/audit-notary/canonical-addresses.json';
import {
  CATEGORY_GRAMMAR,
  CATEGORY_ROUTES,
  LENSES,
  OUTSIDE_ROUTES,
  ROUTES,
  checkReturn,
  MAX_QUERY_LENGTH,
  MAX_RETURN_LENGTH,
  compileAddresses,
  compileForm,
  compileGrammar,
  compileQueries,
  formatAddress,
  isAppAddress,
  isOutsideShell,
  lensAddress,
  isLens,
  lensOf,
  parseAddress,
  parseHref,
  routeTitleKey,
  routesUnder,
  splitForm,
} from './routes';
import { MODULE_GRAMMARS } from './modules/grammar';
import { moduleOfRoute } from './modules/registry';
import { PAYMENTS, PAYMENTS_2026_Q2, paymentsPractice } from './test/sammIds';
import { ALEX_EXAMPLE } from './test/personIds';

/** ULIDs in the place of the id of a scope and of two of its assessments: the grammar reads them as ids. */
const SCOPE_ULID = '01JZC1D3F5H7K9N1Q3S5V7X9Z2';
const EARLIER_ULID = '01JZD2F4H6K8N0Q2S4V6X8Z0C3';
const LATER_ULID = '01JZD3G5J7M9P1R3T5W7Y9B1D4';

describe('parseAddress', () => {
  it.each([
    ['/', 'due', {}],
    ['/welcome', 'welcome', {}],
    ['/samm', 'samm', {}],
    ['/samm/scope/payments', 'samm.scope', { scope: 'payments' }],
    [
      '/samm/scope/payments/assessment/2026-q4',
      'samm.assessment',
      { scope: 'payments', assessment: '2026-q4' },
    ],
    [
      '/samm/scope/payments/assessment/2026-q4/practice/sm',
      'samm.practice',
      { scope: 'payments', assessment: '2026-q4', practice: 'sm' },
    ],
    [
      '/samm/scope/payments/assessment/2026-q4/release',
      'samm.release',
      { scope: 'payments', assessment: '2026-q4' },
    ],
    [
      '/threat-models/service/gateway/model/checkout',
      'threat-models.model',
      { service: 'gateway', model: 'checkout' },
    ],
    [
      '/incident-reports/year/2026/incident/inc-0007',
      'incidents.incident',
      { year: '2026', incident: 'inc-0007' },
    ],
    ['/isms/risk/R-012', 'isms.risk', { entry: 'R-012' }],
    ['/isms/policy/policy-1', 'isms.document', { type: 'policy', ismsdocument: 'policy-1' }],
    ['/catalogs/team/payments', 'catalogs.entry', { catalog: 'team', id: 'payments' }],
    ['/reports/trends', 'reports.report', { report: 'trends' }],
    ['/settings/appearance', 'settings.section', { section: 'appearance' }],
  ])('reads %s as %s', (path, route, params) => {
    expect(parseAddress(path)).toEqual({ route, params });
  });

  it('treats a trailing slash as the same address', () => {
    expect(parseAddress('/samm/')).toEqual({ route: 'samm', params: {} });
  });

  it.each([
    '/Unknown',
    '/incident-reports/year/2026/incident',
    '/incident-reports/Year/2026',
    '/samm/Scope/payments',
    '/samm/a/b/c/d',
    '//evil',
  ])('answers null for %s', (path) => {
    expect(parseAddress(path)).toBeNull();
  });

  it.each([
    '/samm/payments',
    '/samm/new',
    '/samm/payments/2026-q4',
    '/samm/payments/new',
    '/samm/payments/2026-q4/sm',
    '/samm/payments/2026-q4/release',
    '/samm/scope',
    '/samm/scope/payments/assessment',
    '/samm/scope/payments/assessment/2026-q4/practice',
    '/samm/scope/payments/release',
    '/samm/scope/payments/assessment/2026-q4/release/x',
    '/samm/scope/payments/target/x',
  ])('reads no address of SAMM outside its grammar: %s', (path) => {
    expect(parseAddress(path)).toBeNull();
    expect(isAppAddress(path)).toBe(false);
  });

  it('passes the form of an address the grammar does not read through the return check, and offers no link to it', () => {
    expect(checkReturn('/samm/payments/2026-q4')).toBe('/samm/payments/2026-q4');
    expect(isAppAddress('/samm/payments/2026-q4')).toBe(false);
  });

  it('reads an id of SAMM in upper case, as the pattern of an id admits it', () => {
    expect(parseAddress('/samm/scope/Payments')).toEqual({
      route: 'samm.scope',
      params: { scope: 'Payments' },
    });
  });

  it('reads the ULID of a scope and of an assessment as their ids', () => {
    const address = `/samm/scope/${SCOPE_ULID}/assessment/${LATER_ULID}/practice/sm`;
    expect(parseAddress(address)).toEqual({
      route: 'samm.practice',
      params: { scope: SCOPE_ULID, assessment: LATER_ULID, practice: 'sm' },
    });
    expect(checkReturn(address)).toBe(address);
    expect(isAppAddress(`/samm/scope/${SCOPE_ULID}/assessment/${LATER_ULID}/release`)).toBe(true);
  });
});

describe('formatAddress', () => {
  it('writes every route back to the path it was read from', () => {
    const samples = [
      '/',
      '/samm/scope/payments/assessment/2026-q4/practice/sm',
      '/incident-reports/year/2026/incident/inc-0007/release',
      '/catalogs/role',
    ];
    for (const path of samples) {
      const address = parseAddress(path);
      expect(address).not.toBeNull();
      expect(formatAddress(address!)).toBe(path);
    }
  });

  it('refuses an unknown route, a missing value and a value the pattern does not admit', () => {
    expect(() => formatAddress({ route: 'nope', params: {} })).toThrow('unknown route');
    expect(() => formatAddress({ route: 'samm.scope', params: {} })).toThrow('missing value');
    expect(() => formatAddress({ route: 'incidents.year', params: { year: '20/26' } })).toThrow(
      'value refused',
    );
  });
});

describe('lenses', () => {
  it('give every lens an address and a title', () => {
    for (const lens of LENSES) {
      expect(parseAddress(lensAddress(lens))?.route).toBe(lens);
      expect(routeTitleKey(lens)).toBe(`lens.${lens}`);
    }
  });

  it('map routes to their lens', () => {
    expect(LENSES).toEqual(['due', 'catalogs', 'reports', 'settings']);
    expect(lensOf('catalogs.entry')).toBe('catalogs');
    expect(isLens('reports')).toBe(true);
    // The modules and the document categories are entries of the configuration, no lenses of the code.
    for (const route of ['samm.practice', 'incidents', 'isms.risk', 'categories.new']) {
      expect(lensOf(route), route).toBeNull();
    }
    expect(lensOf('welcome')).toBeNull();
    expect(routeTitleKey('welcome')).toBe('lens.welcome');
    expect(routeTitleKey('samm.release')).toBe('lens.release');
    expect(routeTitleKey('other')).toBe('error.not-found.title');
  });

  it('list a route id once', () => {
    expect(new Set(ROUTES).size).toBe(ROUTES.length);
  });

  it('compile placeholders with their own pattern or the default segment', () => {
    const [compiled] = compileAddresses({
      segment: '[a-z]+',
      params: { n: '[0-9]+' },
      addresses: [{ route: 'x', pattern: '/x/{n}/{name}' }],
    });
    expect(compiled.names).toEqual(['n', 'name']);
    expect(compiled.regex.test('/x/12/abc')).toBe(true);
    expect(compiled.regex.test('/x/ab/abc')).toBe(false);
  });
});

describe('the addresses outside the shell', () => {
  it.each([
    ['/login', 'login'],
    ['/signed-out', 'signed-out'],
    ['/login-problem', 'login-problem'],
  ])('routes %s as %s and writes it back', (path, route) => {
    expect(parseAddress(path)).toEqual({ route, params: {} });
    expect(formatAddress({ route, params: {} })).toBe(path);
    expect(isOutsideShell(route)).toBe(true);
    expect(routeTitleKey(route)).toBe(`${route}.title`);
    expect(lensOf(route)).toBeNull();
  });

  it('are no canonical addresses: not among the routes, never a valid return', () => {
    // The inventory is the bundled definition's own; the three public routes are pinned by the contract tests above.
    expect(OUTSIDE_ROUTES).toEqual(canonical.outsideShell.map((entry) => entry.route));
    expect(OUTSIDE_ROUTES.length).toBeGreaterThan(0);
    for (const route of OUTSIDE_ROUTES) {
      expect(ROUTES).not.toContain(route);
    }
    expect(isOutsideShell('due')).toBe(false);
    expect(isOutsideShell(null)).toBe(false);
  });

  it('compile from their own section, and an absent section is empty', () => {
    const file = {
      segment: '[a-z]+',
      params: {},
      addresses: [{ route: 'x', pattern: '/x' }],
      outsideShell: [{ route: 'y', pattern: '/y' }],
    };
    expect(compileAddresses(file, 'outsideShell').map((entry) => entry.route)).toEqual(['y']);
    expect(compileAddresses({ ...file, outsideShell: undefined }, 'outsideShell')).toEqual([]);
  });
});

describe('checkReturn', () => {
  it.each([
    '/',
    '/samm/scope/payments/assessment/2026-q4',
    '/settings/appearance',
    '/incident-reports/year/2026/incident/inc-0007',
  ])('lets the canonical address %s pass', (address) => {
    expect(checkReturn(address)).toBe(address);
  });

  it.each([
    null,
    undefined,
    '',
    'samm',
    '//evil.example/x',
    'https://evil.example/',
    '/samm\\x',
    '/samm/scope/x\u0007',
    '/Unknown',
    '/samm/scope/payments?x=1',
    '/login',
    '/signed-out',
    '/login-problem',
  ])('replaces %j by the start page', (candidate) => {
    expect(checkReturn(candidate)).toBe('/');
  });
});

describe('the directory and the catalogs', () => {
  it.each([
    ['/catalogs', 'catalogs', {}],
    ['/catalogs/service', 'catalogs.catalog', { catalog: 'service' }],
    ['/catalogs/service/new', 'catalogs.new', { catalog: 'service' }],
    ['/catalogs/service/payment-api', 'catalogs.entry', { catalog: 'service', id: 'payment-api' }],
    ['/directory/import', 'catalogs.import', {}],
    ['/directory/persons', 'catalogs.persons', {}],
    ['/settings/profile', 'settings.profile', {}],
    ['/settings/appearance', 'settings.section', { section: 'appearance' }],
  ])('reads %s as %s and writes it back', (path, route, params) => {
    expect(parseAddress(path)).toEqual({ route, params });
    expect(formatAddress({ route, params })).toBe(path);
    expect(checkReturn(path)).toBe(path);
  });

  it('keeps the administration pages in the lens Catalogs and the own entry in Settings', () => {
    expect(lensOf('catalogs.import')).toBe('catalogs');
    expect(lensOf('catalogs.persons')).toBe('catalogs');
    expect(lensOf('catalogs.new')).toBe('catalogs');
    expect(lensOf('settings.profile')).toBe('settings');
  });

  it('reads the routes under /catalogs from the canonical addresses, without the directory pages', () => {
    expect(routesUnder('catalogs')).toEqual([
      'catalogs',
      'catalogs.catalog',
      'catalogs.new',
      'catalogs.entry',
    ]);
    expect(routesUnder('directory')).toEqual(['catalogs.import', 'catalogs.persons']);
    expect(routesUnder('catalog')).toEqual([]);
  });

  it('never reads an address of /directory as a catalog address', () => {
    expect(parseAddress('/directory/import')?.route).not.toBe('catalogs.entry');
    expect(parseAddress('/directory')).toBeNull();
    expect(parseAddress('/directory/other')).toBeNull();
    expect(parseAddress('/catalogs/import/backstage')?.route).toBe('catalogs.entry');
  });
});

describe('the SAMM completion', () => {
  it.each([
    ['/samm/scope/new', 'samm.new', {}],
    ['/samm/scope/payments/assessment/new', 'samm.assessment.new', { scope: 'payments' }],
    ['/samm/scope/payments', 'samm.scope', { scope: 'payments' }],
    [
      '/samm/scope/payments/assessment/2026-q4',
      'samm.assessment',
      { scope: 'payments', assessment: '2026-q4' },
    ],
    [
      '/samm/scope/payments/assessment/2026-q4/release',
      'samm.release',
      { scope: 'payments', assessment: '2026-q4' },
    ],
    [
      '/samm/scope/payments/assessment/2026-q4/practice/new',
      'samm.practice',
      { scope: 'payments', assessment: '2026-q4', practice: 'new' },
    ],
  ])('reads %s as %s and writes it back', (path, route, params) => {
    expect(parseAddress(path)).toEqual({ route, params });
    expect(formatAddress({ route, params })).toBe(path);
    expect(checkReturn(path)).toBe(path);
  });

  it('keeps both new pages in the lens SAMM and reads them before the scope and the assessment', () => {
    expect(moduleOfRoute('samm.new')?.id).toBe('samm');
    expect(moduleOfRoute('samm.assessment.new')?.id).toBe('samm');
    expect(ROUTES.indexOf('samm.new')).toBeLessThan(ROUTES.indexOf('samm.scope'));
    expect(ROUTES.indexOf('samm.assessment.new')).toBeLessThan(ROUTES.indexOf('samm.assessment'));
  });

  it('reserves new as a scope and as an assessment: it is never read as an id', () => {
    expect(parseAddress('/samm/scope/new')?.route).toBe('samm.new');
    expect(parseAddress('/samm/scope/payments/assessment/new')?.route).toBe('samm.assessment.new');
    expect(parseAddress('/samm/scope/new/assessment/2026-q4')?.params.scope).toBe('new');
    expect(parseAddress('/samm/scope/new/')?.route).toBe('samm.new');
    expect(() => formatAddress({ route: 'samm.scope', params: { scope: 'new' } })).toThrow(
      /value refused by samm.scope/,
    );
    expect(() =>
      formatAddress({ route: 'samm.assessment', params: { scope: 'payments', assessment: 'new' } }),
    ).toThrow(/value refused by samm.assessment/);
  });

  it('admits no query on the new pages in the router; the return check, of the form only, lets a name of the rule pass', () => {
    expect(parseAddress('/samm/scope/new', '?at=v1')).toEqual({ route: 'samm.new', params: {} });
    // The check of a return knows the form and no grammar: a name of the rule passes it, and the router drops it.
    expect(checkReturn('/samm/scope/new?at=v1')).toBe('/samm/scope/new?at=v1');
    expect(formatAddress({ route: 'samm.new', params: {}, query: { at: 'v1' } })).toBe(
      '/samm/scope/new',
    );
    expect(checkReturn('/samm/scope/payments/assessment/new?kind=x')).toBe('/');
  });
});

describe('the threat models', () => {
  it.each([
    ['/threat-models', '', 'threat-models', {}, undefined],
    [
      '/threat-models/service/payment-api',
      '',
      'threat-models.service',
      { service: 'payment-api' },
      undefined,
    ],
    [
      '/threat-models/service/payment-api/model/new',
      '',
      'threat-models.new',
      { service: 'payment-api' },
      undefined,
    ],
    [
      '/threat-models/service/payment-api/model/new',
      '?recipe=stride-light',
      'threat-models.new',
      { service: 'payment-api' },
      { recipe: 'stride-light' },
    ],
    [
      '/threat-models/service/payment-api/model/checkout-flow',
      '',
      'threat-models.model',
      { service: 'payment-api', model: 'checkout-flow' },
      undefined,
    ],
    [
      '/threat-models/service/payment-api/model/checkout-flow',
      '?at=v2',
      'threat-models.model',
      { service: 'payment-api', model: 'checkout-flow' },
      { at: 'v2' },
    ],
    [
      '/threat-models/service/payment-api/model/checkout-flow/release',
      '',
      'threat-models.release',
      { service: 'payment-api', model: 'checkout-flow' },
      undefined,
    ],
  ])('reads %s%s as %s', (path, search, route, params, query) => {
    const address = parseAddress(path, search);
    expect(address?.route).toBe(route);
    expect(address?.params).toEqual(params);
    if (query) {
      expect(address?.query).toEqual(query);
    } else {
      expect(address).not.toHaveProperty('query');
    }
  });

  it('reads the new page before the model, so that new is never a model', () => {
    expect(ROUTES.indexOf('threat-models.new')).toBeLessThan(ROUTES.indexOf('threat-models.model'));
    expect(parseAddress('/threat-models/service/payment-api/model/new')?.route).toBe(
      'threat-models.new',
    );
    expect(parseAddress('/threat-models/service/new')?.params).toEqual({ service: 'new' });
    expect(parseAddress('/threat-models/service/new')?.route).toBe('threat-models.service');
    // Below the place of the new page, `new` is an id like any other: the release of a model of that id is read.
    expect(parseAddress('/threat-models/service/payment-api/model/new/release')).toEqual({
      route: 'threat-models.release',
      params: { service: 'payment-api', model: 'new' },
    });
    expect(parseAddress('/threat-models/service/payment-api/model/new-2')?.params).toEqual({
      service: 'payment-api',
      model: 'new-2',
    });
    expect(parseAddress('/threat-models/service/payment-api/model/new-2/release')?.route).toBe(
      'threat-models.release',
    );
    expect(moduleOfRoute('threat-models.new')?.id).toBe('threat-models');
    expect(routesUnder('threat-models')).toEqual(
      expect.arrayContaining([
        'threat-models',
        'threat-models.service',
        'threat-models.new',
        'threat-models.model',
        'threat-models.release',
      ]),
    );
  });

  it('writes the admitted names, each encoded, and refuses a value that breaks its pattern', () => {
    expect(
      formatAddress({
        route: 'threat-models.new',
        params: { service: 'payment-api' },
        query: { recipe: 'stride-light' },
      }),
    ).toBe('/threat-models/service/payment-api/model/new?recipe=stride-light');
    expect(formatAddress({ route: 'threat-models.new', params: { service: 'payment-api' } })).toBe(
      '/threat-models/service/payment-api/model/new',
    );
    expect(
      formatAddress({
        route: 'threat-models.model',
        params: { service: 'payment-api', model: 'checkout-flow' },
        query: { at: 'v2' },
      }),
    ).toBe('/threat-models/service/payment-api/model/checkout-flow?at=v2');
    expect(() =>
      formatAddress({
        route: 'threat-models.new',
        params: { service: 'payment-api' },
        query: { recipe: 'Stride Light' },
      }),
    ).toThrow('query value refused');
  });

  it('ignores a name the address does not admit and refuses a bad or repeated value', () => {
    expect(parseAddress('/threat-models/service/payment-api/model/new', '?kind=x')).toEqual({
      route: 'threat-models.new',
      params: { service: 'payment-api' },
    });
    expect(parseAddress('/threat-models/service/payment-api/model/new', '?recipe=A')).toBeNull();
    expect(
      parseAddress('/threat-models/service/payment-api/model/new', '?recipe=a&recipe=b'),
    ).toBeNull();
    expect(
      parseAddress('/threat-models/service/payment-api/model/checkout-flow', '?at=zzz'),
    ).toBeNull();
    expect(parseAddress('/threat-models/service/payment-api', '?recipe=a')).toEqual({
      route: 'threat-models.service',
      params: { service: 'payment-api' },
    });
  });

  it.each([
    '/threat-models',
    '/threat-models/service/payment-api',
    '/threat-models/service/payment-api/model/new',
    '/threat-models/service/payment-api/model/new?recipe=stride-light',
    '/threat-models/service/payment-api/model/checkout-flow',
    '/threat-models/service/payment-api/model/checkout-flow?at=v2',
    '/threat-models/service/payment-api/model/checkout-flow?at=4be0c3a',
    '/threat-models/service/payment-api/model/checkout-flow/release',
  ])('lets %s pass as a return', (address) => {
    expect(checkReturn(address)).toBe(address);
  });

  it.each([
    '/threat-models/service/payment-api/model/new?recipe=',
    '/threat-models/service/payment-api/model/new?recipe=Stride',
    '/threat-models/service/payment-api/model/new?recipe=a&recipe=b',
    '/threat-models/service/payment-api/model/new#x',
    '/threat-models/service/payment-api/model/checkout-flow?at=zzz',
    '/threat-models/service/payment-api?kind=policy',
    '/threat-models/Service/payment-api',
  ])('replaces %s by the start page', (candidate) => {
    expect(checkReturn(candidate)).toBe('/');
  });

  // The return check knows the form and no grammar: a query name of the rule passes on every address of the form.
  it.each([
    [
      '/threat-models/service/payment-api/model/new?at=v1',
      '/threat-models/service/payment-api/model/new',
    ],
    [
      '/threat-models/service/payment-api/model/checkout-flow?recipe=stride-light',
      '/threat-models/service/payment-api/model/checkout-flow',
    ],
    [
      '/threat-models/service/payment-api/model/checkout-flow/release?at=v1',
      '/threat-models/service/payment-api/model/checkout-flow/release',
    ],
    [
      '/threat-models/service/payment-api?recipe=stride-light',
      '/threat-models/service/payment-api',
    ],
    ['/threat-models?at=v1', '/threat-models'],
  ])(
    'lets %s pass as a return, and the router reads it without the query',
    (candidate, written) => {
      expect(checkReturn(candidate)).toBe(candidate);
      const [path, search] = candidate.split('?');
      const address = parseAddress(path, `?${search}`);
      expect(address).not.toBeNull();
      expect(formatAddress(address!)).toBe(written);
    },
  );

  it.each([
    '/threat-models/payment-api',
    '/threat-models/payment-api/checkout-flow',
    '/threat-models/payment-api/checkout-flow/release',
    '/threat-models/payment-api/new',
    '/threat-models/service',
    '/threat-models/service/payment-api/model',
    '/threat-models/service/payment-api/checkout-flow',
  ])('reads %s, the earlier form or a path outside the grammar, as no address', (path) => {
    expect(parseAddress(path)).toBeNull();
    expect(isAppAddress(path)).toBe(false);
    // It has the form all the same, and the check of a return knows nothing else.
    expect(checkReturn(path)).toBe(path);
  });

  it('reads an id of the threat models in upper case, as the pattern of an id admits it', () => {
    expect(parseAddress('/threat-models/service/Payment-API/model/Checkout-Flow')).toEqual({
      route: 'threat-models.model',
      params: { service: 'Payment-API', model: 'Checkout-Flow' },
    });
  });
});

describe('the incidents', () => {
  const ULID = '01JZA4N7KQ3V8M2D6X9C1B5T0E';

  it.each([
    ['/incident-reports', '', 'incidents', {}, undefined],
    ['/incident-reports/year/2026', '', 'incidents.year', { year: '2026' }, undefined],
    ['/incident-reports/year/2026/new', '', 'incidents.new', { year: '2026' }, undefined],
    [
      `/incident-reports/year/2026/incident/${ULID}`,
      '',
      'incidents.incident',
      { year: '2026', incident: ULID },
      undefined,
    ],
    [
      `/incident-reports/year/2026/incident/${ULID}`,
      '?stage=notifications',
      'incidents.incident',
      { year: '2026', incident: ULID },
      { stage: 'notifications' },
    ],
    [
      `/incident-reports/year/2026/incident/${ULID}`,
      '?at=v1&stage=review',
      'incidents.incident',
      { year: '2026', incident: ULID },
      { at: 'v1', stage: 'review' },
    ],
    [
      `/incident-reports/year/2026/incident/${ULID}/release`,
      '',
      'incidents.release',
      { year: '2026', incident: ULID },
      undefined,
    ],
  ])('reads %s%s as %s', (path, search, route, params, query) => {
    const address = parseAddress(path, search);
    expect(address?.route).toBe(route);
    expect(address?.params).toEqual(params);
    if (query) {
      expect(address?.query).toEqual(query);
    } else {
      expect(address).not.toHaveProperty('query');
    }
  });

  it('reads the new page of a year and an incident at places of their own, so that neither is taken for the other', () => {
    expect(parseAddress('/incident-reports/year/2026/new')?.route).toBe('incidents.new');
    for (const [path, route] of [
      ['/incident-reports/year/2026/incident/new', 'incidents.incident'],
      ['/incident-reports/year/2026/incident/new/release', 'incidents.release'],
    ]) {
      const address = parseAddress(path);
      expect(address, path).toEqual({ route, params: { year: '2026', incident: 'new' } });
      expect(formatAddress(address!)).toBe(path);
    }
    expect(parseAddress('/incident-reports/year/2026/new/release')).toBeNull();
    expect(parseAddress('/incident-reports/year/2026/incident/new-2')?.params).toEqual({
      year: '2026',
      incident: 'new-2',
    });
    expect(parseAddress('/incident-reports/year/2026/incident/new-2/release')?.route).toBe(
      'incidents.release',
    );
    expect(parseAddress('/incident-reports/year/2026/incident/NEW')?.route).toBe(
      'incidents.incident',
    );
    expect(moduleOfRoute('incidents.new')?.id).toBe('incident-reports');
    expect(routesUnder('incident-reports')).toEqual(
      MODULE_GRAMMARS['incident-reports'].map(({ route }) => route),
    );
    expect(routesUnder('incident-reports')).toContain('incidents');
    expect(routesUnder('incident-reports')).toContain('incidents.release');
    for (const route of routesUnder('incident-reports')) {
      expect(moduleOfRoute(route)?.id, route).toBe('incident-reports');
    }
  });

  it('writes the admitted names in the order of the file and refuses a bad value', () => {
    expect(
      formatAddress({
        route: 'incidents.incident',
        params: { year: '2026', incident: ULID },
        query: { stage: 'review', at: 'v1' },
      }),
    ).toBe(`/incident-reports/year/2026/incident/${ULID}?at=v1&stage=review`);
    expect(formatAddress({ route: 'incidents.new', params: { year: '2026' } })).toBe(
      '/incident-reports/year/2026/new',
    );
    expect(() =>
      formatAddress({
        route: 'incidents.incident',
        params: { year: '2026', incident: ULID },
        query: { stage: 'Privacy Assessment' },
      }),
    ).toThrow('query value refused');
  });

  it('ignores a name the address does not admit and refuses a bad or repeated value', () => {
    expect(parseAddress('/incident-reports/year/2026/new', '?stage=review')).toEqual({
      route: 'incidents.new',
      params: { year: '2026' },
    });
    expect(
      parseAddress(`/incident-reports/year/2026/incident/${ULID}`, '?stage=Review'),
    ).toBeNull();
    expect(
      parseAddress(`/incident-reports/year/2026/incident/${ULID}`, '?stage=a&stage=b'),
    ).toBeNull();
    expect(parseAddress(`/incident-reports/year/2026/incident/${ULID}`, '?at=zzz')).toBeNull();
    expect(parseAddress('/incident-reports/year/2026', '?stage=review')).toEqual({
      route: 'incidents.year',
      params: { year: '2026' },
    });
  });

  it.each([
    '/incident-reports',
    '/incident-reports/year/2026',
    '/incident-reports/year/2026/new',
    `/incident-reports/year/2026/incident/${ULID}`,
    `/incident-reports/year/2026/incident/${ULID}?stage=notifications`,
    `/incident-reports/year/2026/incident/${ULID}?at=v1`,
    `/incident-reports/year/2026/incident/${ULID}?stage=review&at=4be0c3a`,
    `/incident-reports/year/2026/incident/${ULID}/release`,
    '/incident-reports/year/2026/incident/inc-0007',
  ])('lets %s pass as a return', (address) => {
    expect(checkReturn(address)).toBe(address);
  });

  it.each([
    '/incident-reports/year/2026/new#x',
    `/incident-reports/year/2026/incident/${ULID}?stage=`,
    `/incident-reports/year/2026/incident/${ULID}?stage=Review`,
    `/incident-reports/year/2026/incident/${ULID}?stage=a&stage=b`,
    `/incident-reports/year/2026/incident/${ULID}?at=zzz`,
    '/incident-reports/Year/2026',
  ])('replaces %s by the start page', (candidate) => {
    expect(checkReturn(candidate)).toBe('/');
  });

  // The return check knows the form and no grammar: a query name of the rule passes on every address of the form.
  it.each([
    ['/incident-reports/year/2026/new?stage=review', '/incident-reports/year/2026/new'],
    [
      `/incident-reports/year/2026/incident/${ULID}?recipe=stride`,
      `/incident-reports/year/2026/incident/${ULID}`,
    ],
    [
      `/incident-reports/year/2026/incident/${ULID}/release?stage=review`,
      `/incident-reports/year/2026/incident/${ULID}/release`,
    ],
    ['/incident-reports/year/2026?stage=review', '/incident-reports/year/2026'],
    ['/incident-reports?at=v1', '/incident-reports'],
  ])(
    'lets %s pass as a return, and the router reads it without the query',
    (candidate, written) => {
      expect(checkReturn(candidate)).toBe(candidate);
      const [path, search] = candidate.split('?');
      const address = parseAddress(path, `?${search}`);
      expect(address).not.toBeNull();
      expect(address).not.toHaveProperty('query');
      expect(formatAddress(address!)).toBe(written);
    },
  );

  // `incidents` is no module and no listed address: such a path has the form of an address of a document category of
  // that id, which the delivered configuration and the scenarios do not have: the view of a category answers it with the
  // not-found view.
  it.each([
    ['/incidents', 'categories.category'],
    ['/incidents/2026/new', 'categories.new'],
    [`/incidents/2026/${ULID}`, 'categories.document'],
    [`/incidents/2026/${ULID}/release`, 'categories.release'],
  ])('reads %s, the earlier form, as no address of the incident reports', (path, route) => {
    const address = parseAddress(path);
    expect(address?.route).toBe(route);
    expect(address?.params.category).toBe('incidents');
    expect(moduleOfRoute(address!.route)).toBeNull();
  });

  it.each([
    '/incident-reports/year/2026/new/release',
    '/incidents/2026',
    '/incident-reports/2026',
    `/incident-reports/2026/${ULID}`,
    `/incident-reports/year/2026/${ULID}`,
    '/incident-reports/year/2026/inc-0007',
    '/incident-reports/year',
    '/incident-reports/year/2026/incident',
    `/incident-reports/year/2026/incident/${ULID}/stage/review`,
    `/incident-reports/incident/${ULID}`,
  ])('reads no address of the incident reports outside the grammar: %s', (path) => {
    expect(parseAddress(path)).toBeNull();
    expect(isAppAddress(path)).toBe(false);
  });
});

describe('the ISMS lens', () => {
  const DOCUMENT = '01JZB1C3E5G7J9M1P3R5T7W9Y2';
  const GAP = paymentsPractice(PAYMENTS_2026_Q2, 'st');
  const GAP_WITH_COLON = 'samm-assessments:assessment/payments-2026-q2#st';
  const THREAT = 'threat-models/service/payment-api/model/checkout-flow/threat/T-03';
  const THREAT_WITH_COLON = 'threat-models:threat-model/payment-api-checkout-flow#T-03';

  it.each([
    ['/isms', '', 'isms', {}, undefined],
    ['/isms/risk', '', 'isms.risks', {}, undefined],
    ['/isms/risk/new', '', 'isms.risks.new', {}, undefined],
    ['/isms/risk/R-043', '', 'isms.risk', { entry: 'R-043' }, undefined],
    ['/isms/risk/R-004', '?at=v2', 'isms.risk', { entry: 'R-004' }, { at: 'v2' }],
    ['/isms/risk/R-018/release', '', 'isms.risk.release', { entry: 'R-018' }, undefined],
    ['/isms/risk/R-004/compare', '', 'isms.risk.compare', { entry: 'R-004' }, undefined],
    [
      '/isms/risk/R-004/compare',
      '?from=v2&to=v3',
      'isms.risk.compare',
      { entry: 'R-004' },
      { from: 'v2', to: 'v3' },
    ],
    ['/isms/documents', '', 'isms.documents', {}, undefined],
    ['/isms/new', '', 'isms.documents.new', {}, undefined],
    ['/isms/policy', '', 'isms.documents.type', { type: 'policy' }, undefined],
    ['/isms/isms-scope', '', 'isms.documents.type', { type: 'isms-scope' }, undefined],
    ['/isms/audit-report/new', '', 'isms.documents.type.new', { type: 'audit-report' }, undefined],
    [
      `/isms/policy/${DOCUMENT}`,
      '',
      'isms.document',
      { type: 'policy', ismsdocument: DOCUMENT },
      undefined,
    ],
    [
      `/isms/policy/${DOCUMENT}`,
      '?at=v2',
      'isms.document',
      { type: 'policy', ismsdocument: DOCUMENT },
      { at: 'v2' },
    ],
    [
      `/isms/management-review/${DOCUMENT}/compare`,
      '',
      'isms.document.compare',
      { type: 'management-review', ismsdocument: DOCUMENT },
      undefined,
    ],
    [
      `/isms/policy/${DOCUMENT}/compare`,
      '?from=v1&to=v3',
      'isms.document.compare',
      { type: 'policy', ismsdocument: DOCUMENT },
      { from: 'v1', to: 'v3' },
    ],
    [
      `/isms/policy/${DOCUMENT}/release`,
      '',
      'isms.document.release',
      { type: 'policy', ismsdocument: DOCUMENT },
      undefined,
    ],
  ])('reads %s%s as %s', (path, search, route, params, query) => {
    const address = parseAddress(path, search);
    expect(address?.route).toBe(route);
    expect(address?.params).toEqual(params);
    if (query) {
      expect(address?.query).toEqual(query);
    } else {
      expect(address).not.toHaveProperty('query');
    }
  });

  it('reads the new pages before the entry and the document, so that new is never one', () => {
    expect(ROUTES.indexOf('isms.risks.new')).toBeLessThan(ROUTES.indexOf('isms.risk'));
    expect(ROUTES.indexOf('isms.documents.new')).toBeLessThan(ROUTES.indexOf('isms.document'));
    // The register, the list of every type and the choice of a type are read before a type, so that none is one.
    expect(ROUTES.indexOf('isms.risks')).toBeLessThan(ROUTES.indexOf('isms.documents.type'));
    expect(ROUTES.indexOf('isms.documents')).toBeLessThan(ROUTES.indexOf('isms.documents.type'));
    expect(ROUTES.indexOf('isms.documents.new')).toBeLessThan(
      ROUTES.indexOf('isms.documents.type'),
    );
    expect(ROUTES.indexOf('isms.documents.type.new')).toBeLessThan(ROUTES.indexOf('isms.document'));
    expect(parseAddress('/isms/risk/new')?.route).toBe('isms.risks.new');
    // Below the place of the new page, `new` is an id like any other: the release and the comparison of an entry of
    // that id are read.
    expect(parseAddress('/isms/risk/new/release')).toEqual({
      route: 'isms.risk.release',
      params: { entry: 'new' },
    });
    expect(parseAddress('/isms/risk/new/compare')).toEqual({
      route: 'isms.risk.compare',
      params: { entry: 'new' },
    });
    expect(parseAddress('/isms/risk/new-2')?.params).toEqual({ entry: 'new-2' });
    expect(parseAddress('/isms/risk/new-2/release')?.route).toBe('isms.risk.release');
    expect(parseAddress('/isms/new')?.route).toBe('isms.documents.new');
    expect(parseAddress('/isms/policy/new')).toEqual({
      route: 'isms.documents.type.new',
      params: { type: 'policy' },
    });
    // The same below a type: the module ISMS answers a document `new` with the not-found view.
    expect(parseAddress('/isms/policy/new/release')).toEqual({
      route: 'isms.document.release',
      params: { type: 'policy', ismsdocument: 'new' },
    });
    expect(parseAddress('/isms/policy/new/compare')).toEqual({
      route: 'isms.document.compare',
      params: { type: 'policy', ismsdocument: 'new' },
    });
    expect(parseAddress('/isms/policy/new-2')?.params).toEqual({
      type: 'policy',
      ismsdocument: 'new-2',
    });
    expect(parseAddress('/isms/policy/NEW')?.route).toBe('isms.document');
    // `new` at the place of a type is a type by its form, which the ISMS does not have.
    expect(parseAddress('/isms/new/new')).toEqual({
      route: 'isms.documents.type.new',
      params: { type: 'new' },
    });
    expect(parseAddress('/isms/new/release')).toEqual({
      route: 'isms.document',
      params: { type: 'new', ismsdocument: 'release' },
    });
    expect(moduleOfRoute('isms.risks.new')?.id).toBe('isms');
    expect(moduleOfRoute('isms.document.compare')?.id).toBe('isms');
    expect(routeTitleKey('isms.document.release')).toBe('lens.release');
    expect(routesUnder('isms')).toEqual(
      expect.arrayContaining([
        'isms',
        'isms.risks',
        'isms.risks.new',
        'isms.risk',
        'isms.risk.release',
        'isms.risk.compare',
        'isms.documents',
        'isms.documents.new',
        'isms.documents.type',
        'isms.documents.type.new',
        'isms.document',
        'isms.document.compare',
        'isms.document.release',
      ]),
    );
    expect(routesUnder('isms')).toEqual(MODULE_GRAMMARS.isms.map(({ route }) => route));
    for (const route of routesUnder('isms')) {
      expect(moduleOfRoute(route)?.id, route).toBe('isms');
    }
  });

  it('reads an id of the ISMS in upper case, as the pattern of an id admits it, and a type in lower case only', () => {
    expect(parseAddress('/isms/risk/R-004')).toEqual({
      route: 'isms.risk',
      params: { entry: 'R-004' },
    });
    expect(parseAddress('/isms/risk/NEW')).toEqual({
      route: 'isms.risk',
      params: { entry: 'NEW' },
    });
    // The number of a risk is its address as it is written, `R-004`: the same in lower case is an id of its own, which
    // names no risk.
    expect(parseAddress('/isms/risk/r-004')).toEqual({
      route: 'isms.risk',
      params: { entry: 'r-004' },
    });
    expect(parseAddress('/isms/Policy')).toBeNull();
    expect(parseAddress(`/isms/Policy/${DOCUMENT}`)).toBeNull();
    expect(checkReturn('/isms/Policy')).toBe('/');
  });

  // The grammar reads a type by its form and does not know the four of the ISMS: the module answers another one with
  // the not-found view. The earlier form of the addresses of the documents is read that way, as the type `documents`.
  it.each([
    ['/isms/foo', 'isms.documents.type', { type: 'foo' }],
    [`/isms/foo/${DOCUMENT}`, 'isms.document', { type: 'foo', ismsdocument: DOCUMENT }],
    // The earlier form of the addresses of the risks is read as the type `risks`.
    ['/isms/risks', 'isms.documents.type', { type: 'risks' }],
    ['/isms/risks/new', 'isms.documents.type.new', { type: 'risks' }],
    ['/isms/risks/r-018', 'isms.document', { type: 'risks', ismsdocument: 'r-018' }],
    [
      '/isms/risks/r-018/release',
      'isms.document.release',
      { type: 'risks', ismsdocument: 'r-018' },
    ],
    [
      '/isms/risks/r-018/compare',
      'isms.document.compare',
      { type: 'risks', ismsdocument: 'r-018' },
    ],
    ['/isms/documents/new', 'isms.documents.type.new', { type: 'documents' }],
    [`/isms/documents/${DOCUMENT}`, 'isms.document', { type: 'documents', ismsdocument: DOCUMENT }],
    [
      `/isms/documents/${DOCUMENT}/compare`,
      'isms.document.compare',
      { type: 'documents', ismsdocument: DOCUMENT },
    ],
    [
      `/isms/documents/${DOCUMENT}/release`,
      'isms.document.release',
      { type: 'documents', ismsdocument: DOCUMENT },
    ],
    [
      '/isms/documents/new/release',
      'isms.document.release',
      { type: 'documents', ismsdocument: 'new' },
    ],
    [
      '/isms/documents/new/compare',
      'isms.document.compare',
      { type: 'documents', ismsdocument: 'new' },
    ],
  ])(
    'reads %s, a type the ISMS does not have or the earlier form, as %s',
    (path, route, params) => {
      expect(parseAddress(path)).toEqual({ route, params });
      expect(moduleOfRoute(route)?.id).toBe('isms');
      // It has the form, and the check of a return knows nothing else.
      expect(checkReturn(path)).toBe(path);
    },
  );

  it('reads the earlier form of a document with its query, and the list of the earlier form without one', () => {
    expect(parseAddress(`/isms/documents/${DOCUMENT}`, '?at=v2')).toEqual({
      route: 'isms.document',
      params: { type: 'documents', ismsdocument: DOCUMENT },
      query: { at: 'v2' },
    });
    // `kind` is no name of an address of the ISMS any more: the list of every type is read without it.
    expect(parseAddress('/isms/documents', '?kind=policy')).toEqual({
      route: 'isms.documents',
      params: {},
    });
    expect(parseAddress('/isms/documents/new', '?kind=policy')).toEqual({
      route: 'isms.documents.type.new',
      params: { type: 'documents' },
    });
  });

  it.each([
    `/isms/policy/${DOCUMENT}/release/x`,
    `/isms/policy/${DOCUMENT}/compare/x`,
    `/isms/policy/${DOCUMENT}/x`,
    '/isms/risk/R-004/x',
  ])('reads no address of the ISMS outside the grammar: %s', (path) => {
    expect(parseAddress(path)).toBeNull();
    expect(isAppAddress(path)).toBe(false);
  });

  it('keeps an origin of a gap or a threat as a query value, written percent-encoded', () => {
    const gap = parseAddress('/isms/risk/new', `?origin=${encodeURIComponent(GAP)}`);
    expect(gap).toEqual({ route: 'isms.risks.new', params: {}, query: { origin: GAP } });
    expect(formatAddress({ route: 'isms.risks.new', params: {}, query: { origin: GAP } })).toBe(
      `/isms/risk/new?origin=samm%2Fscope%2F${PAYMENTS}%2Fassessment%2F${PAYMENTS_2026_Q2}%2Fpractice%2Fst`,
    );
    expect(formatAddress({ route: 'isms.risks.new', params: {}, query: { origin: THREAT } })).toBe(
      `/isms/risk/new?origin=${encodeURIComponent(THREAT)}`,
    );
    expect(() =>
      formatAddress({
        route: 'isms.risks.new',
        params: {},
        query: { origin: 'catalogs/service/payment-api' },
      }),
    ).toThrow('query value refused');
  });

  it('writes the admitted names in the order of the file and refuses a bad value', () => {
    expect(
      formatAddress({
        route: 'isms.document.compare',
        params: { type: 'policy', ismsdocument: DOCUMENT },
        query: { to: 'v3', from: 'v1' },
      }),
    ).toBe(`/isms/policy/${DOCUMENT}/compare?from=v1&to=v3`);
    expect(() =>
      formatAddress({
        route: 'isms.document',
        params: { type: 'policy', ismsdocument: DOCUMENT },
        query: { at: 'Latest' },
      }),
    ).toThrow('query value refused');
    // The type is a part of the path: `kind` is no name of an address of the ISMS and is not written.
    expect(formatAddress({ route: 'isms.documents', params: {}, query: { kind: 'Policy' } })).toBe(
      '/isms/documents',
    );
    expect(
      formatAddress({
        route: 'isms.documents.type',
        params: { type: 'policy' },
        query: { kind: 'x' },
      }),
    ).toBe('/isms/policy');
    expect(() =>
      formatAddress({ route: 'isms.documents.type', params: { type: 'Policy' } }),
    ).toThrow();
    expect(() =>
      formatAddress({ route: 'isms.document', params: { ismsdocument: DOCUMENT } }),
    ).toThrow('missing value of type');
  });

  it('ignores a name the address does not admit and refuses a bad or repeated value', () => {
    expect(parseAddress('/isms/risk', '?kind=policy')).toEqual({
      route: 'isms.risks',
      params: {},
    });
    expect(parseAddress('/isms/documents', '?at=v1')).toEqual({
      route: 'isms.documents',
      params: {},
    });
    // `kind` is admitted by no address of the ISMS, so that its value is not looked at.
    expect(parseAddress('/isms/policy', '?kind=Policy')).toEqual({
      route: 'isms.documents.type',
      params: { type: 'policy' },
    });
    expect(parseAddress('/isms/policy', '?kind=a&kind=b')).toEqual({
      route: 'isms.documents.type',
      params: { type: 'policy' },
    });
    expect(parseAddress(`/isms/policy/${DOCUMENT}`, '?from=v1')).toEqual({
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: DOCUMENT },
    });
    expect(parseAddress('/isms/risk/new', '?origin=catalogs%2Fservice%2Fpayment-api')).toBeNull();
    expect(parseAddress(`/isms/policy/${DOCUMENT}`, '?at=zzz')).toBeNull();
    expect(parseAddress(`/isms/policy/${DOCUMENT}`, '?at=v1&at=v2')).toBeNull();
    expect(parseAddress(`/isms/policy/${DOCUMENT}/compare`, '?from=.v1')).toBeNull();
    expect(parseAddress(`/isms/policy/${DOCUMENT}/compare`, '?from=v1&from=v2')).toBeNull();
  });

  it.each([
    '/isms',
    '/isms/risk',
    '/isms/risk/new',
    `/isms/risk/new?origin=${encodeURIComponent(GAP)}`,
    `/isms/risk/new?origin=${encodeURIComponent(THREAT)}`,
    '/isms/risk/R-043',
    '/isms/risk/R-004?at=v3',
    '/isms/risk/R-018/release',
    '/isms/documents',
    '/isms/new',
    '/isms/management-review',
    '/isms/policy/new',
    `/isms/policy/${DOCUMENT}`,
    `/isms/policy/${DOCUMENT}?at=4be0c3a`,
    `/isms/policy/${DOCUMENT}/compare`,
    `/isms/policy/${DOCUMENT}/compare?from=v2&to=v3`,
    `/isms/policy/${DOCUMENT}/release`,
  ])('lets %s pass as a return', (address) => {
    expect(checkReturn(address)).toBe(address);
    const [path, search] = address.split('?');
    expect(formatAddress(parseAddress(path, search ? `?${search}` : '')!)).toBe(address);
  });

  it.each([
    '/isms/risk/new#x',
    '/isms/risk/new?kind=policy',
    '/isms/risk/new?origin=',
    '/isms/risk/new?origin=catalogs%2Fservice%2Fpayment-api',
    `/isms/risk/new?origin=${encodeURIComponent(THREAT_WITH_COLON)}`,
    `/isms/risk/new?origin=${encodeURIComponent(GAP_WITH_COLON)}`,
    `/isms/risk/new?origin=samm%2Fscope%2F${PAYMENTS}%2Fassessment%2F${PAYMENTS_2026_Q2}`,
    '/isms/risk/new?origin=threat-models%2Fservice%2Fpayment-api%2Fmodel%2Fcheckout-flow',
    `/isms/risk/new?origin=${encodeURIComponent(GAP)}&origin=${encodeURIComponent(GAP)}`,
    '/isms/risk/R-004?at=zzz',
    '/isms/risk/R-004?origin=x',
    '/isms/risk?kind=policy',
    '/isms/documents?kind=Policy',
    '/isms/documents?kind=policy',
    '/isms/documents?kind=management-review',
    '/isms/documents/new?kind=policy',
    '/isms/policy?kind=policy',
    '/isms/policy/new?kind=policy',
    `/isms/documents/${DOCUMENT}?kind=policy`,
    `/isms/policy/${DOCUMENT}?kind=policy`,
    `/isms/policy/${DOCUMENT}?at=zzz`,
    `/isms/policy/${DOCUMENT}/compare?from=.v1`,
    `/isms/policy/${DOCUMENT}/compare?from=v1&from=v2`,
    '/isms/Policy',
    `/isms/policy/${DOCUMENT}/release#x`,
  ])('replaces %s by the start page', (candidate) => {
    expect(checkReturn(candidate)).toBe('/');
  });

  // The return check knows the form and no grammar: a query name of the rule passes on every address of the form.
  it.each([
    ['/isms/risk?at=v1', '/isms/risk'],
    ['/isms/risk/R-018/release?at=v1', '/isms/risk/R-018/release'],
    ['/isms/documents?at=v1', '/isms/documents'],
    ['/isms/policy?at=v1', '/isms/policy'],
    ['/isms/policy/new?at=v1', '/isms/policy/new'],
    [`/isms/policy/${DOCUMENT}?from=v1`, `/isms/policy/${DOCUMENT}`],
    [`/isms/policy/${DOCUMENT}/compare?at=v1`, `/isms/policy/${DOCUMENT}/compare`],
    [`/isms/policy/${DOCUMENT}/release?from=v1`, `/isms/policy/${DOCUMENT}/release`],
  ])(
    'lets %s pass as a return, and the router reads it without the query',
    (candidate, written) => {
      expect(checkReturn(candidate)).toBe(candidate);
      const [path, search] = candidate.split('?');
      const address = parseAddress(path, `?${search}`);
      expect(address).not.toBeNull();
      expect(address).not.toHaveProperty('query');
      expect(formatAddress(address!)).toBe(written);
    },
  );

  // `new` below a risk or a document is an id by the form; the module answers it, the return check lets it pass.
  it.each([
    ['/isms/risk/new/release', 'isms.risk.release'],
    ['/isms/policy/new/release', 'isms.document.release'],
    ['/isms/policy/new/compare', 'isms.document.compare'],
  ])('lets %s pass as a return, which the router reads as %s', (candidate, route) => {
    expect(checkReturn(candidate)).toBe(candidate);
    expect(parseAddress(candidate)?.route).toBe(route);
  });
});

describe('the Reports lens', () => {
  it.each([
    ['/reports', '', 'reports', {}],
    ['/reports/samm-trend', '', 'reports.samm-trend', {}],
    ['/reports/samm-trend', '?scope=payments', 'reports.samm-trend', { scope: 'payments' }],
    ['/reports/samm-compare', '', 'reports.samm-compare', {}],
    [
      '/reports/samm-compare',
      '?scope=payments&from=2026-q2&to=2026-q4',
      'reports.samm-compare',
      { scope: 'payments', from: '2026-q2', to: '2026-q4' },
    ],
    ['/reports/samm-trend', `?scope=${SCOPE_ULID}`, 'reports.samm-trend', { scope: SCOPE_ULID }],
    [
      '/reports/samm-compare',
      `?scope=${SCOPE_ULID}&from=${EARLIER_ULID}&to=${LATER_ULID}`,
      'reports.samm-compare',
      { scope: SCOPE_ULID, from: EARLIER_ULID, to: LATER_ULID },
    ],
    ['/reports/threat-evaluation', '', 'reports.threat-evaluation', {}],
    ['/reports/risk-register', '', 'reports.risk-register', {}],
    [
      '/reports/risk-register',
      '?as-of=2026-03-01',
      'reports.risk-register',
      { 'as-of': '2026-03-01' },
    ],
    [
      '/reports/risk-register',
      '?as-of=risks%2FR-012%2Fv2',
      'reports.risk-register',
      { 'as-of': 'risks/R-012/v2' },
    ],
    ['/reports/trends', '', 'reports.report', {}],
  ])('reads %s%s as %s', (path, search, route, query) => {
    const address = parseAddress(path, search);
    expect(address?.route).toBe(route);
    if (route === 'reports.report') {
      expect(address?.params).toEqual({ report: 'trends' });
    } else if (Object.keys(query).length > 0) {
      expect(address?.query).toEqual(query);
    } else {
      expect(address).not.toHaveProperty('query');
    }
  });

  it('keeps every report in the lens Reports, before the generic report address', () => {
    for (const route of [
      'reports.samm-trend',
      'reports.samm-compare',
      'reports.threat-evaluation',
      'reports.risk-register',
    ]) {
      expect(lensOf(route)).toBe('reports');
      expect(routeTitleKey(route)).toBe('lens.reports');
      expect(ROUTES.indexOf(route)).toBeLessThan(ROUTES.indexOf('reports.report'));
    }
    expect(routesUnder('reports')).toEqual([
      'reports',
      'reports.samm-trend',
      'reports.samm-compare',
      'reports.threat-evaluation',
      'reports.risk-register',
      'reports.report',
    ]);
  });

  it('writes the admitted names in the order of the file, each encoded', () => {
    expect(
      formatAddress({
        route: 'reports.samm-compare',
        params: {},
        query: { to: '2026-q4', scope: 'payments', from: '2026-q2' },
      }),
    ).toBe('/reports/samm-compare?scope=payments&from=2026-q2&to=2026-q4');
    expect(
      formatAddress({ route: 'reports.samm-compare', params: {}, query: { scope: 'payments' } }),
    ).toBe('/reports/samm-compare?scope=payments');
    expect(
      formatAddress({
        route: 'reports.risk-register',
        params: {},
        query: { 'as-of': '2026-03-01' },
      }),
    ).toBe('/reports/risk-register?as-of=2026-03-01');
    expect(
      formatAddress({
        route: 'reports.risk-register',
        params: {},
        query: { 'as-of': 'risks/R-012/v2' },
      }),
    ).toBe('/reports/risk-register?as-of=risks%2FR-012%2Fv2');
    expect(formatAddress({ route: 'reports.threat-evaluation', params: {} })).toBe(
      '/reports/threat-evaluation',
    );
    expect(() =>
      formatAddress({ route: 'reports.risk-register', params: {}, query: { 'as-of': '../x' } }),
    ).toThrow('query value refused');
  });

  it('ignores a name the report does not admit and refuses a value that breaks its pattern', () => {
    expect(parseAddress('/reports/samm-trend', '?from=a')).toEqual({
      route: 'reports.samm-trend',
      params: {},
    });
    expect(
      parseAddress('/reports/risk-register', '?scope=payments&as-of=2026-03-01')?.query,
    ).toEqual({
      'as-of': '2026-03-01',
    });
    expect(parseAddress('/reports/threat-evaluation', '?scope=payments')).toEqual({
      route: 'reports.threat-evaluation',
      params: {},
    });
    expect(parseAddress('/reports/samm-compare', '?scope=.payments')).toBeNull();
    expect(parseAddress('/reports/samm-compare', `?scope=${SCOPE_ULID}&to=_x`)).toBeNull();
    expect(parseAddress('/reports/samm-compare', '?from=a&from=b')).toBeNull();
    expect(parseAddress('/reports/risk-register', '?as-of=')).toBeNull();
    expect(parseAddress('/reports/risk-register', '?as-of=%2Fetc')).toBeNull();
    expect(parseAddress('/reports/risk-register', `?as-of=${'a'.repeat(129)}`)).toBeNull();
  });

  it.each([
    '/reports',
    '/reports/samm-trend',
    '/reports/samm-trend?scope=payments',
    '/reports/samm-compare?scope=payments&from=2026-q2&to=2026-q4',
    '/reports/samm-compare?scope=payments',
    `/reports/samm-trend?scope=${SCOPE_ULID}`,
    `/reports/samm-compare?scope=${SCOPE_ULID}&from=${EARLIER_ULID}&to=${LATER_ULID}`,
    '/reports/threat-evaluation',
    '/reports/risk-register',
    '/reports/risk-register?as-of=2026-03-01',
    '/reports/risk-register?as-of=audit-2026-03',
    '/reports/risk-register?as-of=risks%2FR-012%2Fv2',
    '/reports/risk-register?as-of=risks/R-012/v2',
  ])('lets %s pass as a return', (address) => {
    expect(checkReturn(address)).toBe(address);
  });

  it.each([
    '/reports/samm-trend?as-of=2026-03-01',
    '/reports/samm-trend?from=a',
    '/reports/samm-compare?as-of=2026-03-01',
    '/reports/samm-compare?scope=payments&scope=shop',
    '/reports/samm-compare?scope=.payments',
    '/reports/threat-evaluation?scope=payments',
    '/reports/risk-register?scope=payments',
    '/reports/risk-register?as-of=',
    '/reports/risk-register?as-of=%2Fetc',
    '/reports/risk-register?as-of=a&as-of=b',
    '/reports/risk-register?as-of=2026-03-01#x',
    '/reports?as-of=2026-03-01',
  ])('replaces %s by the start page', (candidate) => {
    expect(checkReturn(candidate)).toBe('/');
  });

  it('reads a risk of the register as it was, with the version of its release', () => {
    expect(parseAddress('/isms/risk/R-012', '?at=v2')).toEqual({
      route: 'isms.risk',
      params: { entry: 'R-012' },
      query: { at: 'v2' },
    });
    expect(
      formatAddress({ route: 'isms.risk', params: { entry: 'R-012' }, query: { at: 'v2' } }),
    ).toBe('/isms/risk/R-012?at=v2');
    expect(checkReturn('/isms/risk/R-012?at=v2')).toBe('/isms/risk/R-012?at=v2');
    expect(checkReturn('/isms/risk/R-012?at=zzz')).toBe('/');
    expect(checkReturn('/isms/risk/R-012?as-of=2026-03-01')).toBe('/');
    // The return check knows the form and no grammar: `at` is a name of the rule, also where the release page has none.
    expect(checkReturn('/isms/risk/R-012/release?at=v2')).toBe('/isms/risk/R-012/release?at=v2');
    expect(parseAddress('/isms/risk/R-012/release', '?at=v2')).toEqual({
      route: 'isms.risk.release',
      params: { entry: 'R-012' },
    });
    expect(checkReturn('/isms/risk/R-012')).toBe('/isms/risk/R-012');
  });
});

const N1 = '01JZ8Q4Y5N6V7X8B9C0D1E2F3G';

describe('the generic documents lens', () => {
  it('is no fixed lens, and has its title', () => {
    expect(parseAddress('/categories')?.route).toBe('categories');
    expect(routeTitleKey('categories')).toBe('lens.categories');
    expect(routeTitleKey('categories.document')).toBe('lens.categories');
    expect(routeTitleKey('categories.release')).toBe('lens.release');
    expect(lensOf('categories.new')).toBeNull();
  });

  it.each([
    ['/categories', 'categories', {}],
    ['/test-note', 'categories.category', { category: 'test-note' }],
    ['/test-note/new', 'categories.choose', { category: 'test-note' }],
    ['/test-note/note/new', 'categories.new', { category: 'test-note', type: 'note' }],
    [
      `/test-note/note/${N1}`,
      'categories.document',
      { category: 'test-note', type: 'note', document: N1 },
    ],
    [
      `/test-note/note/${N1}/release`,
      'categories.release',
      { category: 'test-note', type: 'note', document: N1 },
    ],
  ])('reads %s as %s and writes it back', (path, route, params) => {
    expect(parseAddress(path)).toEqual({ route, params });
    expect(formatAddress({ route, params })).toBe(path);
    expect(checkReturn(path)).toBe(path);
  });

  it('reads and writes the earlier state of a document, and of no other address of a category', () => {
    const address = {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N1 },
      query: { at: 'v1' },
    };
    expect(parseAddress(`/test-note/note/${N1}`, '?at=v1')).toEqual(address);
    expect(formatAddress(address)).toBe(`/test-note/note/${N1}?at=v1`);
    for (const path of [
      '/test-note',
      '/test-note/new',
      '/test-note/note/new',
      `/test-note/note/${N1}/release`,
    ]) {
      expect(parseAddress(path, '?at=v1'), path).not.toHaveProperty('query');
    }
  });

  it('reads an upper-case ULID as a document id, and no upper-case letter in a category or a type', () => {
    expect(N1).toMatch(/[A-Z]/);
    expect(parseAddress(`/test-note/note/${N1}`)?.params.document).toBe(N1);
    expect(parseAddress(`/test-note/Note/${N1}`)).toBeNull();
    expect(splitForm(`/test-note/Note/${N1}`)).toBeNull();
    expect(parseAddress(`/Test-note/note/${N1}`)).toBeNull();
    expect(parseAddress(`/test-note/note/${N1}/Release`)).toBeNull();
  });

  it('reads new before a document id, so that new is never a document', () => {
    expect(ROUTES.indexOf('categories.choose')).toBeLessThan(ROUTES.indexOf('categories.new'));
    expect(ROUTES.indexOf('categories.new')).toBeLessThan(ROUTES.indexOf('categories.document'));
    expect(parseAddress('/test-note/new')?.route).toBe('categories.choose');
    expect(parseAddress('/test-note/note/new')).toEqual({
      route: 'categories.new',
      params: { category: 'test-note', type: 'note' },
    });
    expect(parseAddress('/test-note/note/new-2')?.params).toEqual({
      category: 'test-note',
      type: 'note',
      document: 'new-2',
    });
    expect(parseAddress('/test-note/note/NEW')?.route).toBe('categories.document');
    expect(parseAddress('/test-note/note/new-2/release')?.route).toBe('categories.release');
  });

  it('reads any first segment that is no other address as a content element, and a path its grammar has no pattern for as not found', () => {
    expect(parseAddress('/unknown')).toEqual({
      route: 'categories.category',
      params: { category: 'unknown' },
    });
    expect(parseAddress('/unknown/thing/x-1')?.route).toBe('categories.document');
    expect(parseAddress(`/test-note/note/${N1}/compare`)).toBeNull();
    expect(parseAddress(`/test-note/note/${N1}/row/r-1`)).toBeNull();
    expect(parseAddress('/test-note/note')).toBeNull();
  });

  it.each(['/api/v1/x', '/persons/person/p-1', '/due'])(
    'reads no address with the reserved first segment of %s',
    (path) => {
      expect(parseAddress(path)).toBeNull();
      expect(splitForm(path)).toBeNull();
      expect(checkReturn(path)).toBe('/');
    },
  );

  it('reads no path deeper than four pairs of a type and an id', () => {
    const four = '/test-note/a/1/b/2/c/3/d/4';
    expect(canonical.rule.nesting).toBe(4);
    expect(splitForm(four)?.pairs).toHaveLength(4);
    expect(splitForm(`${four}/list`)?.tail).toBe('list');
    expect(checkReturn(`${four}/list`)).toBe(`${four}/list`);
    expect(splitForm(`${four}/e/5`)).toBeNull();
    expect(parseAddress(`${four}/e/5`)).toBeNull();
    expect(checkReturn(`${four}/e/5`)).toBe('/');
  });

  it('splits a path of the form into its element, its pairs and its last segment', () => {
    expect(splitForm('/test-note')).toEqual({ element: 'test-note', pairs: [], tail: null });
    expect(splitForm(`/test-note/note/${N1}/release`)).toEqual({
      element: 'test-note',
      pairs: [{ type: 'note', id: N1 }],
      tail: 'release',
    });
    expect(splitForm('/settings/appearance')).toBeNull();
    expect(splitForm('/login')).toBeNull();
    expect(splitForm('test-note')).toBeNull();
    expect(splitForm('/')).toBeNull();
    expect(splitForm('/test-note//x')).toBeNull();
  });

  it('accepts no old address of a document, and does not lead it anywhere', () => {
    const old = '/categories/test-note/01JZ8W1E3G5J7M9P1R3T5X7Z9B';
    expect(parseAddress(old)).toBeNull();
    expect(parseAddress('/categories/test-note')).toBeNull();
    expect(parseAddress('/categories/test-note/new')).toBeNull();
    expect(parseAddress(`${old}/release`)).toBeNull();
    expect(checkReturn(old)).toBe('/');
  });

  it.each(['settings', 'categories', 'login', 'api', 'due', 'persons', 'q', 'mcp'])(
    'refuses to write the address of a category with the id %s, which is another address',
    (category) => {
      expect(() => formatAddress({ route: 'categories.category', params: { category } })).toThrow(
        'value refused',
      );
      expect(() =>
        formatAddress({ route: 'categories.new', params: { category, type: 'note' } }),
      ).toThrow('value refused');
    },
  );

  it('lists the routes of the categories: the definitions under /categories, the documents under the id', () => {
    expect(routesUnder('categories')).toContain('categories.edit');
    expect(CATEGORY_GRAMMAR.length).toBeGreaterThan(0);
    for (const entry of CATEGORY_GRAMMAR) {
      expect(routesUnder('categories'), entry.route).not.toContain(entry.route);
    }
    expect(CATEGORY_ROUTES).toEqual([
      ...routesUnder('categories'),
      ...CATEGORY_GRAMMAR.map((entry) => entry.route),
    ]);
    for (const route of CATEGORY_ROUTES) {
      expect(ROUTES, route).toContain(route);
    }
  });

  it('reads nothing by the form of a file without rule', () => {
    const reader = compileForm({ segment: '[a-z]+', params: {}, addresses: [] });
    expect(reader.split('/abc')).toBeNull();
    expect(reader.split('/abc/thing/x')).toBeNull();
    expect(reader.query).toEqual([]);
  });

  it('compiles the form of a file of its own: its patterns, its nesting and its reserved segments', () => {
    const reader = compileForm({
      segment: '[a-z]+',
      params: {},
      addresses: [{ route: 'x', pattern: '/x/{n}' }],
      outsideShell: [{ route: 'y', pattern: '/y' }],
      rule: { type: '[a-z]+', id: '[0-9]+', nesting: 1, reserved: ['z'], query: ['at'] },
    });
    expect(reader.query).toEqual(['at']);
    expect(reader.split('/abc/thing/12/list')).toEqual({
      element: 'abc',
      pairs: [{ type: 'thing', id: '12' }],
      tail: 'list',
    });
    expect(reader.split('/abc/thing/ab')).toBeNull();
    expect(reader.split('/abc/12/12')).toBeNull();
    expect(reader.split('/abc/thing/12/12')).toBeNull();
    expect(reader.split('/abc/thing/12/thing/13')).toBeNull();
    for (const taken of ['x', 'y', 'z']) {
      expect(reader.split(`/${taken}`), taken).toBeNull();
    }
  });

  it('compiles a grammar of its own: a word before a placeholder, and {type} by the pattern of a type', () => {
    const file = {
      segment: '[a-z]+',
      params: {},
      addresses: [],
      rule: { type: '[a-z]+', id: '[0-9]+', nesting: 1, reserved: [], query: [] },
    };
    const [list, item] = compileGrammar(file, [
      { route: 'el.list', pattern: '/{el}/list' },
      { route: 'el.item', pattern: '/{el}/{type}/{item}', query: ['at'] },
    ]);
    expect(list.names).toEqual(['el']);
    expect(list.query).toEqual([]);
    expect(list.regex.test('/abc/list')).toBe(true);
    expect(list.regex.test('/abc/lisx')).toBe(false);
    expect(list.regex.test('/ab1/list')).toBe(false);
    expect(item.names).toEqual(['el', 'type', 'item']);
    expect(item.query).toEqual(['at']);
    expect(item.regex.exec('/abc/thing/12')?.slice(1)).toEqual(['abc', 'thing', '12']);
    expect(item.regex.test('/abc/thing/ab')).toBe(false);
    expect(item.regex.test('/abc/12/12')).toBe(false);
    expect(item.regex.test('/abc/thing/12/more')).toBe(false);
    // Without a rule no path has the form, so a grammar that reads pairs is one the parser never reaches.
    expect(() =>
      compileGrammar({ segment: '[a-z]+', params: {}, addresses: [] }, [
        { route: 'el.item', pattern: '/{el}/{type}/{item}' },
      ]),
    ).toThrow(/nests deeper than the form/);
  });
});

describe('the category administration and the configuration editor', () => {
  it.each([
    ['/categories/test-note/edit', '', 'categories.edit', { category: 'test-note' }, undefined],
    [
      '/categories/test-note/edit',
      '?file=note%2Fschema.json',
      'categories.edit',
      { category: 'test-note' },
      { file: 'note/schema.json' },
    ],
    [
      '/categories/isms/edit',
      '?file=messages_de.properties',
      'categories.edit',
      { category: 'isms' },
      { file: 'messages_de.properties' },
    ],
    [
      '/categories/test-note/activate',
      '',
      'categories.activate',
      { category: 'test-note' },
      undefined,
    ],
    ['/settings/configuration', '', 'settings.configuration', {}, undefined],
    ['/settings/configuration', '?at=d41c7a9', 'settings.configuration', {}, { at: 'd41c7a9' }],
    ['/settings/appearance', '', 'settings.section', { section: 'appearance' }, undefined],
  ])('reads %s%s as %s', (path, search, route, params, query) => {
    const address = parseAddress(path, search);
    expect(address?.route).toBe(route);
    expect(address?.params).toEqual(params);
    if (query) {
      expect(address?.query).toEqual(query);
    } else {
      expect(address).not.toHaveProperty('query');
    }
  });

  it('reads edit and activate before the document, so that neither is a document id', () => {
    expect(ROUTES.indexOf('categories.edit')).toBeLessThan(ROUTES.indexOf('categories.document'));
    expect(ROUTES.indexOf('categories.activate')).toBeLessThan(
      ROUTES.indexOf('categories.document'),
    );
    expect(ROUTES.indexOf('settings.configuration')).toBeLessThan(
      ROUTES.indexOf('settings.section'),
    );
    expect(parseAddress('/categories/test-note/edit')?.route).toBe('categories.edit');
    expect(parseAddress('/categories/test-note/activate')?.route).toBe('categories.activate');
    // A word that only starts like edit is no address under /categories; under a category it is a document id.
    expect(parseAddress('/categories/test-note/editor')).toBeNull();
    expect(parseAddress('/test-note/note/edit')?.route).toBe('categories.document');
    expect(parseAddress('/test-note/note/editor')?.route).toBe('categories.document');
    expect(parseAddress('/settings/configuration')?.route).toBe('settings.configuration');
    expect(parseAddress('/settings/configurations')?.route).toBe('settings.section');
  });

  it('keeps the new addresses in their lens and gives them a title', () => {
    expect(lensOf('settings.configuration')).toBe('settings');
    expect(routeTitleKey('categories.edit')).toBe('lens.categories');
    expect(routeTitleKey('categories.activate')).toBe('lens.categories');
    // The editor names itself in the title of the document; its way back to the settings is the breadcrumb.
    expect(routeTitleKey('settings.configuration')).toBe('configuration.title');
    expect(routeTitleKey('settings.profile')).toBe('lens.settings');
    expect(routesUnder('categories')).toEqual(
      expect.arrayContaining(['categories.edit', 'categories.activate']),
    );
    expect(routesUnder('settings')).toContain('settings.configuration');
  });

  it('writes a file path in the order of the file and reads it back', () => {
    const address = {
      route: 'categories.edit',
      params: { category: 'test-note' },
      query: { file: 'note/schema.json' },
    };
    const text = formatAddress(address);
    expect(text).toBe('/categories/test-note/edit?file=note%2Fschema.json');
    const [path, search] = text.split('?');
    expect(parseAddress(path, `?${search}`)).toEqual(address);
    expect(formatAddress({ route: 'categories.activate', params: { category: 'test-note' } })).toBe(
      '/categories/test-note/activate',
    );
    expect(
      formatAddress({ route: 'settings.configuration', params: {}, query: { at: 'd41c7a9' } }),
    ).toBe('/settings/configuration?at=d41c7a9');
  });

  it.each([
    '?file=../x',
    '?file=a/../b',
    '?file=a//b',
    '?file=.hidden',
    '?file=/etc/passwd',
    '?file=Note',
    '?file=',
    '?file=a&file=b',
  ])('makes an editor address with the value %s not found', (search) => {
    expect(parseAddress('/categories/test-note/edit', search)).toBeNull();
  });

  it.each([
    '/categories/test-note/edit',
    '/categories/test-note/edit?file=note%2Fschema.json',
    '/categories/test-note/edit?file=category.yaml',
    '/categories/test-note/activate',
    '/settings/configuration',
    '/settings/configuration?at=d41c7a9',
    '/settings/configuration?at=0123456789abcdef0123456789abcdef01234567',
  ])('lets %s pass as a return of a login', (address) => {
    expect(checkReturn(address)).toBe(address);
  });

  it.each([
    '/categories/test-note/edit?file=../x',
    '/categories/test-note/edit?file=a//b',
    '/categories/test-note/edit?at=v1',
    '/categories/test-note/edit?kind=note',
    '/categories/test-note/edit#x',
    '/categories/test-note/activate?file=a',
    '/categories/test-note/activate?at=v1',
    '/settings/configuration?file=a',
    '/settings/configuration?at=zzz',
    '/settings/configuration?at=d41c7a9&at=b82f0e5',
    '/settings/configuration#x',
    '/settings/configuration/history',
  ])('replaces %s by the start page', (candidate) => {
    expect(checkReturn(candidate)).toBe('/');
  });
});

describe('the query of an address', () => {
  const document = `/test-note/note/${N1}`;

  it('is read with its admitted names, and is absent without one', () => {
    expect(parseAddress(document, '?at=v1')).toEqual({
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N1 },
      query: { at: 'v1' },
    });
    expect(parseAddress(document, 'at=4be0c3a')?.query).toEqual({ at: '4be0c3a' });
    // The document type of a new document is a part of the path, no query value.
    expect(parseAddress('/test-note/note/new')?.params).toEqual({
      category: 'test-note',
      type: 'note',
    });
    expect(parseAddress('/test-note/note/new', '?kind=note')).not.toHaveProperty('query');
    expect(parseAddress('/test-note/new', '?kind=note')).toEqual({
      route: 'categories.choose',
      params: { category: 'test-note' },
    });
    expect(parseAddress(document)).not.toHaveProperty('query');
    expect(parseAddress(document, '')).not.toHaveProperty('query');
    expect(parseAddress(document, '?')).not.toHaveProperty('query');
  });

  it('ignores a name the address does not admit, so a tracking parameter breaks no link', () => {
    expect(parseAddress(document, '?utm_source=mail')).not.toHaveProperty('query');
    expect(parseAddress(document, '?at=v1&utm_source=mail')?.query).toEqual({ at: 'v1' });
    expect(parseAddress(document, '?kind=note')).not.toHaveProperty('query');
    expect(parseAddress('/samm', '?at=zzz&x')?.route).toBe('samm');
    expect(parseAddress(document, '?&&utm=%zz&flag')?.route).toBe('categories.document');
  });

  it.each([
    '?at=zzz',
    '?at=V1',
    '?at=v12345',
    '?at=abc123',
    '?at=',
    '?at',
    '?at=v1&at=v2',
    '?at=%',
    '?at=%zz',
    '?at=%ff',
    '?at=v1%',
  ])('makes an address with the admitted name and the value %s not found', (search) => {
    expect(parseAddress(document, search)).toBeNull();
  });

  it('decodes a name and a value once, and a plus stays a plus', () => {
    expect(parseAddress(document, '?%61t=%76%31')?.query).toEqual({ at: 'v1' });
    expect(parseAddress(document, '?at=v1+')).toBeNull();
    expect(parseAddress(document, '?at=v%2B')).toBeNull();
    expect(parseAddress(document, '?at=%2576%31')).toBeNull();
  });

  it('is written in the order of the file, with only the admitted names that have a value', () => {
    expect(
      formatAddress({
        route: 'categories.document',
        params: { category: 'test-note', type: 'note', document: N1 },
        query: { at: 'v2', kind: 'note', other: 'x' },
      }),
    ).toBe(`${document}?at=v2`);
    expect(
      formatAddress({
        route: 'categories.new',
        params: { category: 'test-note', type: 'note' },
        query: { kind: 'note' },
      }),
    ).toBe('/test-note/note/new');
    expect(() =>
      formatAddress({ route: 'categories.new', params: { category: 'test-note' } }),
    ).toThrow('missing value of type');
    expect(
      formatAddress({
        route: 'categories.document',
        params: { category: 'test-note', type: 'note', document: N1 },
      }),
    ).toBe(document);
  });

  it('refuses to write a value its pattern does not admit', () => {
    expect(() =>
      formatAddress({
        route: 'categories.document',
        params: { category: 'test-note', type: 'note', document: N1 },
        query: { at: 'latest' },
      }),
    ).toThrow('query value refused');
  });

  it('is read and written back to the same address', () => {
    for (const [path, search] of [
      [document, '?at=0123456789abcdef0123456789abcdef01234567'],
      ['/test-note/note/new', ''],
      ['/isms/policy/new', ''],
      [`/isms/policy/${N1}`, '?at=v2'],
      [`/isms/policy/${N1}/compare`, '?from=v1&to=v2'],
    ]) {
      const address = parseAddress(path, search);
      expect(address).not.toBeNull();
      expect(formatAddress(address!)).toBe(`${path}${search}`);
    }
  });

  it('compiles the value patterns against the whole value, and none for a file without queries', () => {
    const queries = compileQueries({
      segment: '[a-z]+',
      params: {},
      queries: { n: '[0-9]+|x' },
      addresses: [],
    });
    expect(queries.get('n')?.test('12')).toBe(true);
    expect(queries.get('n')?.test('12a')).toBe(false);
    expect(queries.get('n')?.test('x')).toBe(true);
    expect(queries.get('n')?.test('ax')).toBe(false);
    expect(compileQueries({ segment: '[a-z]+', params: {}, addresses: [] }).size).toBe(0);
  });

  it('names its queries in the bundled file, each with a pattern', () => {
    for (const entry of canonical.addresses) {
      for (const name of (entry as { query?: string[] }).query ?? []) {
        expect(Object.keys(canonical.queries), `${entry.route}: ${name}`).toContain(name);
      }
    }
    for (const name of [
      ...canonical.rule.query,
      ...CATEGORY_GRAMMAR.flatMap((a) => a.query ?? []),
    ]) {
      expect(Object.keys(canonical.queries), `rule: ${name}`).toContain(name);
    }
    // A name of a grammar is one the form admits, so that the return check passes every address the app writes.
    for (const name of CATEGORY_GRAMMAR.flatMap((entry) => entry.query ?? [])) {
      expect(canonical.rule.query, name).toContain(name);
    }
  });

  it('gives a document id the pattern of an id of the rule, and a type its own', () => {
    expect(canonical.params).not.toHaveProperty('document');
    expect(canonical.rule.id).toBe('[0-9A-Za-z][0-9A-Za-z._-]{0,127}');
    expect(canonical.rule.type).toBe('[a-z0-9][a-z0-9-]{0,63}');
    expect(parseAddress(`/test-note/note/${'a'.repeat(128)}`)?.route).toBe('categories.document');
    expect(parseAddress(`/test-note/note/${'a'.repeat(129)}`)).toBeNull();
    expect(parseAddress('/test-note/note/.hidden')).toBeNull();
    expect(parseAddress(`/test-note/${'a'.repeat(64)}/x`)?.route).toBe('categories.document');
    expect(parseAddress(`/test-note/${'a'.repeat(65)}/x`)).toBeNull();
    expect(parseAddress('/test-note/a.b/x')).toBeNull();
  });
});

describe('checkReturn with a query', () => {
  const document = `/test-note/note/${N1}`;

  it.each([
    '/categories',
    '/test-note',
    document,
    `${document}?at=v1`,
    `${document}?at=v12`,
    `${document}?at=4be0c3a`,
    `${document}?at=0123456789abcdef0123456789abcdef01234567`,
    `${document}?%61t=v1`,
    '/test-note/new',
    '/test-note/note/new',
    `${document}/release`,
    // The check is one of the form: a path of the form admits the query names of the rule, whatever address it is.
    '/test-note/new?at=v1',
    '/test-note?at=v1',
    `${document}/release?at=v1`,
  ])('lets %s pass', (address) => {
    expect(checkReturn(address)).toBe(address);
  });

  it.each([
    `${document}?at=zzz`,
    `${document}?at=V1`,
    `${document}?at=v12345`,
    `${document}?at=abc123`,
    `${document}?at=`,
    `${document}?at`,
    `${document}?`,
    `${document}?foo=1`,
    `${document}?at=v1&foo=1`,
    `${document}?at=v1&at=v2`,
    `${document}?at=v1&&`,
    `${document}?kind=note`,
    `${document}?at=v1#x`,
    `${document}?at=%`,
    `${document}?at=%zz`,
    `${document}?at=%ff`,
    `${document}?%zz=v1`,
    `${document}#x`,
    '/test-note/note/new?kind=note',
    '/test-note/new?kind=NOTE',
    '/test-note/new?kind=a&kind=b',
    '/test-note/new#x',
    '/test-note?scope=payments',
    '/categories?kind=note',
    '/categories?at=v1',
    `${document}/release?file=a`,
    '/samm/scope/payments?scope=payments',
    '/login?return=%2F',
  ])('replaces %s by the start page', (candidate) => {
    expect(checkReturn(candidate)).toBe('/');
  });

  it('refuses a query beyond its length, whatever its names', () => {
    const long = `${document}?at=v1&${'a'.repeat(MAX_QUERY_LENGTH)}=1`;
    expect(checkReturn(long)).toBe('/');
    expect(checkReturn(`${document}?at=${'a'.repeat(MAX_QUERY_LENGTH - 3)}`)).toBe('/');
    expect(MAX_QUERY_LENGTH).toBe(256);
  });

  it('passes a path of the form with a query name the rule admits', () => {
    expect(checkReturn(`/test-note/note/${N1}?at=v1`)).toBe(`/test-note/note/${N1}?at=v1`);
    expect(checkReturn(`${document}/compare?from=v1&to=v2`)).toBe(
      `${document}/compare?from=v1&to=v2`,
    );
  });

  it('refuses a path of the form with a query name outside the names of the rule', () => {
    expect(canonical.rule.query).not.toContain('kind');
    expect(checkReturn(`/test-note/note/${N1}?kind=note`)).toBe('/');
    expect(checkReturn(`/test-note/note/${N1}?at=v1&kind=note`)).toBe('/');
    expect(checkReturn(`/test-note/note/${N1}?file=a`)).toBe('/');
  });

  it('is a check of the form, not of the configuration: a well-formed path that names nothing known passes', () => {
    expect(checkReturn('/nothing/here/at-all')).toBe('/nothing/here/at-all');
    expect(checkReturn('/unknown')).toBe('/unknown');
    expect(checkReturn('/nothing/Here/at-all')).toBe('/');
    expect(checkReturn('/Nothing/here/at-all')).toBe('/');
  });

  it('refuses a value beyond the longest return, whatever its form', () => {
    const id = 'a'.repeat(128);
    const base = `/test-note/note/${id}/t/${id}/t/${id}/t/`;
    const longest = `${base}${'a'.repeat(MAX_RETURN_LENGTH - base.length)}`;
    expect(MAX_RETURN_LENGTH).toBe(512);
    expect(canonical.maxLength).toBe(MAX_RETURN_LENGTH);
    expect(longest).toHaveLength(512);
    expect(checkReturn(longest)).toBe(longest);
    expect(checkReturn(`${longest}a`)).toBe('/');
  });
});

describe('parseHref', () => {
  it('reads an address given as one string, the way a Due item or a link names it', () => {
    expect(parseHref('/samm/scope/payments')?.route).toBe('samm.scope');
    expect(parseHref('/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1')?.query).toEqual({
      at: 'v1',
    });
    expect(parseHref('/test-note/note/new#top')).toEqual({
      route: 'categories.new',
      params: { category: 'test-note', type: 'note' },
    });
    expect(parseHref('/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2?at=v2#top')?.query).toEqual({
      at: 'v2',
    });
    expect(parseHref('/isms/policy/new#top')).toEqual({
      route: 'isms.documents.type.new',
      params: { type: 'policy' },
    });
    expect(parseHref('/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=zzz')).toBeNull();
    expect(parseHref('/Nowhere')).toBeNull();
    expect(parseHref('/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G')).toBeNull();
  });
});

describe('the one form of an address', () => {
  const ULID = '01JZ8W1E3G5J7M9P1R3T5X7Z9B';

  it('splits a path into its element, its pairs of a type and an id, and a last single segment', () => {
    expect(splitForm('/test-note')).toEqual({ element: 'test-note', pairs: [], tail: null });
    expect(splitForm('/test-note/new')).toEqual({ element: 'test-note', pairs: [], tail: 'new' });
    expect(splitForm(`/test-note/note/${ULID}`)).toEqual({
      element: 'test-note',
      pairs: [{ type: 'note', id: ULID }],
      tail: null,
    });
    expect(splitForm('/el/scope/payments/assessment/A-1/release')).toEqual({
      element: 'el',
      pairs: [
        { type: 'scope', id: 'payments' },
        { type: 'assessment', id: 'A-1' },
      ],
      tail: 'release',
    });
  });

  it('nests four pairs and no more', () => {
    expect(splitForm('/a/b/c/d/e/f/g/h/i')?.pairs).toHaveLength(4);
    expect(splitForm('/a/b/c/d/e/f/g/h/i/j')?.tail).toBe('j');
    expect(splitForm('/a/b/c/d/e/f/g/h/i/j/k')).toBeNull();
  });

  it.each([
    ['a type in upper case', `/test-note/Note/${ULID}`],
    ['an element in upper case', '/Test-note'],
    ['a last segment in upper case', '/test-note/New'],
    ['an empty segment', '/test-note//x'],
    ['a trailing slash', '/test-note/'],
    ['no leading slash', 'test-note/note/x'],
    ['the start page', '/'],
    ['a reserved first segment', '/api/v1/session'],
    ['the first segment of a link to a person', `/persons/person/${ALEX_EXAMPLE}`],
    ['a route id that is no segment', '/due'],
    ['the first segment of a fixed lens', '/settings/type/id'],
    ['the first segment of an address outside the shell', '/login/type/id'],
  ])('reads no content element from %s', (_, path) => {
    expect(splitForm(path)).toBeNull();
  });

  it('reads nothing from a file without the rule', () => {
    const reader = compileForm({ segment: '[a-z]+', params: {}, addresses: [] });
    expect(reader.split('/element/type/id')).toBeNull();
    expect(reader.query).toEqual([]);
  });

  it('takes the first segments of the listed addresses and the reserved names of a file of its own', () => {
    const reader = compileForm({
      segment: '[a-z]+',
      params: {},
      addresses: [
        { route: 'start', pattern: '/' },
        { route: 'lens', pattern: '/lens/{name}' },
      ],
      outsideShell: [{ route: 'out', pattern: '/out' }],
      rule: { type: '[a-z]+', id: '[A-Z]+', nesting: 1, reserved: ['held'], query: ['at'] },
    });
    expect(reader.split('/element/type/ID')).toEqual({
      element: 'element',
      pairs: [{ type: 'type', id: 'ID' }],
      tail: null,
    });
    expect(reader.split('/element/type/id')).toBeNull();
    expect(reader.split('/element/type/ID/type/ID')).toBeNull();
    for (const taken of ['lens', 'out', 'held']) {
      expect(reader.split(`/${taken}/type/ID`), taken).toBeNull();
    }
    expect(reader.query).toEqual(['at']);
  });

  it('compiles the grammar of an element: a word as it stands, a type and an id by the patterns of the rule', () => {
    const [list, fresh, thing] = compileGrammar(canonical, [
      { route: 'el', pattern: '/{element}' },
      { route: 'el.new', pattern: '/{element}/{type}/new' },
      { route: 'el.thing', pattern: '/{element}/{type}/{thing}/a-b/v1.0', query: ['at'] },
    ]);
    expect(list.regex.test('/some.element')).toBe(true);
    expect(list.names).toEqual(['element']);
    expect(fresh.regex.test('/el/note/new')).toBe(true);
    expect(fresh.regex.test('/el/Note/new')).toBe(false);
    expect(thing.regex.exec(`/el/note/${ULID}/a-b/v1.0`)?.slice(1)).toEqual(['el', 'note', ULID]);
    // A word is matched as it stands: its dot is no wildcard.
    expect(thing.regex.test(`/el/note/${ULID}/a-b/v1X0`)).toBe(false);
    expect(thing.query).toEqual(['at']);
    expect(fresh.query).toEqual([]);
  });

  it.each([
    ['a word as the element', '/el/{type}/{thing}'],
    ['a word at the place of a type that is no type', '/{element}/a.b'],
    ['a word at the place of an id that is no id', '/{element}/{type}/a~b'],
    ['an id placeholder at the place of a type', '/{element}/{thing}'],
    ['the type placeholder at the place of an id', '/{element}/{type}/{type}'],
    ['a segment that is half a placeholder', '/{element}/{type}/x{thing}'],
    ['a placeholder that stands twice', '/{element}/{type}/{parent}/{type}/{child}'],
    ['more pairs than the form nests', '/{element}/a/b/a/b/a/b/a/b/a/b'],
  ])('refuses a grammar the parser of the form could never reach: %s', (_, pattern) => {
    expect(() => compileGrammar(canonical, [{ route: 'el', pattern }])).toThrow(/pattern of el/);
  });

  it('reads the grammar of a module by its id as the first segment, and by nothing else there', () => {
    const [root, part] = compileGrammar(
      canonical,
      [
        { route: 'el', pattern: '/el' },
        { route: 'el.part', pattern: '/el/part/{part}' },
      ],
      'el',
    );
    expect(root.regex.test('/el')).toBe(true);
    expect(root.names).toEqual([]);
    expect(part.regex.exec(`/el/part/${ULID}`)?.slice(1)).toEqual([ULID]);
    expect(part.regex.test(`/other/part/${ULID}`)).toBe(false);
    for (const pattern of ['/{element}/part/{part}', '/other/part/{part}']) {
      expect(() => compileGrammar(canonical, [{ route: 'el', pattern }], 'el'), pattern).toThrow(
        /is not the element el/,
      );
    }
    // A pattern without its leading slash is none, also when the segment after its first one is the element.
    for (const pattern of ['other/el', 'el']) {
      expect(() => compileGrammar(canonical, [{ route: 'el', pattern }], 'el'), pattern).toThrow(
        /does not start with a slash/,
      );
    }
    // A module under a reserved name, under the segment of a listed address or outside the pattern of a segment.
    for (const element of ['api', 'reports', 'El']) {
      expect(
        () => compileGrammar(canonical, [{ route: 'x', pattern: `/${element}` }], element),
        element,
      ).toThrow(/is no element of the form/);
    }
  });

  it('compiles a pattern of the deepest nesting of the form, with its last single segment', () => {
    const [deepest] = compileGrammar(canonical, [
      { route: 'el', pattern: '/{element}/a/{a}/b/{b}/c/{c}/d/{d}/release' },
    ]);
    expect(deepest.regex.test('/el/a/1/b/2/c/3/d/4/release')).toBe(true);
    expect(splitForm('/el/a/1/b/2/c/3/d/4/release')?.pairs).toHaveLength(4);
  });

  it('lists the routes of the document categories: the listed ones, then those of the generic grammar', () => {
    expect(CATEGORY_ROUTES).toEqual([
      ...routesUnder('categories'),
      ...CATEGORY_GRAMMAR.map((entry) => entry.route),
    ]);
    expect(parseAddress(`/test-note/note/${ULID}`)?.route).toBe('categories.document');
    expect(parseAddress('/unknown')?.route).toBe('categories.category');
  });
});

describe('checkReturn and the one form', () => {
  const ULID = '01JZ8W1E3G5J7M9P1R3T5X7Z9B';

  it.each([
    '/unknown',
    '/test-note',
    `/test-note/note/${ULID}`,
    `/test-note/note/${ULID}?at=v1`,
    `/test-note/note/${ULID}/release`,
    '/nothing/here/at-all',
  ])(
    'passes %s: the check is one of the form and knows no content element and no type',
    (value) => {
      expect(checkReturn(value)).toBe(value);
    },
  );

  it.each([
    `/test-note/note/${ULID}?kind=note`,
    `/test-note/note/${ULID}?at=latest`,
    `/test-note/note/${ULID}?at=v1&at=v2`,
    '/api/v1/auth/login',
    `/persons/person/${ALEX_EXAMPLE}`,
    '/test-note/Note/x',
    '/a/b/c/d/e/f/g/h/i/j/k',
  ])('replaces %s by the start page', (value) => {
    expect(checkReturn(value)).toBe('/');
  });

  it('bounds a return at the length the file names', () => {
    expect(MAX_RETURN_LENGTH).toBe(canonical.maxLength);
    const fits = `/e/t/${'a'.repeat(128)}/t/${'b'.repeat(128)}/t/${'c'.repeat(128)}/t/${'d'.repeat(114)}`;
    expect(fits).toHaveLength(MAX_RETURN_LENGTH);
    expect(checkReturn(fits)).toBe(fits);
    expect(checkReturn(`${fits}d`)).toBe('/');
  });
});

describe('isAppAddress', () => {
  it('passes an address the parser reads, with its query', () => {
    expect(isAppAddress('/samm')).toBe(true);
    expect(isAppAddress('/test-note/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B?at=v1')).toBe(true);
    expect(isAppAddress('/categories/test-note/edit')).toBe(true);
  });

  it('refuses an address of the form that no grammar reads, which the check of a return alone passes', () => {
    const formed = '/nothing/here/at/all/x';
    expect(checkReturn(formed)).toBe(formed);
    expect(isAppAddress(formed)).toBe(false);
  });

  it('refuses a path below the reports that names no report, which shows the not-found view', () => {
    expect(parseAddress('/reports/not-a-report')?.route).toBe('reports.report');
    expect(isAppAddress('/reports/not-a-report')).toBe(false);
    expect(isAppAddress('/reports/risk-register')).toBe(true);
    expect(isAppAddress('/reports')).toBe(true);
  });

  it('refuses what is no plain same-origin path, an address outside the shell and no address at all', () => {
    for (const address of ['//evil.example/x', 'https://evil.example', '/login', '/Unknown', '']) {
      expect(isAppAddress(address), address).toBe(false);
    }
    expect(isAppAddress(null)).toBe(false);
    expect(isAppAddress(undefined)).toBe(false);
  });
});
