import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import { forgetDeclaredCatalogs } from '../catalogs/catalogs';
import { createFormServices, exceedsRenderLimit, personName } from './services';
import { useMessages, useProfile } from './testkit';
import { PAYMENTS, PAYMENTS_2026_Q4 } from '../test/sammIds';
import { ALEX_EXAMPLE, FORMER_PERSON, MIRA_HAAS, UNKNOWN_PERSON } from '../test/personIds';

afterEach(() => vi.unstubAllGlobals());

describe('the reading services of a form', () => {
  it('reads a catalog once and keeps the retired entries in the list', async () => {
    const kit = useProfile();
    const first = await kit.services.catalog('service');
    await kit.services.catalog('service');
    expect(kit.requests.filter((request) => request.includes('/catalogs/service'))).toHaveLength(1);
    expect(first.state).toBe('found');
    const entries = first.state === 'found' ? first.value : [];
    expect(entries.map((entry) => entry.id)).toEqual([
      'payment-api',
      'customer-portal',
      'identity-provider',
      'customer-db',
      'reporting',
      'report-scheduler',
      'ledger',
      'notification-service',
    ]);
    expect(entries.filter((entry) => entry.retired).map((entry) => entry.id)).toEqual(['ledger']);
  });

  it('keeps a name per language as the server sends it, for the field to read in the language of the user', async () => {
    const kit = useProfile();
    const read = await kit.services.catalog('team');
    const entries = read.state === 'found' ? read.value : [];
    const payments = entries.find((entry) => entry.id === 'payments');
    expect(typeof payments?.name).toBe('object');
    expect(payments?.name).toHaveProperty('en');
  });

  it('asks again after a failure and keeps no failure', async () => {
    const kit = useProfile();
    const refused = await kit.services.catalog('nope');
    expect(refused.state).toBe('failed');
    await kit.services.catalog('nope');
    expect(kit.requests.filter((request) => request.includes('/catalogs/nope'))).toHaveLength(2);
  });

  it('lists the persons once, asks the server again with q, and resolves one pseudonym', async () => {
    const kit = useProfile();
    const all = await kit.services.persons();
    await kit.services.persons();
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/directory/persons'),
    ).toHaveLength(1);
    expect(all.state === 'found' && all.value.persons.map((person) => person.state)).toEqual([
      'bound',
      'bound',
      'bound',
      'unbound',
      'bound',
    ]);
    expect(all.state === 'found' && all.value.truncated).toBe(false);
    await kit.services.persons('ha');
    await kit.services.persons('ha');
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/directory/persons?q=ha'),
    ).toHaveLength(2);
    const former = await kit.services.person(FORMER_PERSON);
    expect(former).toMatchObject({
      state: 'found',
      value: { state: 'former', name: null, erasedOn: '2026-09-30' },
    });
    expect(await kit.services.person(UNKNOWN_PERSON)).toEqual({ state: 'missing' });
    expect((await kit.services.person(MIRA_HAAS)).state).toBe('found');
  });

  it('passes the team filter on, alone and with q, without remembering it, and keeps the whole list remembered', async () => {
    const kit = useProfile();
    await kit.services.persons();
    const team = await kit.services.persons(undefined, 'payments');
    await kit.services.persons(undefined, 'payments');
    await kit.services.persons('ha', 'payments');
    await kit.services.persons('', '');
    await kit.services.persons();
    expect(team.state).toBe('found');
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/directory/persons?team=payments'),
    ).toHaveLength(2);
    expect(kit.requests).toContain('GET /api/v1/directory/persons?q=ha&team=payments');
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/directory/persons'),
    ).toHaveLength(1);
  });

  it('answers a list that cannot be read as failed, and reads it again the next time', async () => {
    const kit = useProfile('no-rights');
    expect((await kit.services.persons()).state).toBe('failed');
    expect((await kit.services.persons()).state).toBe('failed');
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/directory/persons'),
    ).toHaveLength(2);
    expect((await kit.services.person(ALEX_EXAMPLE)).state).toBe('failed');
  });

  it('resolves references in one request, found, retired, without an address, and not found', async () => {
    const kit = useProfile();
    const answers = await Promise.all(
      [
        `samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`,
        'catalogs/service/ledger',
        'test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G',
        'isms/risk/R-999',
        'catalogs/service/payment-api',
        'unlisted/thing/1',
      ].map((ref) => kit.services.reference(ref)),
    );
    expect(kit.requests.filter((request) => request.includes('/references/resolve'))).toHaveLength(
      1,
    );
    expect(kit.requests.find((request) => request.includes('/references/resolve'))).toContain(
      `ref=samm%2Fscope%2F${PAYMENTS}%2Fassessment%2F${PAYMENTS_2026_Q4}&ref=catalogs%2Fservice%2Fledger`,
    );
    expect(answers.map((answer) => answer.state)).toEqual([
      'found',
      'found',
      'found',
      'found',
      'found',
      'missing',
    ]);
    expect(answers[1]).toMatchObject({ value: { retired: true, found: true } });
    expect(answers[2]).toMatchObject({ value: { found: true, address: null } });
    expect(answers[3]).toMatchObject({ value: { found: false } });
  });

  it('asks for at most 50 references in one request', async () => {
    const kit = useProfile();
    const refs = Array.from({ length: 120 }, (_, index) => `catalogs/service/s-${index}`);
    await Promise.all(refs.map((ref) => kit.services.reference(ref)));
    expect(kit.requests.filter((request) => request.includes('/references/resolve'))).toHaveLength(
      3,
    );
  });

  it('answers a reference that cannot be resolved as failed', async () => {
    const kit = useProfile('no-rights');
    expect((await kit.services.reference('catalogs/service/ledger')).state).toBe('failed');
  });

  it('renders the preview and marks a source that is too large or a renderer that cannot run', async () => {
    const kit = useProfile();
    expect(await kit.services.render('* one\n* two')).toEqual({
      state: 'html',
      html: '<ul><li>one</li><li>two</li></ul>',
    });
    expect(await kit.services.render('é'.repeat(32_769))).toEqual({ state: 'too-large' });
    expect(await kit.services.render('é'.repeat(32_768))).toMatchObject({ state: 'html' });
    expect(exceedsRenderLimit('a'.repeat(65_536))).toBe(false);
    expect(exceedsRenderLimit('a'.repeat(65_537))).toBe(true);
    kit.scenario.goto('preview-unavailable');
    expect(await kit.services.render('x')).toEqual({ state: 'unavailable' });
  });

  it('takes the 413 of the server as too large even when the client counted less', async () => {
    const kit = useProfile();
    const client = kit.client;
    vi.spyOn(client, 'renderAsciiDoc').mockRejectedValue(new ApiError('TOO_LARGE', 413));
    expect(await createFormServices(client).render('short')).toEqual({ state: 'too-large' });
  });

  it('passes a tag on as tagAll, alone and with q and team, without remembering it', async () => {
    const kit = useProfile();
    await kit.services.persons();
    const tagged = await kit.services.persons(undefined, undefined, 'catalogs/company/gip');
    await kit.services.persons(undefined, undefined, 'catalogs/company/gip');
    await kit.services.persons('le', 'payments', 'catalogs/company/gip');
    await kit.services.persons(undefined, undefined, '');
    expect(
      kit.requests.filter(
        (request) => request === 'GET /api/v1/directory/persons?tagAll=catalogs%2Fcompany%2Fgip',
      ),
    ).toHaveLength(2);
    expect(kit.requests).toContain(
      'GET /api/v1/directory/persons?q=le&team=payments&tagAll=catalogs%2Fcompany%2Fgip',
    );
    // An empty tag is no filter: the whole list stays remembered and is not asked for again.
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/directory/persons'),
    ).toHaveLength(1);
    expect(tagged.state === 'found' && tagged.value.persons.map((person) => person.name)).toEqual([
      'Alex Example',
      'Jordan Weber',
      'Lea Brandt',
    ]);
  });

  it('reads the tag catalogs of persons once, in declared order with their entries', async () => {
    forgetDeclaredCatalogs();
    const kit = useProfile();
    const first = await kit.services.personTags();
    await kit.services.personTags();
    expect(first.state).toBe('found');
    const catalogs = first.state === 'found' ? first.value : [];
    expect(catalogs.map((tagCatalog) => tagCatalog.catalog.id)).toEqual(['company', 'skill']);
    expect(catalogs[1].entries.map((entry) => entry.id)).toEqual([
      'threat-modelling',
      'secure-coding',
      'incident-response',
      'trainee',
    ]);
    expect(kit.requests.filter((request) => request.endsWith('/catalogs/skill'))).toHaveLength(1);
  });

  it('answers tag catalogs that cannot be read as failed', async () => {
    forgetDeclaredCatalogs();
    const kit = useProfile();
    vi.spyOn(kit.client, 'getCatalog').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    expect((await kit.services.personTags()).state).toBe('failed');
    forgetDeclaredCatalogs();
  });

  it('names a person without a name a former member in the language of the user, never by the pseudonym', () => {
    useMessages('en');
    const former = personName({
      pseudonym: FORMER_PERSON,
      name: null,
      state: 'former',
      memberships: [],
    });
    expect(former).toBe('Former member');
    expect(former).not.toContain(FORMER_PERSON);
    useMessages('de');
    expect(
      personName({ pseudonym: FORMER_PERSON, name: null, state: 'former', memberships: [] }),
    ).toBe('Ehemaliges Mitglied');
    useMessages('en');
    expect(personName({ pseudonym: 'p-1', name: 'Alex', state: 'bound', memberships: [] })).toBe(
      'Alex',
    );
  });
});
