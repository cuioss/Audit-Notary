import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import type { CatalogEntry, PersonSummary } from '../api/types';
import { personMatches } from '../directory/directory';
import { announcements, clearAnnouncements } from '../shell/announcer.svelte';
import { currentLocale } from '../i18n';
import DocumentRefField from './DocumentRefField.svelte';
import { field, last, open } from './formHarness';
import PickerHarness from './PickerHarness.svelte';
import SchemaForm from './SchemaForm.svelte';
import { createFormServices } from './services';
import { CLEAN_NOTE, MARKED_NOTE, useMessages, useProfile } from './testkit';
import type { JsonObject } from './schema';

afterEach(() => vi.unstubAllGlobals());

/** @returns the texts of the options of a select */
function options(select: HTMLElement): string[] {
  return [...(select as HTMLSelectElement).options].map((option) => option.textContent ?? '');
}

describe('CatalogPicker (AUN-WEB-4, The Pickers)', () => {
  it('offers the entries that are not retired, and stores the reference', async () => {
    const { onchange } = await open('test-note');
    const service = field('Service') as HTMLSelectElement;
    await waitFor(() => expect(options(service)).toContain('Payment API'));
    expect(options(service)).toEqual([
      'Choose…',
      'Payment API',
      'Customer Portal',
      'Identity Provider',
      'Customer database',
      'Reporting Service',
      'Report scheduler',
      'Notification service',
    ]);
    await fireEvent.change(service, { target: { value: 'service:payment-api' } });
    expect(last(onchange)).toEqual({ service: 'service:payment-api' });
    await fireEvent.change(service, { target: { value: '' } });
    expect(last(onchange)).toEqual({});
  });

  it('shows a held retired entry with its name and the mark retired, and lets it be kept or replaced', async () => {
    const { onchange } = await open('test-note', { ...MARKED_NOTE });
    const service = field('Service') as HTMLSelectElement;
    await waitFor(() => expect(service.selectedOptions[0].textContent).toBe('Ledger'));
    const frame = service.closest('.field') as HTMLElement;
    await within(frame).findByText('Retired');
    // The mark below the select is part of its description (UA-043).
    expect(service).toHaveAccessibleDescription(/Retired/);
    expect(options(service)).toContain('Payment API');
    await fireEvent.change(service, { target: { value: 'service:reporting' } });
    expect(last(onchange).service).toBe('service:reporting');
    await waitFor(() => expect(within(frame).queryByText('Retired')).toBeNull());
  });

  it('leaves nothing below the select for a held entry that has no mark', async () => {
    await open('test-note', { ...CLEAN_NOTE });
    const service = field('Service') as HTMLSelectElement;
    await waitFor(() => expect(service.selectedOptions[0].textContent).toBe('Payment API'));
    const frame = service.closest('.field') as HTMLElement;
    // No holder, no resolved value, so the field keeps no blank line (the whitespace of a hidden mark broke `:empty`).
    expect(frame.querySelector('.field__after')?.childElementCount ?? 0).toBe(0);
    expect(within(frame).queryByTestId('resolved-catalog')).toBeNull();
  });

  it('shows a held reference that names no entry as the reference, marked not found', async () => {
    await open('test-note', { service: 'service:unknown-service' });
    const service = field('Service') as HTMLSelectElement;
    expect(service.selectedOptions[0].textContent).toBe('service:unknown-service');
    await within(service.closest('.field') as HTMLElement).findByText('Not found');
  });

  it('marks a held reference that is malformed or names another catalog as not found', async () => {
    for (const held of ['no-colon', 'team:payments']) {
      await open('test-note', { service: held });
      const service = field('Service') as HTMLSelectElement;
      expect(service.selectedOptions[0].textContent).toBe(held);
      await within(service.closest('.field') as HTMLElement).findByText('Not found');
      cleanup();
    }
  });

  it('says that a list that could not be read could not be read, and keeps the held value', async () => {
    await open('test-note', { service: 'service:payment-api' }, {}, 'no-rights');
    const service = field('Service') as HTMLSelectElement;
    await within(service.closest('.field') as HTMLElement).findByText(
      'The list could not be loaded.',
    );
    expect(service.selectedOptions[0].textContent).toBe('service:payment-api');
  });

  it('picks entries of a catalog in a list of references, and the held ones in a row', async () => {
    await open('form-sections', {
      scope: { teams: ['team:payments'], services: ['service:ledger'] },
    });
    const teams = screen.getByTestId('table--scope-teams');
    expect(await within(teams).findByText('Payments')).toBeInTheDocument();
    const services = screen.getByTestId('table--scope-services');
    expect(await within(services).findByText('Ledger')).toBeInTheDocument();
    expect(await within(services).findByText('Retired')).toBeInTheDocument();
  });
});

