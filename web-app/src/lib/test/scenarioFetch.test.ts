import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadMessages } from '../../test/catalogue-fixture';
import { lensAddress, LENSES, type Lens } from '../routes';
import {
  bodyOf,
  CONFIGURATION_OF_A_STATE,
  expandPseudonyms,
  FIRST_LOGIN_REQUESTS,
  HANDLERS,
  loadScenario,
  mockMessages,
  readData,
  renderAsciiDocLikeTheMock,
  scenarioFetch,
  SCENARIO_DIR,
  SHELL_REQUESTS,
} from './scenarioFetch';
import { ALEX_EXAMPLE, JORDAN_WEBER } from './personIds';
import * as threatAddresses from '../threats/model';
import * as riskAddresses from '../isms/risks';
import {
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q4,
  PAYMENTS_2026_Q4_DOCUMENT,
  paymentsPractice,
  SHOP,
  ORGANISATION,
  ORGANISATION_2026_H1,
  ORGANISATION_2026_H2,
} from './sammIds';

/**
 * The scenario fetch of the unit tests follows the rules of the mock's `ScenarioLoader` and `MockEngine`.
 */
describe('the pseudonyms of the files', () => {
  it.each([
    ['p-4c1a9e', ALEX_EXAMPLE],
    ['GET /api/v1/directory/persons/p-2b7f10', `GET /api/v1/directory/persons/${JORDAN_WEBER}`],
    ['["p-4c1a9e","p-2b7f10"]', `["${ALEX_EXAMPLE}","${JORDAN_WEBER}"]`],
  ])('expands the short form in %s, by the rule of the mock', (text, expanded) => {
    expect(expandPseudonyms(text)).toBe(expanded);
  });

  it.each([
    'directory-person-p-2b7f10-former.json',
    'p-12345',
    'p-1234567',
    'p-4C1A9E',
    ALEX_EXAMPLE,
  ])('leaves %s as it is, as the mock does', (text) => {
    expect(expandPseudonyms(text)).toBe(text);
  });

  it('has the form of the library in a scenario, in the key of a route and in a data file', () => {
    const scenario = loadScenario('workshop');
    const person = `GET /api/v1/directory/persons/${JORDAN_WEBER}`;
    expect(scenario.user.pseudonym).toBe(ALEX_EXAMPLE);
    expect(Object.keys(scenario.routes ?? {})).toContain(person);
    expect(readData('directory-person-p-2b7f10.json')).toMatchObject({ pseudonym: JORDAN_WEBER });
  });
});

describe('scenarioFetch', () => {
  it('takes the method of a Request', async () => {
    const scenario = scenarioFetch('workshop');
    const answer = await scenario.fetch(
      new Request(
        `http://localhost/api/v1/documents/samm-assessments/${PAYMENTS_2026_Q4_DOCUMENT}/save`,
        {
          method: 'POST',
        },
      ),
    );
    expect(await answer.json()).toMatchObject({ outcome: 'SAVED' });
  });

  it('follows a link and moves to its next state', async () => {
    const scenario = scenarioFetch('release');
    const answer = await scenario.fetch(
      `/api/v1/releases/samm-assessments/${PAYMENTS_2026_Q4_DOCUMENT}`,
      {
        method: 'POST',
      },
    );
    expect(answer.status).toBe(403);
    expect(scenario.state()).toBe('stepped-up');
  });

  it('keeps a release refused as changed since the review until the diff is read again, like the mock', async () => {
    const scenario = scenarioFetch('workshop');
    const n4 = '01JZ8T5C7E9G1J3M5P7R9V1X3Z';
    const release = () =>
      scenario.fetch(`/api/v1/releases/test-notes/${n4}`, { method: 'POST', body: '{}' });
    scenario.goto('note-release-changed');
    expect((await release()).status).toBe(409);
    expect(scenario.state()).toBe('note-release-changed-refused');
    expect((await release()).status).toBe(409);
    await scenario.fetch(`/api/v1/documents/test-notes/${n4}`);
    expect((await release()).status).toBe(409);
    await scenario.fetch(`/api/v1/documents/test-notes/${n4}/diff`);
    expect(scenario.state()).toBe('note-release-changed-reviewed');
    expect(await (await release()).json()).toMatchObject({ outcome: 'RELEASED' });
    expect(scenario.state()).toBe('note-release-changed-done');
  });

  it('reads a data file and refuses what the mock refuses', () => {
    expect(bodyOf({ body_file: 'samm-scopes.json' })).toHaveProperty('scopes');
    expect(() => bodyOf({ body: {}, body_file: 'samm-scopes.json' })).toThrow(
      'either body or body_file',
    );
    expect(() => bodyOf({ body_file: '../release.json' })).toThrow('refused data file');
    expect(bodyOf({ body: { a: 1 } })).toEqual({ a: 1 });
    expect(bodyOf({})).toEqual({});
  });

  it('answers the labels of an element with its module file, as the mock does', async () => {
    const scenario = scenarioFetch('workshop');
    const isms = await scenario.fetch('/api/v1/labels/isms');
    expect(isms.status).toBe(200);
    expect(await isms.json()).toEqual(bodyOf({ body_file: 'module-isms.json' }));
    const directory = await scenario.fetch('/api/v1/labels/directory');
    expect(directory.status).toBe(200);
    expect(await directory.json()).toEqual(bodyOf({ body_file: 'labels-directory.json' }));
    const labels = (await (await scenario.fetch('/api/v1/labels/threat-models')).json()) as {
      labels: Record<string, unknown[]>;
    };
    expect(Object.keys(labels.labels)).toContain('threat-model.model.threats.attributes.status');
  });

  it('answers an element the labels do not know with 404 NOT_FOUND, and a module the rights do not read with 403', async () => {
    const workshop = scenarioFetch('workshop');
    const unknown = await workshop.fetch('/api/v1/labels/unknown-element');
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toEqual({ outcome: 'NOT_FOUND' });
    const release = scenarioFetch('release');
    const refused = await release.fetch('/api/v1/labels/threat-models');
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ outcome: 'FORBIDDEN' });
    expect((await release.fetch('/api/v1/labels/directory')).status).toBe(200);
  });

  it('answers the workflow states of a category with its states file, as the mock does', async () => {
    const scenario = scenarioFetch('workshop');
    const states = await scenario.fetch('/api/v1/categories/isms/states');
    expect(states.status).toBe(200);
    expect(await states.json()).toEqual(bodyOf({ body_file: 'categories-isms-states.json' }));
    const unknown = await scenario.fetch('/api/v1/categories/unknown-category/states');
    expect(unknown.status).toBe(404);
  });

  it('refuses every request on a repository for a session without a right, and keeps the shell requests', async () => {
    const scenario = scenarioFetch('no-rights');
    const refused = await scenario.fetch('/api/v1/samm/scopes');
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ outcome: 'FORBIDDEN' });
    const draft = await scenario.fetch('/api/v1/drafts/samm-assessments/x', { method: 'PUT' });
    expect(draft.status).toBe(403);
    const session = await (await scenario.fetch('/api/v1/session')).json();
    expect(session.rights).toEqual([]);
    expect((await scenario.fetch('/api/v1/due')).status).toBe(200);
    expect((await scenario.fetch('/api/v1/status')).status).toBe(200);
  });

  it('answers a document of a repository of the rights that no route names with 404 NOT_FOUND, like the mock', async () => {
    const scenario = scenarioFetch('workshop');
    const unknown = '01JZ9ZZZZZZZZZZZZZZZZZZZZZ';
    for (const [method, address] of [
      ['GET', `/api/v1/documents/test-notes/${unknown}`],
      ['GET', `/api/v1/documents/test-notes/${unknown}/revisions`],
      ['PUT', `/api/v1/drafts/test-notes/${unknown}`],
      ['POST', `/api/v1/releases/samm-assessments/${unknown}`],
    ]) {
      const answer = await scenario.fetch(address, { method });
      expect(answer.status, address).toBe(404);
      expect(await answer.json(), address).toEqual({ outcome: 'NOT_FOUND' });
    }
    const elsewhere = await scenario.fetch(`/api/v1/documents/not-a-repository/${unknown}`);
    expect((await elsewhere.json()).outcome).toBe('MOCK_NO_ROUTE');
  });

  it('answers the form login of local users with an empty 200 or 401, and refuses it for the provider', async () => {
    const local = scenarioFetch('local');
    const body = (password: string) =>
      new URLSearchParams({ j_username: 'alex', j_password: password });
    const accepted = await local.fetch('/j_security_check', {
      method: 'POST',
      body: body('local-password'),
    });
    expect(accepted.status).toBe(200);
    expect(await accepted.text()).toBe('');
    const wrong = await local.fetch('/j_security_check', { method: 'POST', body: body('nope') });
    expect(wrong.status).toBe(401);
    expect(await wrong.text()).toBe('');
    const oidc = await scenarioFetch('workshop').fetch('/j_security_check', {
      method: 'POST',
      body: body('local-password'),
    });
    expect(oidc.status).toBe(404);
  });

  it('reads the form credentials from a Request passed instead of an init body', async () => {
    const local = scenarioFetch('local');
    const login = (password: string) =>
      new Request('http://localhost/j_security_check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ j_username: 'alex', j_password: password }),
      });
    expect((await local.fetch(login('local-password'))).status).toBe(200);
    expect((await local.fetch(login('nope'))).status).toBe(401);
  });

  it('applies the flags of the selected state from the first request', async () => {
    const ended = scenarioFetch('workshop#session-ended');
    const refused = await ended.fetch('/api/v1/session');
    expect(refused.status).toBe(401);
    expect((await refused.json()).outcome).toBe('UNAUTHENTICATED');
    const ordinary = scenarioFetch('workshop');
    expect((await ordinary.fetch('/api/v1/session')).status).toBe(200);
    const replaced = scenarioFetch('workshop#session-replaced');
    const first = (await (await replaced.fetch('/api/v1/session')).json()).csrfToken;
    expect(first).not.toBe((await (await ordinary.fetch('/api/v1/session')).json()).csrfToken);
  });

  it('replaces the anti-CSRF token when a state replaces the session, and ends it with session-ended', async () => {
    const scenario = scenarioFetch('workshop');
    const token = async () => (await (await scenario.fetch('/api/v1/session')).json()).csrfToken;
    const first = await token();
    scenario.goto('session-replaced');
    expect(await token()).not.toBe(first);
    scenario.goto('session-ended');
    const ended = await scenario.fetch('/api/v1/session');
    expect(ended.status).toBe(401);
    expect(await ended.json()).toEqual({
      outcome: 'UNAUTHENTICATED',
      login: '/api/v1/auth/login',
    });
    expect((await scenario.fetch('/api/v1/status')).status).toBe(200);
  });

  it('has exactly the handlers of the mock engine, each with its own answer', () => {
    // The enum of the mock is the single definition (web-mock `Handler`): its names are read, not copied.
    const source = fs.readFileSync(
      path.resolve(SCENARIO_DIR, '../../java/de/cuioss/notary/audit/mock/scenario/Handler.java'),
      'utf8',
    );
    const names = [...source.matchAll(/^\s+[A-Z_]+\("([a-z-]+)"[,)]/gm)].map((match) => match[1]);
    expect(names.length).toBeGreaterThan(0);
    expect(names).toContain('risk-draft');
    expect([...HANDLERS.keys()].sort()).toEqual(names.sort());
  });

  it.each([
    ['FIRST_LOGIN_ALLOWED', FIRST_LOGIN_REQUESTS],
    ['SHELL', SHELL_REQUESTS],
  ])('lets exactly the requests of %s of the mock engine through', (name, requests) => {
    // The sets of the mock are the single definition: they are read from its source, their constants resolved.
    const source = fs.readFileSync(
      path.resolve(SCENARIO_DIR, '../../java/de/cuioss/notary/audit/mock/runtime/MockEngine.java'),
      'utf8',
    );
    const constants = new Map(
      [...source.matchAll(/static final String ([A-Z_]+) =([^;]+);/g)].map((match) => [
        match[1],
        match[2],
      ]),
    );
    const textOf = (expression: string): string =>
      expression
        .split('+')
        .map((part) => part.trim())
        .map((part) => (part.startsWith('"') ? part.slice(1, -1) : textOf(constants.get(part)!)))
        .join('');
    const members = source.split(`Set<String> ${name} = Set.of(`)[1].split(');')[0];
    const mock = members.split(',').map(textOf);
    expect(mock.length).toBeGreaterThan(5);
    // The login itself is the mock server's business and is not emulated here.
    const isLogin = (request: string) => /\/auth\/(?:login|callback)$/.test(request);
    expect([...requests].filter((request) => !isLogin(request)).sort()).toEqual(
      mock.filter((request) => !isLogin(request)).sort(),
    );
  });

  describe('the rail, which the application answers', () => {
    /** The groups of the answer, each as `id: element element`. */
    async function drawn(reference: string, configuration?: string): Promise<string> {
      const answer = (await (
        await scenarioFetch(reference, configuration).fetch('/api/v1/rail')
      ).json()) as { groups: { id: string; entries: { element: string }[] }[] };
      return answer.groups
        .map(({ id, entries }) => `${id}: ${entries.map(({ element }) => element).join(' ')}`)
        .join(' | ');
    }

    // The rows of `RecordedAnswersTest` of `test-server`: the twin answers what the test server answered.
    it.each([
      [
        'workshop',
        undefined,
        'work: due samm threat-models incident-reports isms | documents: test-note',
      ],
      ['workshop', 'module-off', 'work: due samm incident-reports isms | documents: test-note'],
      [
        'workshop',
        'category-placed',
        'work: due samm test-note threat-models incident-reports isms',
      ],
      [
        'workshop',
        'unlisted',
        'work: due samm threat-models isms incident-reports | documents: meeting-minutes test-note',
      ],
      [
        'workshop',
        'reordered',
        'documents: due test-note | work: isms samm incident-reports threat-models',
      ],
      [
        'workshop#category-only-switched-off',
        undefined,
        'work: due samm threat-models incident-reports isms',
      ],
      [
        'workshop#category-two',
        undefined,
        'work: due samm threat-models incident-reports isms | documents: test-note meeting-minutes',
      ],
      ['catalog-admin', undefined, 'work: due samm'],
      ['category-admin', undefined, 'work: due | documents: test-note'],
      ['no-rights', undefined, 'work: due'],
      ['empty', undefined, 'work: due samm threat-models isms'],
    ])(
      'answers the rail of %s under the configuration %s',
      async (reference, configuration, expected) => {
        expect(await drawn(reference, configuration)).toBe(
          `${expected} | registers: catalogs reports settings`,
        );
      },
    );

    it('names the configuration of every state that scripts a list of the categories of its own', () => {
      const scripting = fs
        .readdirSync(SCENARIO_DIR)
        .filter((file) => file.endsWith('.json'))
        .flatMap((file) => {
          const { states } = JSON.parse(fs.readFileSync(path.join(SCENARIO_DIR, file), 'utf8')) as {
            states?: Record<string, { routes?: Record<string, unknown> }>;
          };
          return Object.entries(states ?? {})
            .filter(([, state]) => state.routes?.['GET /api/v1/categories'] !== undefined)
            .map(([state]) => `${file.slice(0, -'.json'.length)}#${state}`);
        });
      expect(scripting).not.toEqual([]);
      expect(scripting.filter((state) => !CONFIGURATION_OF_A_STATE.has(state))).toEqual([]);
    });

    it('answers the recorded answer whatever the state of the scenario is', async () => {
      const scenario = scenarioFetch('workshop');
      const before = await (await scenario.fetch('/api/v1/rail')).json();
      scenario.goto('saved-by-other');
      expect(await (await scenario.fetch('/api/v1/rail')).json()).toEqual(before);
    });

    it('fails for a configuration no answer of the profile is recorded under', async () => {
      await expect(scenarioFetch('read-only', 'module-off').fetch('/api/v1/rail')).rejects.toThrow(
        'rail.json records no answer for read-only under module-off',
      );
      await expect(
        scenarioFetch('workshop', 'no-such-configuration').fetch('/api/v1/rail'),
      ).rejects.toThrow('rail.json records no answer for workshop under no-such-configuration');
    });

    it('answers the members of an entry', async () => {
      const answer = await scenarioFetch('workshop').fetch('/api/v1/rail');
      const { groups } = (await answer.json()) as {
        groups: { name: unknown; entries: unknown[] }[];
      };
      expect(groups[0]?.name).toEqual({ en: 'Work', de: 'Arbeit' });
      expect(groups[0]?.entries[0]).toEqual({
        element: 'due',
        source: 'lens',
        display: {
          name: 'lens.due',
          description: 'lens.due.description',
          icon: 'lens-due',
          color: 'grey',
        },
        address: '/',
      });
      expect(Object.keys(groups[0]?.entries[1] as object).sort()).toEqual([
        'address',
        'display',
        'element',
        'source',
      ]);
    });

    it('names texts of the catalogue for every fixed lens and for their group, in both languages', async () => {
      const answer = await scenarioFetch('no-rights').fetch('/api/v1/rail');
      const { groups } = (await answer.json()) as {
        groups: { name: unknown; entries: { display: { name: string; description: string } }[] }[];
      };
      const keys = groups.flatMap(({ entries }) =>
        entries.flatMap(({ display }) => [display.name, display.description]),
      );
      expect(keys).toHaveLength(8);
      // The fixed lenses of the application are those of the web app, in its order.
      expect(
        (groups as unknown as { entries: { element: string }[] }[]).flatMap(({ entries }) =>
          entries.map(({ element }) => element),
        ),
      ).toEqual([...LENSES]);
      // And each stands at the address the web app has for that lens.
      expect(
        (groups as unknown as { entries: { element: Lens; address: string }[] }[]).flatMap(
          ({ entries }) => entries.map(({ element, address }) => [element, address]),
        ),
      ).toEqual(LENSES.map((lens) => [lens, lensAddress(lens)]));
      for (const locale of ['en', 'de'] as const) {
        const messages = loadMessages(locale);
        expect([...keys, 'shell.group.registers'].filter((key) => !messages[key])).toEqual([]);
      }
    });

    it('answers the rail before the own entry is saved, as the application does, and not without a session', async () => {
      const scenario = scenarioFetch('first-login');
      const answered = await scenario.fetch('/api/v1/rail');
      expect(answered.status).toBe(200);
      expect(await drawn('first-login')).toBe(
        'work: due samm | registers: catalogs reports settings',
      );
      const refused = await scenario.fetch('/api/v1/samm/models');
      expect(await refused.json()).toEqual({ outcome: 'FIRST_LOGIN_REQUIRED' });
      const ended = scenarioFetch('workshop#session-ended');
      expect((await ended.fetch('/api/v1/rail')).status).toBe(401);
    });
  });

  describe('the risk-draft handler of the mock', () => {
    const CHECKOUT = 'threat-models/service/payment-api/model/checkout-flow';
    const draft = async (scenario: ReturnType<typeof scenarioFetch>, origin: string) => {
      const answer = await scenario.fetch(
        `/api/v1/isms/risks/draft?origin=${encodeURIComponent(origin)}`,
      );
      return { status: answer.status, body: await answer.json() };
    };

    type Context = Parameters<NonNullable<ReturnType<typeof HANDLERS.get>>>[0];
    /** Calls the handler alone, over answers given by the test instead of a scenario. */
    const handle = async (origin: string | null, bodies: Record<string, unknown>) => {
      const url = new URL('http://localhost/api/v1/isms/risks/draft');
      if (origin !== null) url.searchParams.set('origin', origin);
      const context: Context = {
        method: 'GET',
        bodyText: '',
        url,
        data: undefined,
        captures: {},
        rights: [],
        answers: {
          read: (address: string) => bodies[address],
          paths: (pattern: RegExp) =>
            Object.keys(bodies)
              .filter((key) => pattern.test(key))
              .sort(),
        },
      };
      const handler = HANDLERS.get('risk-draft');
      if (handler === undefined) throw new Error('no handler risk-draft');
      const answer = handler(context);
      return { status: answer.status, body: await answer.json() };
    };

    it('builds the draft of a gap no route lists from the gap answer of its scope', async () => {
      const origin = `samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H1}/practice/sm`;
      const { status, body } = await draft(scenarioFetch('workshop'), origin);
      expect(status).toBe(200);
      expect(body.origin).toMatchObject({
        ref: origin,
        kind: 'samm-gap',
        address: `/samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H1}/practice/sm`,
      });
      expect(body.origin.title).toMatch(/^Organisation 2026 H1, \S/);
      expect(body.fields['/title']).toMatch(/ scope is below its target$/);
      expect(body.fields['/description']).toContain('scores 1.125');
      expect(body.fields['/description']).toContain('the target of the scope is 2.5.');
      expect(body.fields['/treatment']).toBe('mitigate');
    });

    /** The origin of the gap of `gapOfALanguage`: its scope, its assessment and its practice. */
    const ORGANISATION_H1_SM = `samm/scope/${ORGANISATION}/assessment/h1/practice/sm`;

    /** The answers of a gap whose model answer names a language, the same as `gapOfALanguage` of `RiskDraftTest`. */
    const gapOfALanguage = (language: string): Record<string, unknown> => ({
      [`/api/v1/samm/${ORGANISATION}/gaps`]: {
        scope: ORGANISATION,
        assessment: { id: 'h1', title: 'Assessment H1', modelVersion: 'v2' },
        gaps: [
          {
            practice: 'sm',
            score: 1.0,
            target: 2.5,
            risk: null,
          },
        ],
      },
      '/api/v1/samm/models/v2': {
        language,
        functions: [{ practices: [{ id: 'sm', name: 'Strategy and Metrics' }] }],
      },
      [`/api/v1/samm/scopes/${ORGANISATION}`]: {
        title: 'Organisation',
        subject: { kind: 'team', id: 'platform' },
      },
    });

    it('writes the gap prefill in English when the model answer is English, as in the base state', async () => {
      const { status, body } = await handle(ORGANISATION_H1_SM, gapOfALanguage('en'));
      expect(status).toBe(200);
      expect(body.fields['/title']).toBe(
        'Strategy and Metrics of the Organisation scope is below its target',
      );
      expect(body.fields['/description']).toBe(
        'The released assessment Assessment H1 scores 1 for Strategy and Metrics; the target of the scope is 2.5.',
      );
    });

    it('writes the gap prefill in German, with a decimal comma, when the model answer is German, as in content-language-de', async () => {
      const { status, body } = await handle(ORGANISATION_H1_SM, gapOfALanguage('de'));
      expect(status).toBe(200);
      expect(body.fields['/title']).toBe(
        'Strategy and Metrics im Bereich Organisation liegt unter dem Ziel',
      );
      expect(body.fields['/description']).toBe(
        'Die freigegebene Bewertung Assessment H1 erreicht 1 für Strategy and Metrics; das Ziel des Bereichs ist 2,5.',
      );
      expect(body.origin.title).toBe('Assessment H1, Strategy and Metrics');
      expect(body.fields['/owner']).toBe('catalogs/team/platform');
      expect(body.fields['/treatment']).toBe('mitigate');
    });

    it('builds the draft of a gap in German in the state content-language-de of workshop', async () => {
      const origin = `samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H1}/practice/sm`;
      const { status, body } = await draft(scenarioFetch('workshop#content-language-de'), origin);
      expect(status).toBe(200);
      expect(body.fields['/title']).toMatch(/ liegt unter dem Ziel$/);
      expect(body.fields['/description']).toContain('erreicht 1,125');
      expect(body.fields['/description']).toContain('das Ziel des Bereichs ist 2,5.');
    });

    it('builds the draft of an open threat without a countermeasure from the read of its model', async () => {
      const { status, body } = await draft(scenarioFetch('workshop'), `${CHECKOUT}/threat/T-01`);
      expect(status).toBe(200);
      expect(body.origin).toEqual({
        ref: `${CHECKOUT}/threat/T-01`,
        kind: 'threat',
        title: 'Payment API, checkout flow: T-01',
        address: threatAddresses.modelAddress('payment-api', 'checkout-flow'),
      });
      expect(body.fields['/title']).toBe('Tampering with the amount in the checkout request');
      expect(body.fields['/description']).toBe(
        'An attacker changes the amount in the request and pays less than the order is worth.',
      );
      expect(body.fields).not.toHaveProperty('/treatment');
    });

    it('answers ORIGIN_HAS_RISK for a gap with a risk and for a transferred threat', async () => {
      const risk = {
        id: 'R-015',
        entry: 'r-015',
        title: 'Testing',
        address: riskAddresses.riskAddress('R-015'),
      };
      const gap = await handle('samm/scope/a/assessment/a-1/practice/st', {
        '/api/v1/samm/a/gaps': {
          scope: 'a',
          assessment: { id: 'a-1' },
          gaps: [{ practice: 'st', risk }],
        },
      });
      expect(gap).toEqual({ status: 409, body: { outcome: 'ORIGIN_HAS_RISK', risk } });
      const threat = await handle('threat-models/service/s-1/model/m-1/threat/T-7', {
        '/api/v1/threat-models/s-1/m-1': { id: 'd-1' },
        '/api/v1/documents/threat-models/d-1': {
          parts: {
            model: {
              value: {
                threats: [{ id: 'T-7', attributes: { transferred: 'isms/risk/R-009' } }],
              },
            },
          },
        },
        // The register is read under the key as the reference writes it, upper case, never the lower case entry.
        '/api/v1/documents/isms-register/R-009': { title: 'Replay' },
        '/api/v1/documents/isms-register/r-009': { title: 'Not the key of the register' },
      });
      expect(threat).toEqual({
        status: 409,
        body: {
          outcome: 'ORIGIN_HAS_RISK',
          risk: {
            id: 'R-009',
            entry: 'r-009',
            title: 'Replay',
            address: riskAddresses.riskAddress('R-009'),
          },
        },
      });
      // in the scenario the transferred threat answers its risk as well
      expect(
        (await draft(scenarioFetch('workshop'), `${CHECKOUT}/threat/T-07`)).body,
      ).toMatchObject({
        outcome: 'ORIGIN_HAS_RISK',
        risk: { id: 'R-009' },
      });
    });

    it('answers ORIGIN_NOT_TRANSFERABLE for a mitigated threat no route lists', async () => {
      expect(await draft(scenarioFetch('workshop'), `${CHECKOUT}/threat/T-05`)).toEqual({
        status: 409,
        body: { outcome: 'ORIGIN_NOT_TRANSFERABLE' },
      });
    });

    it('answers 404 NOT_FOUND for an origin the answers do not hold, and 422 for a missing or malformed one', async () => {
      const workshop = scenarioFetch('workshop');
      for (const origin of [
        `${CHECKOUT}/threat/T-98`,
        'threat-models/service/payment-api/model/no-such-model/threat/T-01',
        'threat-models/service/no-such-service/model/checkout-flow/threat/T-01',
        `samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H1}/practice/zz`,
        `samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H2}/practice/sm`,
        `samm/scope/${SHOP}/assessment/${ORGANISATION_2026_H1}/practice/sm`,
      ]) {
        expect(await draft(workshop, origin), origin).toEqual({
          status: 404,
          body: { outcome: 'NOT_FOUND' },
        });
      }
      // a model whose answer names no document, and one whose document no route answers
      for (const model of [{}, { id: 'd-1' }]) {
        expect(
          await handle('threat-models/service/s-1/model/m-1/threat/T-1', {
            '/api/v1/threat-models/s-1/m-1': model,
          }),
        ).toEqual({ status: 404, body: { outcome: 'NOT_FOUND' } });
      }
      expect(await handle(null, {})).toEqual({
        status: 422,
        body: { outcome: 'VALIDATION', errors: [{ pointer: '/origin', code: 'REQUIRED' }] },
      });
      expect((await handle('catalogs/service/payment-api', {})).body.errors[0].code).toBe(
        'PATTERN',
      );
    });

    /** The read of a threat model with one threat and the given countermeasures. */
    const modelRead = (threat: Record<string, unknown>, mitigations: unknown[] = []) => ({
      title: 'Payments',
      model: 'v3',
      service: { id: 'payments' },
      parts: { model: { value: { threats: [threat], mitigations } } },
    });

    it.each(['reviewed', '', 'ACCEPTED', 'open'])(
      'reads the status %j of a threat with no countermeasure as the application does: open, drafted',
      async (status) => {
        const answer = await handle('threat-models/service/s-1/model/m-1/threat/T-1', {
          '/api/v1/threat-models/s-1/m-1': { id: 'd-1' },
          '/api/v1/documents/threat-models/d-1': modelRead({
            id: 'T-1',
            name: 'Tampering',
            attributes: { status },
          }),
        });
        expect(answer.status).toBe(200);
        expect(answer.body.fields).not.toHaveProperty('/treatment');
      },
    );

    it.each(['reviewed', '', 'mitigated', 'open'])(
      'refuses a threat of the status %j with a countermeasure as not transferable',
      async (status) => {
        const answer = await handle('threat-models/service/s-1/model/m-1/threat/T-1', {
          '/api/v1/threat-models/s-1/m-1': { id: 'd-1' },
          '/api/v1/documents/threat-models/d-1': modelRead(
            { id: 'T-1', name: 'Tampering', attributes: { status } },
            [{ attributes: { threat: 'T-1' } }],
          ),
        });
        expect(answer).toEqual({ status: 409, body: { outcome: 'ORIGIN_NOT_TRANSFERABLE' } });
      },
    );

    it('accepts the upper-case ids of the documents and the segments, the dot and the underscore in the id of a threat', async () => {
      const document = '01JZB1C3E5G7J9M1P3R5T7W9Y2';
      const gap = `samm/scope/${document}/assessment/${document}/practice/sm`;
      expect(
        (
          await handle(gap, {
            [`/api/v1/samm/${ORGANISATION}/gaps`]: {
              scope: document,
              assessment: { id: document, title: 'H1', modelVersion: 'v2' },
              gaps: [{ practice: 'sm', score: 1, target: 2, risk: null }],
            },
          })
        ).status,
      ).toBe(200);
      for (const id of ['T.1', 'T_1', 'threat.v2_a-b', '1']) {
        const answer = await handle(`threat-models/service/S-1/model/M.1_a/threat/${id}`, {
          '/api/v1/threat-models/S-1/M.1_a': { id: document },
          [`/api/v1/documents/threat-models/${document}`]: modelRead({
            id,
            name: 'Tampering',
            attributes: {},
          }),
        });
        expect(answer.status, id).toBe(200);
        expect(answer.body.origin.title, id).toBe(`Payments: ${id}`);
      }
    });

    it.each([
      'threat-models/service/payments/model/checkout/threat/',
      'threat-models/service/payments/model/checkout/threat/_a',
      'threat-models/service/.payments/model/checkout/threat/T-01',
      'threat-models/service/payments/model/.checkout/threat/T-01',
      'threat-models/service/payments/model/checkout/threat/T 01',
      'threat-models/service/payments/model/checkout/threat/T-01/',
      'threat-models/service/payments/model/checkout',
      'threat-models/service/payments/model/checkout#T-01',
      '/threat-models/service/payments/model/checkout/threat/T-01',
      'threat-models:threat-model/payments#T-01',
      `threat-models/service/${'s'.repeat(65)}/model/checkout/threat/T-01`,
      `threat-models/service/payments/model/${'m'.repeat(65)}/threat/T-01`,
      'samm-assessments:assessment/x#sm',
      'samm/scope/x/assessment/y',
      'samm/scope/x/assessment/y/practice/',
      'samm/scope/x/assessment/y/practice/sm/',
      '/samm/scope/x/assessment/y/practice/sm',
      `samm/scope/${'s'.repeat(65)}/assessment/y/practice/sm`,
      `samm/scope/x/assessment/${'a'.repeat(65)}/practice/sm`,
    ])('refuses the origin %j of another form than the specification', async (origin) => {
      expect((await handle(origin, {})).body.errors[0].code).toBe('PATTERN');
    });

    it.each(['', '  ', '\u00a0', '\u3000', '\ufeff'])(
      'asks for the origin %j when it is only blanks, as the mock does',
      async (origin) => {
        expect((await handle(origin, {})).body.errors[0].code).toBe('REQUIRED');
      },
    );

    it('lets a route whose key lists the origin override the handler for that one origin', async () => {
      const workshop = scenarioFetch('workshop');
      // The handler cannot tell a gap of an unreleased assessment or a practice without gap from no origin at all.
      expect(await draft(workshop, paymentsPractice(PAYMENTS_2026_Q4, 'sm'))).toEqual({
        status: 409,
        body: { outcome: 'ORIGIN_NOT_RELEASED' },
      });
      expect(
        await draft(
          workshop,
          `samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H1}/practice/sb`,
        ),
      ).toEqual({
        status: 409,
        body: { outcome: 'ORIGIN_NOT_A_GAP' },
      });
      // The listed draft of payments 2026 Q2 answers its fixture, not the built draft.
      const listed = await draft(workshop, paymentsPractice(PAYMENTS_2026_Q2, 'sm'));
      const fixture = bodyOf({ body_file: 'isms-draft-gap-sm.json' });
      expect(listed).toEqual({ status: 200, body: fixture });
    });
  });

  describe('the query-keyed routes and the search of the mock', () => {
    const N6 = '/api/v1/documents/test-notes/01JZ8W1E3G5J7M9P1R3T5X7Z9B';

    it('answers a key with a query to a request that holds it, and a key without query to any query', async () => {
      const scenario = scenarioFetch('workshop');
      const read = async (query: string) => await (await scenario.fetch(`${N6}${query}`)).json();
      expect((await read('?at=v1')).at.ref).toBe('v1');
      expect((await read('?at=v1&x=1')).at.ref).toBe('v1');
      expect((await read('?at=4be0c3a')).state).toBe('in-review');
      expect((await read('')).at).toBeUndefined();
      expect((await read('?x=1')).at).toBeUndefined();
      expect((await read('?at=deadbee')).outcome).toBe('NOT_FOUND');
      const malformed = await scenario.fetch(`${N6}?at=zzz`);
      expect(malformed.status).toBe(422);
      expect(await malformed.json()).toMatchObject({
        errors: [{ pointer: '/at', code: 'FORMAT' }],
      });
    });

    it('answers the administration of the categories and the configuration by the rights on the alias configuration, like the mock', async () => {
      const ADMIN = '/api/v1/admin';
      const configuration = scenarioFetch('config-admin');
      const diff = async (query: string) =>
        await configuration.fetch(`${ADMIN}/configuration/diff${query}`);
      expect((await (await diff('?to=d41c7a9')).json()).to).toBe('d41c7a9');
      expect((await (await diff('?to=0b9d2e4')).json()).from).toBeNull();
      expect((await diff('')).status).toBe(422);
      expect((await diff('?to=zzz')).status).toBe(422);
      expect((await diff('?to=0000000')).status).toBe(404);
      // a key without query answers any query: the default diff of a category with a pair of names
      const categories = scenarioFetch('category-admin');
      const pair = await categories.fetch(
        `${ADMIN}/categories/test-note/diff?from=active&to=draft`,
      );
      expect((await pair.json()).sections).toHaveLength(3);
      expect((await categories.fetch(`${ADMIN}/categories/test-note`)).status).toBe(200);
      expect((await categories.fetch(`${ADMIN}/categories/nope`)).status).toBe(404);
      // the right belongs to the profile: the other administrator and the workshop are refused
      expect((await categories.fetch(`${ADMIN}/configuration`)).status).toBe(403);
      expect((await scenarioFetch('workshop').fetch(`${ADMIN}/categories`)).status).toBe(403);
      expect((await (await configuration.fetch('/api/v1/session')).json()).rights).toEqual([
        { repository: 'configuration', actions: ['administer-configuration'] },
      ]);
    });

    it('searches the index of the repositories the rights read, like the handler of the mock', async () => {
      const scenario = scenarioFetch('workshop');
      const search = async (query: string) => await scenario.fetch(`/api/v1/search${query}`);
      const rotation = await (await search('?q=rotation')).json();
      expect(rotation.results.map((hit: { id: string }) => hit.id)).toEqual([
        '01JZ8Q4Y5N6V7X8B9C0D1E2F3G',
      ]);
      const payments = await (await search('?q=PAYMENTS')).json();
      expect(payments.results.map((hit: { title: string }) => hit.title)).toEqual([
        'Payments 2025 Q4',
        'Payments 2026 Q2',
        'Payments 2026 Q4',
        'Security Testing of the payments scope is below its target',
      ]);
      expect((await (await search('')).json()).errors[0].code).toBe('REQUIRED');
      expect((await (await search('?q=a')).json()).errors[0].code).toBe('MIN_LENGTH');
      expect((await (await search(`?q=${'x'.repeat(201)}`)).json()).errors[0].code).toBe(
        'MAX_LENGTH',
      );
      expect((await (await search('?q=ZZZZ')).json()).results).toEqual([]);
    });

    type SearchContext = Parameters<NonNullable<ReturnType<typeof HANDLERS.get>>>[0];
    /** Calls the search handler alone over a tiny index and no catalog, as `SearchDocumentsHandlerTest` does. */
    const searchTiny = async (query: string) => {
      const context: SearchContext = {
        method: 'GET',
        bodyText: '',
        url: new URL(`http://localhost/api/v1/search${query}`),
        data: {
          entries: [
            {
              repository: 'docs',
              id: 'n-1',
              title: 'Retention',
              tags: ['catalogs/topic/retention'],
            },
          ],
        },
        captures: {},
        rights: [{ repository: 'docs', actions: ['read'] }],
        answers: { read: () => undefined, paths: () => [] },
      };
      const handler = HANDLERS.get('search-documents');
      if (handler === undefined) throw new Error('no handler search-documents');
      const answer = handler(context);
      return { status: answer.status, body: await answer.json() };
    };

    it('takes a tag filter in place of q, counts an empty tag value as absent and refuses a tag no catalog declares, like the mock', async () => {
      expect(await searchTiny('?tagAll=')).toEqual({
        status: 422,
        body: { outcome: 'VALIDATION', errors: [{ pointer: '/q', code: 'REQUIRED' }] },
      });
      expect(
        await searchTiny(
          '?tagAll=catalogs%2Ftopic%2Fretention&tagAll=&tagNone=catalogs%2Fcompany%2Fgip',
        ),
      ).toEqual({
        status: 422,
        body: {
          outcome: 'VALIDATION',
          errors: [
            { pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' },
            { pointer: '/tagNone/0', code: 'REFERENCE_NOT_FOUND' },
          ],
        },
      });
      // an unknown tag is named by its position in the request, the empty value before it counted
      expect((await searchTiny('?tagAll=&tagAll=catalogs%2Ftopic%2Fnope')).body.errors).toEqual([
        { pointer: '/tagAll/1', code: 'REFERENCE_NOT_FOUND' },
      ]);
      // a q that is given keeps its rules beside a tag filter
      expect((await searchTiny('?q=a&tagAll=catalogs%2Ftopic%2Fretention')).body.errors).toEqual([
        { pointer: '/q', code: 'MIN_LENGTH' },
      ]);
    });

    describe('finds the tagged documents of the workshop across their repositories by a topic tag, like the mock', () => {
      const SUPPLIER = [
        'isms-core/01JZB1C3E5G7J9M1P3R5T7W9Y2',
        'threat-models/payment-api-checkout-flow',
        'isms-incidents-2026/01JZA2B4D6F8H0K2N4Q6S8V0X2',
      ];
      const KEY_MANAGEMENT = [
        'isms-register/R-004',
        'isms-incidents-2026/01JZ9V7P9S1T3W5Y7A9C1E3G5J',
        'threat-models/identity-provider-login-flow',
        'test-notes/01JZ8Q4Y5N6V7X8B9C0D1E2F3G',
      ];
      const located = async (query: string) => {
        const answer = await scenarioFetch('workshop').fetch(`/api/v1/search?${query}`);
        expect(answer.status, query).toBe(200);
        return (
          (await answer.json()) as { results: { repository: string; id: string }[] }
        ).results.map((hit) => `${hit.repository}/${hit.id}`);
      };

      it('keeps every tag of tagAll', async () => {
        expect(await located('tagAll=catalogs%2Ftopic%2Fsupplier')).toEqual(SUPPLIER);
        expect(await located('tagAll=catalogs%2Ftopic%2Fkey-management')).toEqual(KEY_MANAGEMENT);
        expect(
          await located('tagAll=catalogs%2Ftopic%2Fsupplier&tagAll=catalogs%2Ftopic%2Fretention'),
        ).toEqual(['threat-models/payment-api-checkout-flow']);
      });

      it.each([
        ['catalogs%2Ftopic%2Fsupplier', SUPPLIER],
        ['catalogs%2Ftopic%2Fkey-management', KEY_MANAGEMENT],
      ])(
        'drops each document of %s by tagNone, while its id alone finds it',
        async (tag, documents) => {
          for (const document of documents) {
            const id = document.slice(document.indexOf('/') + 1);
            expect(await located(`q=${id}`), document).toEqual([document]);
            expect(await located(`q=${id}&tagNone=${tag}`), document).toEqual([]);
          }
        },
      );
    });

    it('decodes a percent-encoded query key as the mock does: the origin of a risk, its slashes encoded', async () => {
      const scenario = scenarioFetch('workshop');
      const draft = async (origin: string) =>
        await scenario.fetch(`/api/v1/isms/risks/draft?origin=${origin}`);
      const gap = await draft(encodeURIComponent(paymentsPractice(PAYMENTS_2026_Q2, 'sm')));
      expect(gap.status).toBe(200);
      expect((await gap.json()).origin.kind).toBe('samm-gap');
      const refused = await draft(encodeURIComponent(paymentsPractice(PAYMENTS_2026_Q2, 'st')));
      expect(refused.status).toBe(409);
      expect((await refused.json()).risk.id).toBe('R-015');
      expect((await scenario.fetch('/api/v1/isms/risks/draft')).status).toBe(422);
    });

    it('follows a link of the flow and moves on, and answers the state of the flow', async () => {
      const scenario = scenarioFetch('workshop');
      const submit = await scenario.fetch(
        '/api/v1/documents/test-notes/01JZ8Z0H2K4N6Q8S0V2X4A6C8E/transitions/test-note.submit',
        { method: 'POST' },
      );
      expect(await submit.json()).toMatchObject({ outcome: 'TRANSITIONED' });
      expect(scenario.state()).toBe('note-submitted');
      const read = await scenario.fetch('/api/v1/documents/test-notes/01JZ8Z0H2K4N6Q8S0V2X4A6C8E');
      expect((await read.json()).state).toBe('in-review');
    });
  });

  describe('the document list handler of the mock (document-list)', () => {
    const N1 = '01JZ8Q4Y5N6V7X8B9C0D1E2F3G';
    const RETENTION = '01JZ8R7A9C1E3G5J7M9P1S3V5X';
    const list = async (reference: string, query: string) => {
      const answer = await scenarioFetch(reference).fetch(`/api/v1/documents/test-notes${query}`);
      return { status: answer.status, body: await answer.json() };
    };
    const ids = async (query: string) => {
      const { status, body } = await list('workshop', query);
      expect(status, query).toBe(200);
      return (body as { documents: { id: string }[] }).documents.map((row) => row.id);
    };

    it('answers the data file as written without a query, and the filtered answer of the fixture for tagAll', async () => {
      expect((await list('workshop', '')).body).toEqual(
        bodyOf({ body_file: 'documents-test-notes.json' }),
      );
      expect((await list('workshop', '?tagAll=catalogs%2Fcompany%2Fgip')).body).toEqual(
        bodyOf({ body_file: 'documents-test-notes-tagged-gip.json' }),
      );
      expect((await list('read-only', '?tagAll=catalogs%2Fcompany%2Fgip')).body).toEqual(
        bodyOf({ body_file: 'documents-test-notes-tagged-gip.json' }),
      );
    });

    it('keeps every tag of tagAll, one of tagAny and none of tagNone, combined with and', async () => {
      expect(
        await ids('?tagAll=catalogs%2Ftopic%2Fretention&tagAll=catalogs%2Fcompany%2Fgoogle'),
      ).toEqual([RETENTION]);
      expect(
        await ids('?tagAll=catalogs%2Ftopic%2Fretention&tagAll=catalogs%2Fcompany%2Fgip'),
      ).toEqual([]);
      expect(
        await ids('?tagAny=catalogs%2Fcompany%2Fgip&tagAny=catalogs%2Fcompany%2Fgoogle'),
      ).toEqual([RETENTION, N1]);
      const untagged = await ids(
        '?tagNone=catalogs%2Fcompany%2Fgip&tagNone=catalogs%2Fcompany%2Fgoogle',
      );
      expect(untagged).toHaveLength(7);
      expect(untagged).not.toContain(N1);
      expect(untagged).not.toContain(RETENTION);
      expect(
        await ids(
          '?tagAny=catalogs%2Fcompany%2Fgip&tagAny=catalogs%2Fcompany%2Fgoogle&tagNone=catalogs%2Ftopic%2Fretention',
        ),
      ).toEqual([N1]);
    });

    it('accepts a retired tag, keeps kind and state, and counts an empty value as absent', async () => {
      expect(await ids('?tagAll=catalogs%2Ftopic%2Fpaper-archive')).toEqual([RETENTION]);
      expect(await ids('?state=released&tagAny=catalogs%2Fcompany%2Fgip')).toEqual([N1]);
      expect(await ids('?state=draft&tagAny=catalogs%2Fcompany%2Fgip')).toEqual([]);
      expect(await ids('?kind=minutes')).toEqual([]);
      expect(await ids('?kind=&state=&tagAll=&tagAny=&tagNone=')).toHaveLength(9);
      expect(await ids('?tagAll=&tagAll=catalogs%2Fcompany%2Fgip')).toEqual([N1]);
      // A value of blanks only counts as absent too, and a tag is read without the blanks at its ends, as for persons.
      expect(await ids('?tagAll=%20&tagAll=%20catalogs%2Fcompany%2Fgip%20')).toEqual([N1]);
    });

    it('refuses an unknown tag and a tag of a catalog that does not apply to documents, at the pointer of each value', async () => {
      expect(
        await list(
          'workshop',
          '?tagAll=catalogs%2Fcompany%2Fgip&tagAll=catalogs%2Ftopic%2Fnope&tagNone=catalogs%2Fteam%2Fplatform',
        ),
      ).toEqual({
        status: 422,
        body: {
          outcome: 'VALIDATION',
          errors: [
            { pointer: '/tagAll/1', code: 'REFERENCE_NOT_FOUND' },
            { pointer: '/tagNone/0', code: 'REFERENCE_NOT_FOUND' },
          ],
        },
      });
    });
  });

  describe('the path templates, requires, the catalog-entry handler and the confirmation flag of the mock', () => {
    const CATALOG = '/api/v1/catalogs';
    const post = { method: 'POST', body: '{}' };

    it('answers a {name} segment with the handler, and an exact path before it', async () => {
      const scenario = scenarioFetch('workshop');
      const entry = await scenario.fetch(`${CATALOG}/service/payment-api`);
      expect(entry.status).toBe(200);
      expect(await entry.json()).toMatchObject({
        catalog: 'service',
        id: 'payment-api',
        retired: false,
        effective: { cycle: null },
      });
      const schema = await (await scenario.fetch(`${CATALOG}/service/schema`)).json();
      expect(schema.schema.required).toContain('protection-needs');
      const unknown = await scenario.fetch(`${CATALOG}/service/no-such`);
      expect(unknown.status).toBe(404);
      expect(await unknown.json()).toEqual({ outcome: 'NOT_FOUND' });
      const none = await scenario.fetch(`${CATALOG}/service/`);
      expect((await none.json()).outcome).toBe('MOCK_NO_ROUTE');
    });

    it('computes the effective needs of the cycle and the retired dependency like the mock data', async () => {
      const scenario = scenarioFetch('workshop');
      const reporting = await (await scenario.fetch(`${CATALOG}/service/reporting`)).json();
      expect(reporting.effective.cycle).toEqual([
        'catalogs/service/reporting',
        'catalogs/service/report-scheduler',
      ]);
      expect(reporting.effective.dependencies[0]).toMatchObject({
        ref: 'catalogs/service/ledger',
        retired: true,
        counts: false,
      });
      expect(reporting.effective.decidedBy.integrity).toBe('catalogs/service/reporting');
    });

    it('refuses a write without the right administer-catalogs with 403 FORBIDDEN, and answers it with the right', async () => {
      const workshop = scenarioFetch('workshop');
      for (const [method, address] of [
        ['POST', `${CATALOG}/service`],
        ['PUT', `${CATALOG}/service/payment-api`],
        ['POST', `${CATALOG}/service/payment-api/retirement`],
        ['POST', `${CATALOG}/import/backstage/preview`],
        ['POST', '/api/v1/directory/erasures'],
      ]) {
        const answer = await workshop.fetch(address, { method, body: '{}' });
        expect(answer.status, address).toBe(403);
        expect(await answer.json(), address).toEqual({ outcome: 'FORBIDDEN' });
      }
      // With the right the link answers and moves on.
      const admin = scenarioFetch('catalog-admin');
      expect((await admin.fetch(`${CATALOG}/service`, post)).status).toBe(201);
      expect(admin.state()).toBe('service-created');
    });

    it('chooses the exact link before the template and moves on', async () => {
      const scenario = scenarioFetch('catalog-admin');
      const other = await scenario.fetch(`${CATALOG}/service/payment-api/retirement`, post);
      expect(await other.json()).toMatchObject({ outcome: 'RETIRED', id: 'payment-api' });
      expect(scenario.state()).toBe('ready');
      await scenario.fetch(`${CATALOG}/service/customer-portal/retirement`, post);
      expect(scenario.state()).toBe('service-retired');
      const save = await scenario.fetch(`${CATALOG}/service/customer-portal`, {
        method: 'PUT',
        body: '{}',
      });
      expect(save.status).toBe(409);
    });

    it('answers a save SAVED, a retired entry RETIRED and a retirement RETIRED, with the times of the mock', async () => {
      const scenario = scenarioFetch('catalog-admin');
      const saved = await (
        await scenario.fetch(`${CATALOG}/team/payments`, { method: 'PUT', body: '{}' })
      ).json();
      expect(saved).toEqual({
        outcome: 'SAVED',
        catalog: 'team',
        id: 'payments',
        at: '2026-11-26T09:30:00Z',
      });
      const retired = await scenario.fetch(`${CATALOG}/team/legacy-billing`, {
        method: 'PUT',
        body: '{}',
      });
      expect(retired.status).toBe(409);
      const retirement = await (
        await scenario.fetch(`${CATALOG}/role/developer/retirement`, post)
      ).json();
      expect(retirement).toEqual({
        outcome: 'RETIRED',
        catalog: 'role',
        id: 'developer',
        at: '2026-11-26T09:35:00Z',
      });
      const wrong = await scenario.fetch(`${CATALOG}/role/developer`, { method: 'DELETE' });
      expect((await wrong.json()).outcome).toBe('MOCK_NO_ROUTE');
    });

    it('carries directoryConfirmationDue in the session, by scenario and by state', async () => {
      const scenario = scenarioFetch('workshop');
      const due = async () =>
        (await (await scenario.fetch('/api/v1/session')).json()).directoryConfirmationDue;
      expect(await due()).toBe(false);
      scenario.goto('confirmation-due');
      expect(await due()).toBe(true);
      await scenario.fetch('/api/v1/directory/me/confirmation', post);
      expect(scenario.state()).toBe('confirmation-done');
      expect(await due()).toBe(false);
      for (const name of ['no-rights', 'first-login', 'catalog-admin', 'read-only']) {
        const session = await (await scenarioFetch(name).fetch('/api/v1/session')).json();
        expect(session.directoryConfirmationDue, name).toBe(false);
      }
    });

    it('lets a session without a right ask for the confirmation, as the shell does', async () => {
      const scenario = scenarioFetch('no-rights');
      const answer = await scenario.fetch('/api/v1/directory/me/confirmation', post);
      expect(answer.status).toBe(404);
      expect((await answer.json()).outcome).toBe('MOCK_NO_ROUTE');
    });
  });

  describe('the preview handler of the mock (render-asciidoc)', () => {
    const render = async (scenario: ReturnType<typeof scenarioFetch>, body: unknown) => {
      const answer = await scenario.fetch('/api/v1/render/asciidoc', {
        method: 'POST',
        body: typeof body === 'string' ? body : JSON.stringify(body),
      });
      return { status: answer.status, body: await answer.json() };
    };

    it('renders the example of the register', async () => {
      expect(
        await render(scenarioFetch('workshop'), {
          source: '== Decision\n\nWe *agree* to rotate the keys, see `ops/keys`.',
        }),
      ).toEqual({
        status: 200,
        body: {
          html: '<h2>Decision</h2><div><p>We <strong>agree</strong> to rotate the keys, see <code>ops/keys</code>.</p></div>',
        },
      });
    });

    it('answers an empty source with no html, and escapes what is no markup of the source', async () => {
      expect((await render(scenarioFetch('read-only'), { source: '' })).body).toEqual({ html: '' });
      expect(renderAsciiDocLikeTheMock('<script>alert("x")</script> & \'y\'')).toBe(
        '<div><p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;</p></div>',
      );
    });

    it('renders lists, headings of every level, emphasis and lines of a paragraph', () => {
      expect(renderAsciiDocLikeTheMock('* one\n* _two_')).toBe(
        '<ul><li>one</li><li><em>two</em></li></ul>',
      );
      expect(renderAsciiDocLikeTheMock('====== six\n\nline 1\r\nline 2\n\n\n* not\nlist')).toBe(
        '<h6>six</h6><div><p>line 1<br>line 2</p></div><div><p>* not<br>list</p></div>',
      );
    });

    it('renders a blank source as nothing', () => {
      expect(renderAsciiDocLikeTheMock('  \n\n \n')).toBe('');
    });

    // The cases below repeat AsciiDocPreviewTest (web-mock) with the same source and the same expected HTML, so the
    // twin and the mock's renderer are pinned to one expectation.
    // The table syntax: https://docs.asciidoctor.org/asciidoc/latest/tables/build-a-basic-table/
    // The header row: https://docs.asciidoctor.org/asciidoc/latest/tables/add-header-row/
    describe('tables', () => {
      it('renders a table whose first row is not followed by a blank line without a header row', () => {
        expect(
          renderAsciiDocLikeTheMock('[cols="1,3"]\n|===\n|State |draft\n|Severity |high\n|==='),
        ).toBe(
          '<table><tbody><tr><td>State</td><td>draft</td></tr><tr><td>Severity</td><td>high</td></tr>' +
            '</tbody></table>',
        );
      });

      it.each([
        '|===\n|Name |Role\n\n|Alex |owner\n|===',
        '[options="header"]\n|===\n|Name |Role\n|Alex |owner\n|===',
        '[%header,cols="1,1"]\n|===\n|Name |Role\n|Alex |owner\n|===',
      ])(
        'renders the first row as the header row when a blank line follows it or the header option is set: %j',
        (source) => {
          expect(renderAsciiDocLikeTheMock(source)).toBe(
            '<table><thead><tr><th>Name</th><th>Role</th></tr></thead>' +
              '<tbody><tr><td>Alex</td><td>owner</td></tr></tbody></table>',
          );
        },
      );

      it('takes the number of columns from cols, so the cells of one row may stand on several lines', () => {
        expect(renderAsciiDocLikeTheMock('[cols="1,1"]\n|===\n|a\n|b\n|c |d\n|===')).toBe(
          '<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>',
        );
      });

      // The attribute list: https://docs.asciidoctor.org/asciidoc/latest/attributes/element-attributes/
      it.each([
        '[cols="1,1", options="header"]\n|===\n|Name\n|Role\n|Alex\n|owner\n|===',
        '[options="header", cols="1,1"]\n|===\n|Name\n|Role\n|Alex\n|owner\n|===',
      ])('reads cols and options also after a comma and a space: %j', (source) => {
        expect(renderAsciiDocLikeTheMock(source)).toBe(
          '<table><thead><tr><th>Name</th><th>Role</th></tr></thead>' +
            '<tbody><tr><td>Alex</td><td>owner</td></tr></tbody></table>',
        );
      });

      it.each([
        '[cols=99999999999]\n|===\n|a |b\n|===',
        '[cols="99999999999*,1"]\n|===\n|a |b\n|===',
      ])('bounds a column count beyond the int range instead of failing: %j', (source) => {
        expect(renderAsciiDocLikeTheMock(source)).toBe(
          '<table><tbody><tr><td>a</td><td>b</td></tr></tbody></table>',
        );
      });

      it('renders a table whose column count is the largest int', () => {
        expect(
          renderAsciiDocLikeTheMock('[cols=2147483647,options="header"]\n|===\n|a |b\n|==='),
        ).toBe('<table><thead><tr><th>a</th><th>b</th></tr></thead></table>');
      });

      it('bounds the column count inferred from a first line of 1,001 cells', () => {
        expect(renderAsciiDocLikeTheMock(`|===\n${'|x'.repeat(1_001)}\n|===`)).toBe(
          `<table><tbody><tr>${'<td>x</td>'.repeat(1_000)}</tr><tr><td>x</td></tr></tbody></table>`,
        );
      });

      it('keeps a first line of 1,000 cells as one row', () => {
        expect(renderAsciiDocLikeTheMock(`|===\n${'|x'.repeat(1_000)}\n|===`)).toBe(
          `<table><tbody><tr>${'<td>x</td>'.repeat(1_000)}</tr></tbody></table>`,
        );
      });

      it('adds no column for an empty entry at the end of the cols list', () => {
        expect(renderAsciiDocLikeTheMock('[cols="1,1,"]\n|===\n|a |b\n|c |d\n|===')).toBe(
          '<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>',
        );
      });

      it('counts an empty entry in the middle of the cols list as one column', () => {
        expect(renderAsciiDocLikeTheMock('[cols="1,,1"]\n|===\n|a |b |c\n|===')).toBe(
          '<table><tbody><tr><td>a</td><td>b</td><td>c</td></tr></tbody></table>',
        );
      });

      it('renders the inline marks inside the cells of a row in the shape of the deadlines', () => {
        expect(
          renderAsciiDocLikeTheMock(
            '[cols="3,2,1,2"]\n|===\n|Deadline |Due |Status |Sent\n' +
              '|NIS2 incident notification |2026-11-22T07:40:00Z |*MISSED* |2026-11-22T10:20:00Z\n|===',
          ),
        ).toBe(
          '<table><tbody><tr><td>Deadline</td><td>Due</td><td>Status</td><td>Sent</td></tr>' +
            '<tr><td>NIS2 incident notification</td><td>2026-11-22T07:40:00Z</td><td><strong>MISSED</strong></td>' +
            '<td>2026-11-22T10:20:00Z</td></tr></tbody></table>',
        );
      });

      it('escapes the text of a cell as everything else', () => {
        expect(renderAsciiDocLikeTheMock('|===\n|<b> |a & b\n|===')).toBe(
          '<table><tbody><tr><td>&lt;b&gt;</td><td>a &amp; b</td></tr></tbody></table>',
        );
      });
    });

    // The ordered list syntax: https://docs.asciidoctor.org/asciidoc/latest/lists/ordered/
    describe('ordered lists', () => {
      it('renders a block whose every line starts with a dot and a space as an ordered list', () => {
        expect(
          renderAsciiDocLikeTheMock(
            '. Open the login page\n. Enter a `valid` user\n. Submit the form',
          ),
        ).toBe(
          '<ol><li>Open the login page</li><li>Enter a <code>valid</code> user</li>' +
            '<li>Submit the form</li></ol>',
        );
        expect(renderAsciiDocLikeTheMock('. one\n. two')).toBe('<ol><li>one</li><li>two</li></ol>');
      });

      it('escapes the text of an ordered list item as everything else', () => {
        expect(
          renderAsciiDocLikeTheMock(
            ". <script>alert(1)</script>\n. <img src=x onerror='y'> & *<b>*",
          ),
        ).toBe(
          '<ol><li>&lt;script&gt;alert(1)&lt;/script&gt;</li>' +
            '<li>&lt;img src=x onerror=&#39;y&#39;&gt; &amp; <strong>&lt;b&gt;</strong></li></ol>',
        );
      });
    });

    // The description list syntax: https://docs.asciidoctor.org/asciidoc/latest/lists/description/
    describe('description lists', () => {
      it('renders lines of a term and a value as a description list', () => {
        expect(renderAsciiDocLikeTheMock('Severity:: high\nTickets:: SEC-2210')).toBe(
          '<dl><dt>Severity</dt><dd>high</dd><dt>Tickets</dt><dd>SEC-2210</dd></dl>',
        );
      });

      it('renders the star lines below a term as a list inside its value, in the shape of the response', () => {
        expect(
          renderAsciiDocLikeTheMock(
            'Actions::\n* Kind: containment; Done: _yes_\n* Kind: recovery; Done: no',
          ),
        ).toBe(
          '<dl><dt>Actions</dt><dd><ul><li>Kind: containment; Done: <em>yes</em></li>' +
            '<li>Kind: recovery; Done: no</li></ul></dd></dl>',
        );
      });
    });

    it('refuses a body without source, a source that is no string, and one over 65,536 bytes', async () => {
      const scenario = scenarioFetch('workshop');
      const required = {
        status: 422,
        body: { outcome: 'VALIDATION', errors: [{ pointer: '/source', code: 'REQUIRED' }] },
      };
      expect(await render(scenario, {})).toEqual(required);
      expect(await render(scenario, 'not json')).toEqual(required);
      expect(await render(scenario, [1])).toEqual(required);
      expect(await render(scenario, { source: 5 })).toEqual({
        status: 422,
        body: { outcome: 'VALIDATION', errors: [{ pointer: '/source', code: 'TYPE' }] },
      });
      expect((await render(scenario, { source: 'a'.repeat(65_536) })).status).toBe(200);
      expect(await render(scenario, { source: 'a'.repeat(65_537) })).toEqual({
        status: 413,
        body: { outcome: 'TOO_LARGE', limit: 65_536 },
      });
    });

    it('reads the body of a Request, and answers by the state: hostile, or unavailable', async () => {
      const scenario = scenarioFetch('workshop');
      const answer = await scenario.fetch(
        new Request('http://localhost/api/v1/render/asciidoc', {
          method: 'POST',
          body: JSON.stringify({ source: 'x' }),
        }),
      );
      expect(await answer.json()).toEqual({ html: '<div><p>x</p></div>' });
      scenario.goto('preview-hostile');
      expect(
        (
          (await (await scenario.fetch('/api/v1/render/asciidoc', { method: 'POST' })).json()) as {
            html: string;
          }
        ).html,
      ).toContain('<script>');
      scenario.goto('preview-unavailable');
      const down = await scenario.fetch('/api/v1/render/asciidoc', { method: 'POST' });
      expect(down.status).toBe(503);
      expect(await down.json()).toEqual({ outcome: 'RENDER_UNAVAILABLE' });
    });
  });

  describe('the catalogue the mock serves', () => {
    it('merges the labels of the fixture categories into the catalogue, in both languages', async () => {
      const scenario = scenarioFetch('workshop');
      const english = (await (await scenario.fetch('/api/v1/messages?lang=en')).json()) as Record<
        string,
        string
      >;
      const german = (await (await scenario.fetch('/api/v1/messages?lang=de')).json()) as Record<
        string,
        string
      >;
      expect(english['category.test-note.note.field.title']).toBe('Title');
      expect(german['category.test-note.note.field.title']).toBe('Titel');
      expect(english['form.hint.no-personal-notes']).toBeTruthy();
      expect(Object.keys(german).sort()).toEqual(Object.keys(english).sort());
      expect(
        Object.keys(mockMessages('en')).filter((key) => key.startsWith('category.')).length,
      ).toBeGreaterThan(50);
    });
  });

  describe('the person list handler of the mock (directory-persons)', () => {
    const LARGE = 'workshop#large-directory';
    const persons = async (reference: string, query: string) => {
      const answer = await scenarioFetch(reference).fetch(`/api/v1/directory/persons${query}`);
      expect(answer.status).toBe(200);
      return (await answer.json()) as { persons: { name: string }[]; truncated: boolean };
    };
    const names = async (query: string) =>
      (await persons(LARGE, query)).persons.map((person) => person.name);

    it('keeps the persons whose name contains q, in any case and regardless of diacritics', async () => {
      expect(await names('?q=haas')).toEqual(['Mira Haas']);
      expect(await names('?q=HAAS')).toEqual(['Mira Haas']);
      expect(await names('?q=%20haas%20')).toEqual(['Mira Haas']);
      expect(await names('?q=muller')).toEqual(['Zoë Müller']);
      expect(await names(`?q=${encodeURIComponent('ZOË')}`)).toEqual(['Zoë Müller']);
      expect(await names('?q=alvarez')).toEqual(['José Álvarez']);
    });

    it('reads every run of blanks in q as one space, the no-break space and the em space included', async () => {
      expect(await names('?q=jordan%20%20weber')).toEqual(['Jordan Weber']);
      expect(await names('?q=jordan%C2%A0weber')).toEqual(['Jordan Weber']);
      expect(await names('?q=jordan%E2%80%83weber')).toEqual(['Jordan Weber']);
      expect(await names('?q=%C2%A0haas%C2%A0')).toEqual(['Mira Haas']);
    });

    it('keeps the persons whose initials, as their row carries them, contain q', async () => {
      expect(await names('?q=zm')).toEqual(['Zara Meyer', 'Zoë Müller']);
      expect(await names('?q=Zm')).toEqual(['Zara Meyer', 'Zoë Müller']);
      expect(await names('?q=zmr')).toEqual(['Zara Meyer']);
      expect(await names('?q=lz')).toEqual(['José Álvarez']);
    });

    it('reads a letter without a decomposition as the library does', async () => {
      const mateo = await names('?q=mateo');
      expect(mateo).toContain('Mateo Horvath');
      expect(await names(`?q=${encodeURIComponent('mateØ')}`)).toEqual(mateo);
      expect(await names(`?q=${encodeURIComponent('ıra haas')}`)).toEqual(['Mira Haas']);
    });

    it('refuses a q of more than 128 characters, the blanks at its ends not counted', async () => {
      const refused = await scenarioFetch(LARGE).fetch(
        `/api/v1/directory/persons?q=${'a'.repeat(129)}`,
      );
      expect(refused.status).toBe(422);
      expect(await refused.json()).toEqual({
        outcome: 'VALIDATION',
        errors: [{ pointer: '/q', code: 'MAX_LENGTH' }],
      });
      expect(await names(`?q=%20${'a'.repeat(128)}%20`)).toEqual([]);
    });

    it('orders the answer by the folded name', async () => {
      expect(await names('?q=jo')).toEqual([
        'Jonas Albrecht',
        'Jonas Becker',
        'Jonas Costa',
        'Jonas Dimitrov',
        'Jonas Engel',
        'Jonas Fischer',
        'Jonas García',
        'Jonas Horvath',
        'Jonas Iversen',
        'Jonas Jansen',
        'Jordan Weber',
        'José Álvarez',
      ]);
    });

    it('keeps the members of a team and of the teams below it', async () => {
      const platform = await persons(LARGE, '?team=platform');
      const members = platform.persons.map((person) => person.name);
      expect(members).toHaveLength(86);
      expect(platform.truncated).toBe(false);
      // Platform itself, Payments below it, Checkout and Billing below Payments, Identity and Accounts.
      for (const name of [
        'Felix Albrecht',
        'Alex Example',
        'Aaron Albrecht',
        'Bea Albrecht',
        'Lea Brandt',
        'José Álvarez',
      ]) {
        expect(members, name).toContain(name);
      }
      for (const name of ['Mira Haas', 'Greta Albrecht', 'Jonas Albrecht']) {
        expect(members, name).not.toContain(name);
      }
      const payments = await names('?team=payments');
      expect(payments).toHaveLength(44);
      expect(payments).not.toContain('Felix Albrecht');
      expect(await names('?team=checkout')).toHaveLength(21);
    });

    it('narrows by q and team together', async () => {
      expect(await names('?q=jansen&team=payments')).toEqual([
        'Aaron Jansen',
        'Bea Jansen',
        'Carla Jansen',
        'Kaito Jansen',
      ]);
    });

    it('answers an empty list for an unknown or a retired team', async () => {
      const empty = { persons: [], truncated: false };
      expect(await persons(LARGE, '?team=nope')).toEqual(empty);
      expect(await persons(LARGE, '?team=legacy-billing')).toEqual(empty);
      expect(await persons(LARGE, '?q=aaron&team=nope')).toEqual(empty);
    });

    it('answers at most 100 persons and says that more matched; an empty value counts as absent', async () => {
      for (const query of ['', '?q=&team=', '?q=%20']) {
        const all = await persons(LARGE, query);
        expect(all.persons, query).toHaveLength(100);
        expect(all.truncated, query).toBe(true);
        expect(all.persons[0].name, query).toBe('Aaron Albrecht');
        expect(all.persons[99].name, query).toBe('Jonas Iversen');
      }
    });

    // The tag filter over the tagged persons of the base workshop; the cases are the ones of the mock's
    // DirectoryPersonsHandlerTest, so the twin and the mock answer the same.
    const tagged = async (query: string) =>
      (await persons('workshop', query)).persons.map((person) => person.name);

    it('answers the five persons of the base workshop, each with the tags of its row', async () => {
      const all = (await persons('workshop', '')) as {
        persons: { name: string; tags?: string[] }[];
        truncated: boolean;
      };
      expect(all.truncated).toBe(false);
      expect(all.persons.map((person) => person.name)).toEqual([
        'Alex Example',
        'Jordan Weber',
        'Lea Brandt',
        'Mira Haas',
        'Sam Okafor',
      ]);
      expect(all.persons[0].tags).toEqual([
        'catalogs/company/gip',
        'catalogs/skill/threat-modelling',
      ]);
    });

    it('keeps by tagAll, tagAny and tagNone alone, each given once or repeated', async () => {
      expect(await tagged('?tagAll=catalogs%2Fcompany%2Fgip')).toEqual([
        'Alex Example',
        'Jordan Weber',
        'Lea Brandt',
      ]);
      expect(
        await tagged('?tagAll=catalogs%2Fcompany%2Fgip&tagAll=catalogs%2Fskill%2Fsecure-coding'),
      ).toEqual(['Jordan Weber']);
      expect(await tagged('?tagAny=catalogs%2Fskill%2Fthreat-modelling')).toEqual(['Alex Example']);
      expect(
        await tagged(
          '?tagAny=catalogs%2Fskill%2Fthreat-modelling&tagAny=catalogs%2Fcompany%2Fgoogle',
        ),
      ).toEqual(['Alex Example', 'Mira Haas']);
      expect(await tagged('?tagNone=catalogs%2Fcompany%2Fgip')).toEqual([
        'Mira Haas',
        'Sam Okafor',
      ]);
      expect(
        await tagged('?tagNone=catalogs%2Fcompany%2Fgip&tagNone=catalogs%2Fcompany%2Fgoogle'),
      ).toEqual(['Sam Okafor']);
    });

    it('narrows by tagAll, tagAny, tagNone, q and team together', async () => {
      expect(
        await tagged(
          '?tagAll=catalogs%2Fcompany%2Fgip&tagAny=catalogs%2Fskill%2Fthreat-modelling&tagAny=catalogs%2Fskill%2Fincident-response&tagNone=catalogs%2Fskill%2Fsecure-coding',
        ),
      ).toEqual(['Alex Example', 'Lea Brandt']);
      expect(
        await tagged(
          '?tagAll=catalogs%2Fcompany%2Fgip&team=payments&tagNone=catalogs%2Fskill%2Fsecure-coding',
        ),
      ).toEqual(['Alex Example']);
      expect(await tagged('?q=lea&tagAll=catalogs%2Fcompany%2Fgip')).toEqual(['Lea Brandt']);
    });

    it('counts an empty or blank tag value as absent, and accepts a retired tag', async () => {
      const everybody = await tagged('');
      expect(everybody).toHaveLength(5);
      expect(await tagged('?tagAll=&tagAny=&tagNone=')).toEqual(everybody);
      expect(await tagged('?tagAll=%20&tagAny')).toEqual(everybody);
      expect(await tagged('?tagAll=&tagAll=catalogs%2Fskill%2Fsecure-coding')).toEqual([
        'Jordan Weber',
      ]);
      expect(await tagged('?tagAll=catalogs%2Fskill%2Ftrainee')).toEqual(['Lea Brandt']);
    });

    it('refuses an unknown tag and a tag of a catalog that does not apply to persons with REFERENCE_NOT_FOUND at the pointer of the value', async () => {
      for (const [query, pointer] of [
        ['?tagAll=catalogs%2Fcompany%2Fnope', '/tagAll/0'],
        ['?tagAny=catalogs%2Fcompany%2Fgip&tagAny=catalogs%2Fteam%2Fpayments', '/tagAny/1'],
        ['?tagNone=&tagNone=catalogs%2Fservice%2Fpayment-api', '/tagNone/1'],
        ['?tagAll=catalogs%2Fcompany%2Fgip&tagNone=nope', '/tagNone/0'],
      ]) {
        const answer = await scenarioFetch('workshop').fetch(`/api/v1/directory/persons${query}`);
        expect(answer.status, query).toBe(422);
        const body = (await answer.json()) as Record<string, unknown>;
        expect(body, query).toEqual({
          outcome: 'VALIDATION',
          errors: [{ pointer, code: 'REFERENCE_NOT_FOUND' }],
        });
      }
    });

    it('refuses every unknown tag of the filter at its own pointer, as the document lists do', async () => {
      const answer = await scenarioFetch('workshop').fetch(
        '/api/v1/directory/persons?tagAll=catalogs%2Fcompany%2Fgip&tagAll=catalogs%2Fcompany%2Fnope&tagNone=%20&tagNone=catalogs%2Ftopic%2Fretention',
      );
      expect(answer.status).toBe(422);
      expect(await answer.json()).toEqual({
        outcome: 'VALIDATION',
        errors: [
          { pointer: '/tagAll/1', code: 'REFERENCE_NOT_FOUND' },
          { pointer: '/tagNone/1', code: 'REFERENCE_NOT_FOUND' },
        ],
      });
    });
  });
});