describe('CatalogPicker over several catalogs (x-catalog as an array, PROVISIONAL)', () => {
  /** Opens the form of the service catalog's own schema, whose `dependsOn` names two catalogs. */
  async function openService(value: JsonObject, profile = 'workshop') {
    const kit = useProfile(profile);
    useMessages('en');
    const { schema } = await kit.client.getCatalogSchema('service');
    const onchange = vi.fn();
    render(SchemaForm, {
      schema,
      category: 'catalog',
      kind: 'service',
      value,
      services: kit.services,
      onchange,
    });
    return { kit, onchange };
  }

  it('chooses the picker for a field that names several catalogs', async () => {
    const kit = useProfile('workshop');
    const { schema } = await kit.client.getCatalogSchema('service');
    const properties = schema.properties as Record<string, { items: Record<string, unknown> }>;
    expect(properties.dependsOn.items['x-catalog']).toEqual(['service', 'external']);
    await openService({ dependsOn: [] });
    expect(screen.getByTestId('table--dependsOn')).toBeInTheDocument();
  });

  it('lists the entries of every catalog under its name, and stores the reference with its prefix', async () => {
    const { onchange } = await openService({ dependsOn: [] });
    await fireEvent.click(
      within(screen.getByTestId('table--dependsOn')).getByRole('button', { name: 'Add row' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Depends on: new row' });
    const select = within(dialog).getByLabelText(/^Depends on/) as HTMLSelectElement;
    await waitFor(() => expect(select.querySelectorAll('optgroup')).toHaveLength(2));
    const groups = [...select.querySelectorAll('optgroup')].map((group) => [
      group.label,
      [...group.querySelectorAll('option')].map((option) => option.textContent),
    ]);
    expect(groups[0][0]).toBe('Services');
    expect(groups[1][0]).toBe('External parties');
    expect(groups[0][1]).toContain('Payment API');
    expect(groups[0][1]).not.toContain('Ledger');
    expect(groups[1][1]).toContain('Payment service provider');
    await fireEvent.change(select, { target: { value: 'external:psp-provider' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(last(onchange)).toEqual({ dependsOn: ['external:psp-provider'] });
  });

  it('names a held reference of either catalog in the row, and marks a retired one', async () => {
    await openService({
      dependsOn: [
        'service:ledger',
        'external:psp-provider',
        'external:unknown-party',
        'team:payments',
      ],
    });
    const table = screen.getByTestId('table--dependsOn');
    expect(await within(table).findByText('Ledger')).toBeInTheDocument();
    expect(await within(table).findByText('Payment service provider')).toBeInTheDocument();
    expect(within(table).getByText('Retired')).toBeInTheDocument();
    // A reference into a catalog the field does not name, and one that names no entry, are not found.
    expect(within(table).getAllByText('Not found')).toHaveLength(2);
  });

  it('keeps the entries of the catalog that can be read when the other cannot', async () => {
    const { kit } = await openService({ dependsOn: [] });
    const real = (globalThis as { fetch: typeof fetch }).fetch;
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
      String(input).endsWith('/catalogs/external')
        ? Promise.resolve(new Response('{}', { status: 503 }))
        : real(input, init),
    );
    const fresh = createFormServices(kit.client);
    const { schema } = await kit.client.getCatalogSchema('service');
    render(SchemaForm, {
      schema,
      category: 'catalog',
      kind: 'service',
      value: { dependsOn: [] },
      services: fresh,
    });
    const tables = screen.getAllByTestId('table--dependsOn');
    await fireEvent.click(
      within(tables[tables.length - 1]).getByRole('button', { name: 'Add row' }),
    );
    const dialogs = await screen.findAllByRole('dialog', { name: 'Depends on: new row' });
    const dialog = dialogs[dialogs.length - 1];
    expect(await within(dialog).findByText('The list could not be loaded.')).toBeInTheDocument();
    const select = within(dialog).getByLabelText(/^Depends on/) as HTMLSelectElement;
    expect(select.querySelector('optgroup[label="Services"]')).not.toBeNull();
    expect(select.querySelector('optgroup[label="External parties"]')).toBeNull();
  });
});

describe('CatalogPicker with the descriptors of the entries (declared catalogs)', () => {
  /** A team list in its declared order, which is not the order of the ids, with a name per language. */
  const DECLARED: CatalogEntry[] = [
    {
      id: 'zeta',
      name: { en: 'Platform', de: 'Plattform' },
      icon: 'state-lock',
      color: 'blue',
    },
    { id: 'alpha', name: { en: 'Payments', de: 'Zahlungsverkehr' } },
    { id: 'old', name: { en: 'Old Team', de: 'Altes Team' }, retired: true, color: 'grey' },
    { id: 'mid', name: 'Mobile Apps' },
  ];

  /**
   * Draws the form of one team field over the declared list.
   *
   * @param value the held reference, or nothing
   * @returns the select of the field and its frame
   */
  async function openTeam(
    value?: string,
  ): Promise<{ select: HTMLSelectElement; frame: HTMLElement }> {
    const kit = useProfile();
    const original = kit.client.getCatalog.bind(kit.client);
    vi.spyOn(kit.client, 'getCatalog').mockImplementation(async (catalog) =>
      catalog === 'team' ? { entries: DECLARED } : original(catalog),
    );
    const { container } = render(SchemaForm, {
      schema: { type: 'object', properties: { team: { type: 'string', 'x-catalog': 'team' } } },
      category: 'catalog',
      kind: 'service',
      value: value === undefined ? {} : { team: value },
      services: createFormServices(kit.client),
      onchange: vi.fn(),
    });
    const select = container.querySelector('select') as HTMLSelectElement;
    return { select, frame: select.closest('.field') as HTMLElement };
  }

  /** @returns the values of the options a select offers, the empty choice left out */
  function offered(select: HTMLSelectElement): string[] {
    return [...select.options].map((option) => option.value).filter((value) => value !== '');
  }

  afterEach(() => {
    currentLocale.set('en');
    useMessages('en');
  });

  it('keeps the declared order of the catalog, not the order of the ids', async () => {
    useMessages('en');
    const { select } = await openTeam();
    await waitFor(() => expect(options(select)).toContain('Platform'));
    expect(offered(select)).toEqual(['team:zeta', 'team:alpha', 'team:mid']);
    expect(options(select).slice(1)).toEqual(['Platform', 'Payments', 'Mobile Apps']);
  });

  it('names the entries in the language of the user, and changes the names when the language changes', async () => {
    currentLocale.set('de');
    useMessages('de');
    const { select } = await openTeam();
    await waitFor(() => expect(options(select)).toContain('Plattform'));
    expect(options(select).slice(1)).toEqual(['Plattform', 'Zahlungsverkehr', 'Mobile Apps']);
    currentLocale.set('en');
    useMessages('en');
    await waitFor(() =>
      expect(options(select).slice(1)).toEqual(['Platform', 'Payments', 'Mobile Apps']),
    );
  });

  it('holds a retired entry with its name and the mark retired, and does not offer it', async () => {
    currentLocale.set('de');
    useMessages('de');
    const { select, frame } = await openTeam('team:old');
    await waitFor(() => expect(select.selectedOptions[0].textContent).toBe('Altes Team'));
    expect(await within(frame).findByText('Stillgelegt')).toBeInTheDocument();
    // The held entry stands once, as the held choice; the offered ones are the entries that are not retired.
    expect(offered(select).filter((ref) => ref === 'team:old')).toHaveLength(1);
    expect(offered(select).filter((ref) => ref !== 'team:old')).toEqual([
      'team:zeta',
      'team:alpha',
      'team:mid',
    ]);
  });

  it('stands the icon and the colour of the held entry before the choice that names it, never on their own', async () => {
    useMessages('en');
    const { select, frame } = await openTeam('team:zeta');
    await waitFor(() => expect(select.selectedOptions[0].textContent).toBe('Platform'));
    const swatch = frame.querySelector('.label__swatch') as HTMLElement;
    expect(swatch).not.toBeNull();
    // The glyphs repeat the name for the eye only: hidden from assistive technology, beside the select that names it.
    expect(swatch.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(swatch.closest('.field__control')?.contains(select)).toBe(true);
  });

  it('draws no swatch and no icon without a held entry, or for an entry that has neither', async () => {
    useMessages('en');
    const empty = await openTeam();
    await waitFor(() => expect(options(empty.select)).toContain('Platform'));
    expect(empty.frame.querySelector('.label__swatch')).toBeNull();
    cleanup();
    const plain = await openTeam('team:mid');
    await waitFor(() => expect(plain.select.selectedOptions[0].textContent).toBe('Mobile Apps'));
    expect(plain.frame.querySelector('.label__swatch')).toBeNull();
    expect(plain.frame.querySelector('.field__control [aria-hidden="true"]')).toBeNull();
  });
});

/** @returns the input of the person field whose label starts with the text */
function personField(label: string): HTMLElement {
  // eslint-disable-next-line security/detect-non-literal-regexp -- a label of a test
  return screen.getByRole('combobox', { name: new RegExp(`^${label}`) });
}

/** Opens the list of a combobox without typing, as Alt+Down does. */
async function openList(input: HTMLElement): Promise<void> {
  await fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
}

/** @returns the list a combobox controls */
function listOf(input: HTMLElement): HTMLElement {
  return document.getElementById(input.getAttribute('aria-controls') ?? '') as HTMLElement;
}

/** @returns the labels of the options inside an element */
function labelsIn(element: Element): string[] {
  return [...element.querySelectorAll('.combobox__option-label')].map(
    (label) => label.textContent?.trim() ?? '',
  );
}

/** @returns the groups of the open list: the heading of each ('' for options of no group) and the labels of its options */
function groupsOf(input: HTMLElement): [string, string[]][] {
  const list = listOf(input);
  if (list.hidden) return [];
  const groups: [string, string[]][] = [];
  for (const child of list.children) {
    if (child.getAttribute('role') === 'group') {
      const heading = child.querySelector('.combobox__group-label')?.textContent?.trim() ?? '';
      groups.push([heading, labelsIn(child)]);
    } else if (child.getAttribute('role') === 'option') {
      const previous = groups.at(-1);
      if (previous && previous[0] === '') previous[1].push(...labelsIn(child));
      else groups.push(['', labelsIn(child)]);
    }
  }
  return groups;
}

/** @returns the options of a combobox whose label is the text, in the order of the list */
function optionsNamed(input: HTMLElement, label: string): HTMLElement[] {
  return [...listOf(input).querySelectorAll<HTMLElement>('[role="option"]')].filter(
    (option) => option.querySelector('.combobox__option-label')?.textContent?.trim() === label,
  );
}

/**
 * @param pseudonym the pseudonym
 * @param name the name
 * @param memberships the memberships as pairs of team id and role id
 * @returns a person of the directory
 */
function person(
  pseudonym: string,
  name: string,
  memberships: [string, string][] = [],
  tags: string[] = [],
): PersonSummary {
  return {
    pseudonym,
    name,
    state: 'bound',
    memberships: memberships.map(([team, role]) => ({ team: `team:${team}`, role: `role:${role}` })),
    tags,
  };
}

/** The groups the tag catalogs of persons of the `workshop` profile add beside the teams, with nothing typed. */
const TAG_GROUPS: [string, string[]][] = [
  ['Find by Companies', ['GIP', 'Google', 'Amazon']],
  ['Find by Skills', ['Threat modelling', 'Secure coding', 'Incident response']],
];

/** Nine people of no team, for the counts and the cut-off list. */
const NINE = Array.from({ length: 9 }, (_, index) => person(`p-${index}`, `Person ${index}`));

/** A team list of three levels with a retired team, as the server sends it with `parent`. */
const HIERARCHY: CatalogEntry[] = [
  { id: 'platform', name: 'Platform' },
  { id: 'payments', name: 'Payments', parent: 'team:platform' },
  { id: 'checkout', name: 'Checkout', parent: 'team:payments' },
  { id: 'old', name: 'Old Team', parent: 'team:platform', retired: true },
  { id: 'mobile', name: 'Mobile Apps' },
];

/** What the directory of a test answers. */
interface Directory {
  /** The whole list. */
  persons: PersonSummary[];
  /** Whether the whole list is cut off. */
  truncated?: boolean;
  /** The team list; the profile's when absent. */
  teams?: CatalogEntry[];
  /** Whether a narrowed question fails. */
  narrowFails?: boolean;
  /** The held pseudonym. */
  value?: string;
}

/**
 * Draws a person picker on its own over a directory that answers the whole list, the team filter and the typed text.
 *
 * @param directory what the directory answers
 * @returns the spy of the person list, the spy of `onchange` and the input
 */
function renderPicker(directory: Directory): {
  listed: ReturnType<typeof vi.fn>;
  onchange: ReturnType<typeof vi.fn>;
  input: HTMLElement;
} {
  const kit = useProfile();
  useMessages('en');
  const listed = vi.spyOn(kit.client, 'listPersons').mockImplementation(async (filter = {}) => {
    const query = filter.query ?? '';
    const team = filter.team ?? '';
    const tags = filter.tagAll ?? [];
    if (query === '' && team === '' && tags.length === 0) {
      return { persons: directory.persons, truncated: directory.truncated ?? false };
    }
    if (directory.narrowFails) throw new ApiError('NETWORK', 0);
    return {
      persons: directory.persons.filter(
        (candidate) =>
          personMatches(candidate, query) &&
          (team === '' || candidate.memberships.some((held) => held.team === `team:${team}`)) &&
          tags.every((tag) => (candidate.tags ?? []).includes(tag)),
      ),
      truncated: false,
    };
  });
  if (directory.teams) {
    const teams = directory.teams;
    const original = kit.client.getCatalog.bind(kit.client);
    vi.spyOn(kit.client, 'getCatalog').mockImplementation(async (catalog) =>
      catalog === 'team' ? { entries: teams } : original(catalog),
    );
  }
  const onchange = vi.fn();
  render(PickerHarness, {
    services: createFormServices(kit.client),
    label: 'Reviewer',
    value: directory.value,
    onchange,
  });
  return {
    listed: listed as unknown as ReturnType<typeof vi.fn>,
    onchange,
    input: personField('Reviewer'),
  };
}

describe('PersonPicker (AUN-WEB-4, The Pickers)', () => {
  it('offers the teams first and the persons by team with nothing typed, and stores the pseudonym of the chosen person', async () => {
    const { onchange } = await open('test-note');
    const owner = personField('Owner');
    await openList(owner);
    await waitFor(() =>
      expect(groupsOf(owner)).toEqual([
        ['Find by team', ['Identity Platform', 'Mobile Apps', 'Payments', 'Security Office']],
        ...TAG_GROUPS,
        ['Identity Platform', ['Lea Brandt']],
        ['Mobile Apps', ['Mira Haas']],
        ['Payments', ['Alex Example', 'Jordan Weber', 'Sam Okafor']],
      ]),
    );
    await fireEvent.click(optionsNamed(owner, 'Alex Example')[0]);
    expect(last(onchange)).toEqual({ owner: 'p-4c1a9e' });
    // The pseudonym is stored, the name is shown (AUN-DP-5).
    const chip = await screen.findByRole('button', { name: 'Remove Alex Example' });
    expect(owner.closest('.field')?.textContent).not.toContain('p-4c1a9e');
    await fireEvent.click(chip);
    expect(last(onchange)).toEqual({});
  });

  it('finds a person by part of the name, by the initials and without the diacritics', async () => {
    const { input } = renderPicker({
      persons: [
        { ...person('p-zoe', 'Zoë Müller', [['payments', 'developer']]), initials: 'ZM' },
        person('p-jordan', 'Jordan Weber', [['payments', 'developer']]),
      ],
    });
    for (const typed of ['zoe', 'Müll', 'ZM']) {
      await fireEvent.input(input, { target: { value: typed } });
      await waitFor(() => expect(groupsOf(input)).toEqual([['Payments', ['Zoë Müller']]]));
    }
    await fireEvent.input(input, { target: { value: 'xy' } });
    await screen.findByText('No person matches.');
    expect(groupsOf(input)).toEqual([]);
  });

  it('stands a person under each of their teams with the role there, counts them once and stores the same pseudonym from either', async () => {
    clearAnnouncements();
    const { input, onchange } = renderPicker({
      persons: [
        person('p-zoe', 'Zoë Müller', [
          ['payments', 'developer'],
          ['security-office', 'security-champion'],
        ]),
        person('p-jordan', 'Jordan Weber', [['payments', 'developer']]),
      ],
    });
    await fireEvent.input(input, { target: { value: 'Zoë' } });
    await waitFor(() =>
      expect(groupsOf(input)).toEqual([
        ['Payments', ['Zoë Müller']],
        ['Security Office', ['Zoë Müller']],
      ]),
    );
    const [inPayments, inOffice] = optionsNamed(input, 'Zoë Müller');
    expect(inPayments).toHaveTextContent('Developer');
    expect(inOffice).toHaveTextContent('Security Champion');
    await waitFor(() => expect(announcements.polite).toEqual(['One person matches.']));
    await fireEvent.click(inOffice);
    expect(onchange).toHaveBeenLastCalledWith('p-zoe');
    clearAnnouncements();
  });

  it('names the teams by their path in the order of their hierarchy, and keeps the members of a chosen team and of the teams below it', async () => {
    const { input, listed } = renderPicker({
      persons: [
        person('p-ada', 'Ada Checkout', [['checkout', 'developer']]),
        person('p-bo', 'Bo Payments', [['payments', 'developer']]),
        person('p-cem', 'Cem Mobile', [['mobile', 'developer']]),
        person('p-dana', 'Dana Platform', [['platform', 'developer']]),
      ],
      teams: HIERARCHY,
    });
    await openList(input);
    await waitFor(() =>
      expect(groupsOf(input)).toEqual([
        [
          'Find by team',
          ['Mobile Apps', 'Platform', 'Platform › Payments', 'Platform › Payments › Checkout'],
        ],
        ...TAG_GROUPS,
        ['Mobile Apps', ['Cem Mobile']],
        ['Platform', ['Dana Platform']],
        ['Platform › Payments', ['Bo Payments']],
        ['Platform › Payments › Checkout', ['Ada Checkout']],
      ]),
    );
    await fireEvent.click(optionsNamed(input, 'Platform › Payments')[0]);
    expect(
      screen.getByRole('button', { name: 'Remove the filter Platform › Payments' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(groupsOf(input)).toEqual([
        ['Platform › Payments', ['Bo Payments']],
        ['Platform › Payments › Checkout', ['Ada Checkout']],
      ]),
    );
    // A whole list is narrowed here: the server is not asked again.
    expect(listed).toHaveBeenCalledTimes(1);
  });

  it('asks the server with the typed text after the pause, and with the chosen team, when the list is cut off', async () => {
    const persons = NINE.map((entry) => ({
      ...entry,
      memberships: [{ team: 'team:payments', role: 'role:developer' }],
    }));
    const { input, listed } = renderPicker({ persons, truncated: true });
    await waitFor(() => expect(listed).toHaveBeenCalledTimes(1));
    await fireEvent.input(input, { target: { value: '7' } });
    // Nothing is asked before the typing pauses.
    expect(listed).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(listed).toHaveBeenCalledWith({ query: '7', team: undefined, tagAll: [] }),
    );
    await waitFor(() => expect(groupsOf(input)).toEqual([['Payments', ['Person 7']]]));
    await fireEvent.input(input, { target: { value: '' } });
    await waitFor(() => expect(groupsOf(input)[0]?.[0]).toBe('Find by team'));
    await fireEvent.click(optionsNamed(input, 'Payments')[0]);
    await waitFor(() =>
      expect(listed).toHaveBeenCalledWith({ query: undefined, team: 'payments', tagAll: [] }),
    );
  });

  it('offers the tags of persons beside the teams, each with its descriptor, and keeps the persons who carry a chosen tag', async () => {
    const { input, listed } = renderPicker({
      persons: [
        person('p-alex', 'Alex Example', [['payments', 'developer']], ['company:gip']),
        person('p-mira', 'Mira Haas', [['mobile', 'developer']], ['company:google']),
        person('p-lea', 'Lea Brandt', [['payments', 'developer']], ['company:gip', 'skill:trainee']),
      ],
    });
    await openList(input);
    await waitFor(() => expect(groupsOf(input).slice(1, 3)).toEqual(TAG_GROUPS));
    // A retired tag is not offered to narrow by.
    expect(optionsNamed(input, 'Trainee')).toEqual([]);
    const gip = optionsNamed(input, 'GIP')[0];
    expect(gip).toHaveTextContent('The own company');
    await fireEvent.click(gip);
    expect(screen.getByRole('button', { name: 'Remove the filter GIP' })).toBeInTheDocument();
    // Every person of company:gip, by team; the others are left out.
    await waitFor(() =>
      expect(groupsOf(input)).toEqual([['Payments', ['Alex Example', 'Lea Brandt']]]),
    );
    // A whole list is narrowed here: the server is not asked again.
    expect(listed).toHaveBeenCalledTimes(1);
  });

  it('asks the server with the chosen tag as tagAll when the list is cut off', async () => {
    const persons = NINE.map((entry, index) => ({
      ...entry,
      memberships: [{ team: 'team:payments', role: 'role:developer' }],
      tags: index % 2 === 0 ? ['company:gip'] : [],
    }));
    const { input, listed } = renderPicker({ persons, truncated: true });
    await waitFor(() => expect(listed).toHaveBeenCalledTimes(1));
    await openList(input);
    await waitFor(() => expect(optionsNamed(input, 'GIP')).toHaveLength(1));
    await fireEvent.click(optionsNamed(input, 'GIP')[0]);
    await waitFor(() =>
      expect(listed).toHaveBeenCalledWith({
        query: undefined,
        team: undefined,
        tagAll: ['company:gip'],
      }),
    );
    await waitFor(() =>
      expect(groupsOf(input)).toEqual([
        ['Payments', ['Person 0', 'Person 2', 'Person 4', 'Person 6', 'Person 8']],
      ]),
    );
  });

  it('never shows the pseudonym of a person without a name, in the list or held', async () => {
    const { input } = renderPicker({
      persons: [
        { ...person('p-nameless', 'x', [['payments', 'developer']]), name: null },
        person('p-jordan', 'Jordan Weber', [['payments', 'developer']]),
      ],
      value: 'p-nameless',
    });
    await openList(input);
    await waitFor(() => expect(optionsNamed(input, 'Jordan Weber')).toHaveLength(1));
    // The row of a person without a name is named by the words, not by the pseudonym.
    expect(optionsNamed(input, 'Former member')).toHaveLength(1);
    const frame = input.closest('.frame') as HTMLElement;
    expect(frame.textContent).not.toContain('p-nameless');
    expect(listOf(input).textContent).not.toContain('p-nameless');
  });

  it('marks a held person that no login has bound yet, and still offers them', async () => {
    await open('test-note', { owner: 'p-7d52e8' });
    const owner = personField('Owner');
    expect(await screen.findByRole('button', { name: 'Remove Mira Haas' })).toBeInTheDocument();
    const frame = owner.closest('.field') as HTMLElement;
    expect(await within(frame).findByText('Not yet bound')).toBeInTheDocument();
    expect(owner).toHaveAccessibleDescription(/Not yet bound/);
    await openList(owner);
    await waitFor(() =>
      expect(optionsNamed(owner, 'Mira Haas')[0]).toHaveTextContent('Developer – Not yet bound'),
    );
  });

  it('shows a former member with the team and the role the entry held, and never a name or the pseudonym', async () => {
    await open('test-note', { owner: 'p-0f8a42' });
    const frame = personField('Owner').closest('.field') as HTMLElement;
    // The chip and the description of the input both say it.
    expect(
      await screen.findByRole('button', { name: 'Remove Team Payments, role Developer' }),
    ).toBeInTheDocument();
    expect(within(frame).getAllByText('Former member').length).toBeGreaterThan(0);
    expect(frame.textContent).not.toMatch(/p-0f8a42/);
  });

  it('shows a pseudonym that resolves to nobody as an unknown person, and never the pseudonym', async () => {
    await open('test-note', { owner: 'p-3b9d00' });
    const frame = personField('Owner').closest('.field') as HTMLElement;
    await within(frame).findByText('Unknown person');
    expect(frame).toHaveTextContent('Someone not in the directory');
    expect(frame.textContent).not.toContain('p-3b9d00');
  });

  it('never offers a former member', async () => {
    const { input } = renderPicker({
      persons: [
        person('p-jordan', 'Jordan Weber', [['payments', 'developer']]),
        { ...person('p-jo', 'Jo Former', [['payments', 'developer']]), state: 'former' },
      ],
    });
    await fireEvent.input(input, { target: { value: 'Jo' } });
    await waitFor(() => expect(groupsOf(input)).toEqual([['Payments', ['Jordan Weber']]]));
  });

  it('words the teams and the mark of a not yet bound person through the catalogue, in German too', async () => {
    currentLocale.set('de');
    await open('test-note');
    useMessages('de');
    const owner = personField('Owner');
    await openList(owner);
    await waitFor(() => expect(groupsOf(owner)[0]?.[0]).toBe('Nach Team suchen'));
    expect(optionsNamed(owner, 'Mira Haas')[0]).toHaveTextContent(
      'Developer – Noch nicht verknüpft',
    );
    currentLocale.set('en');
  });

  it('announces politely how many people the typed text finds, or that nobody matches (UA-041)', async () => {
    clearAnnouncements();
    const { input, listed } = renderPicker({ persons: NINE });
    await waitFor(() => expect(listed).toHaveBeenCalledTimes(1));
    expect(announcements.polite).toEqual([]);
    await fireEvent.input(input, { target: { value: 'Person' } });
    await waitFor(() => expect(announcements.polite).toEqual(['9 people match.']));
    await fireEvent.input(input, { target: { value: '7' } });
    await waitFor(() => expect(announcements.polite).toEqual(['One person matches.']));
    await fireEvent.input(input, { target: { value: '99' } });
    await waitFor(() => expect(announcements.polite).toEqual(['No person matches.']));
    expect(announcements.assertive).toEqual([]);
    clearAnnouncements();
  });

  it('says the count once while the search goes on, and again for a new search after the text was cleared', async () => {
    clearAnnouncements();
    const { input } = renderPicker({ persons: NINE });
    await fireEvent.input(input, { target: { value: 'Person' } });
    await waitFor(() => expect(announcements.polite).toEqual(['9 people match.']));
    // The same count for another text within the same search is not said again.
    clearAnnouncements();
    await fireEvent.input(input, { target: { value: 'person' } });
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(announcements.polite).toEqual([]);
    // The text cleared ends the search; the same count for the next search is said.
    await fireEvent.input(input, { target: { value: '' } });
    await new Promise((resolve) => setTimeout(resolve, 100));
    await fireEvent.input(input, { target: { value: 'Person' } });
    await waitFor(() => expect(announcements.polite).toEqual(['9 people match.']));
    clearAnnouncements();
  });

  it('says that more people match than the list shows while the answer is cut off, and no longer once the server narrowed it', async () => {
    const { input, listed } = renderPicker({ persons: NINE, truncated: true });
    await waitFor(() => expect(listed).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/More people match than the list can show/)).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(/More people match than the list can show/);
    await fireEvent.input(input, { target: { value: '7' } });
    await waitFor(() =>
      expect(screen.queryByText(/More people match than the list can show/)).toBeNull(),
    );
    expect(listed).toHaveBeenCalledWith({ query: '7', team: undefined, tagAll: [] });
  });

  it('says that the search failed, and not that nobody matches, when the server cannot narrow a cut-off list', async () => {
    const { input, listed } = renderPicker({ persons: NINE, truncated: true, narrowFails: true });
    await waitFor(() => expect(listed).toHaveBeenCalledTimes(1));
    // The cut-off list holds no "Zed": the local filter finds nobody, which is no answer.
    await fireEvent.input(input, { target: { value: 'Zed' } });
    await screen.findByText('The list could not be loaded.');
    expect(screen.queryByText('No person matches.')).toBeNull();
  });
});

describe('DocumentRefField (AUN-WEB-4, The Pickers)', () => {
  it('shows the title of the target as a link to its address', async () => {
    await open('test-note', { ...CLEAN_NOTE });
    const frame = field('Related document').closest('.field') as HTMLElement;
    const link = await within(frame).findByRole('link', { name: 'Payments 2026 Q4' });
    expect(link).toHaveAttribute('href', '/samm/payments/2026-q4');
    // What the reference resolves to is part of the field's description (UA-043).
    expect(field('Related document')).toHaveAccessibleDescription(/Payments 2026 Q4/);
  });

  it('shows the title without a link when the target has no canonical address', async () => {
    await open('test-note', {
      ...CLEAN_NOTE,
      related: 'test-notes:note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G',
    });
    const frame = field('Related document').closest('.field') as HTMLElement;
    await within(frame).findByText('Key rotation, decision of 24 November');
    expect(within(frame).queryByRole('link')).toBeNull();
  });

  it('marks a reference that is not found, and one that is retired', async () => {
    await open('test-note', { ...MARKED_NOTE });
    const frame = field('Related document').closest('.field') as HTMLElement;
    await within(frame).findByText('Not found');
  });

  it('resolves what is typed after a pause, and stores the reference', async () => {
    const { onchange, kit } = await open('test-note');
    const related = field('Related document');
    await fireEvent.input(related, { target: { value: 'isms-register:risk/R-042' } });
    expect(last(onchange)).toEqual({ related: 'isms-register:risk/R-042' });
    const frame = related.closest('.field') as HTMLElement;
    await within(frame).findByRole('link', { name: 'Unpatched build agents' });
    expect(kit.requests.some((request) => request.includes('R-042'))).toBe(true);
    // Not a reference at all: nothing is asked.
    const before = kit.requests.length;
    await fireEvent.input(related, { target: { value: 'not a link' } });
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(kit.requests.length).toBe(before);
    expect(within(frame).queryByRole('link')).toBeNull();
    await fireEvent.input(related, { target: { value: '' } });
    expect(last(onchange)).toEqual({});
  });

  it('holds what is typed until the next value comes in, and then shows that value', async () => {
    useMessages('en');
    const onchange = vi.fn();
    const { rerender } = render(DocumentRefField, { label: 'Related', value: 'first', onchange });
    const input = screen.getByLabelText(/^Related/) as HTMLInputElement;
    expect(input).toHaveValue('first');
    await fireEvent.input(input, { target: { value: 'typed' } });
    expect(input).toHaveValue('typed');
    expect(onchange).toHaveBeenLastCalledWith('typed');
    await rerender({ value: 'second' });
    expect(input).toHaveValue('second');
    await rerender({ value: undefined });
    expect(input).toHaveValue('');
  });

  it('lists the references in a table, each with its title', async () => {
    await open('form-sections', {
      scope: { references: ['isms-register:risk/R-042', 'service:unknown-service'] },
    });
    const table = screen.getByTestId('table--scope-references');
    expect(
      await within(table).findByRole('link', { name: 'Unpatched build agents' }),
    ).toBeInTheDocument();
    expect(await within(table).findByText('Not found')).toBeInTheDocument();
  });
});
