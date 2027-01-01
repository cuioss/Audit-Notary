import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetDeclaredCatalogs } from '../../catalogs/catalogs';
import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { hold, resetKit, useProfile, type Kit } from '../documents/testkit';
import PersonsView from './PersonsView.svelte';
import {
  ALEX_EXAMPLE,
  JORDAN_WEBER,
  LEA_BRANDT,
  MIRA_HAAS,
  NADIA_KOVAC,
  OMAR_HADDAD,
  SAM_OKAFOR,
} from '../../test/personIds';

/**
 * The person directory (UC-CAT-4, UC-CAT-5, `/directory/persons`) against the `catalog-admin`, `workshop`, `read-only`
 * and `empty` profiles of the scenario mock (AUN-TEST-1): the table with its search, the entry of several persons at once,
 * the erasure behind its confirmation, `MANAGED_BY_SOURCE` and the other refusals, and a user without the right.
 */
afterEach(() => {
  cleanup();
  resetKit();
  clearAnnouncements();
  // The declared catalogs are read once per session and kept: a test that answers others must not leave them behind.
  forgetDeclaredCatalogs();
});

/** Opens the page and waits for the table. */
async function open(
  profile = 'catalog-admin',
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit> {
  const kit = await useProfile(profile, lang, answers);
  render(PersonsView);
  await screen.findByTestId('persons-table');
  return kit;
}

const sentTo = (kit: Kit, request: string) =>
  kit.bodies.filter((body) => body.request === request).map((body) => body.body);

/** Fills row `index` of the entry with a name and, when given, one team and one role. */
async function fill(index: number, name: string, team?: string, role?: string, at = 0) {
  await fireEvent.input(screen.getByTestId(`person-row-${index}-name`), {
    target: { value: name },
  });
  if (team) {
    await fireEvent.change(screen.getByTestId(`person-row-${index}-membership-${at}-team`), {
      target: { value: team },
    });
  }
  if (role) {
    await fireEvent.change(screen.getByTestId(`person-row-${index}-membership-${at}-role`), {
      target: { value: role },
    });
  }
}

describe('the table', () => {
  it('lists every person with the names of team and role, and the state in words', async () => {
    const kit = await open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Persons');
    const rows = screen.getByTestId('persons-table').querySelectorAll('tbody tr');
    expect(rows).toHaveLength(8);
    const alex = screen.getByTestId(`person-${ALEX_EXAMPLE}`);
    expect(alex).toHaveTextContent('Alex Example');
    expect(alex).toHaveTextContent('Payments, Security Champion');
    expect(alex).toHaveTextContent('Bound to a login');
    const mira = screen.getByTestId(`person-${MIRA_HAAS}`);
    expect(mira).toHaveTextContent('Mira Haas');
    expect(mira).toHaveTextContent('Mobile Apps, Developer');
    expect(mira).toHaveTextContent('Not yet bound');
    // Nobody is shown by the pseudonym.
    expect(screen.getByTestId('persons-table')).not.toHaveTextContent(ALEX_EXAMPLE);
    expect(kit.requests).toContain('GET /api/v1/directory/persons');
  });

  it('narrows by the typed text at once and asks the server once the typing pauses', async () => {
    const kit = await open();
    await fireEvent.input(screen.getByLabelText('Search by name'), { target: { value: 'WEB' } });
    expect(screen.getByTestId('persons-table').querySelectorAll('tbody tr')).toHaveLength(1);
    expect(screen.getByTestId(`person-${JORDAN_WEBER}`)).toHaveTextContent('Jordan Weber');
    await waitFor(() => expect(kit.requests).toContain('GET /api/v1/directory/persons?q=WEB'));
    await fireEvent.input(screen.getByLabelText('Search by name'), { target: { value: 'zzz' } });
    expect(await screen.findByText('No person matches')).toBeInTheDocument();
    await fireEvent.input(screen.getByLabelText('Search by name'), { target: { value: '' } });
    expect(await screen.findByTestId('persons-table')).toBeInTheDocument();
  });

  it('says that more matched than are listed', async () => {
    await open('catalog-admin', 'en', {
      'GET /api/v1/directory/persons': {
        persons: [
          {
            pseudonym: 'p-1',
            name: 'Alex',
            state: 'bound',
            memberships: [{ team: 'catalogs/team/payments', role: 'catalogs/role/developer' }],
          },
        ],
        truncated: true,
      },
    });
    expect(screen.getByTestId('persons-truncated')).toHaveTextContent(
      'Only the first 1 persons are listed. Narrow the search.',
    );
  });

  it('shows a former member by the word, and offers no erasure of someone erased already', async () => {
    await open('catalog-admin', 'en', {
      'GET /api/v1/directory/persons': {
        persons: [
          {
            pseudonym: 'p-9',
            name: null,
            state: 'former',
            memberships: [{ team: 'catalogs/team/payments', role: 'catalogs/role/developer' }],
          },
        ],
        truncated: false,
      },
    });
    const row = screen.getByTestId('person-p-9');
    expect(row).toHaveTextContent('Former member');
    expect(screen.getByTestId('erase-p-9')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('This person is erased already.')).toBeInTheDocument();
  });

  it('names a team or a role the catalog does not know by its id', async () => {
    await open('catalog-admin', 'en', {
      'GET /api/v1/directory/persons': {
        persons: [
          {
            pseudonym: 'p-9',
            name: 'Kim',
            state: 'unbound',
            memberships: [{ team: 'catalogs/team/vanished', role: 'catalogs/role/developer' }],
          },
        ],
        truncated: false,
      },
    });
    expect(screen.getByTestId('person-p-9')).toHaveTextContent('vanished, Developer');
  });

  it('invites the first entries when the directory is empty, to a person who may add them', async () => {
    await useProfile('empty');
    render(PersonsView);
    expect(await screen.findByText('No persons yet')).toBeInTheDocument();
    expect(screen.getByText('Add the first persons below.')).toBeInTheDocument();
    // The lede of the entry says what prefilling means; the page does not say it twice.
    expect(screen.getAllByText(/before they sign in/)).toHaveLength(1);
    expect(screen.queryByLabelText('Search by name')).toBeNull();
    expect(screen.getByTestId('persons-add')).toBeInTheDocument();
  });

  it('says that nobody is entered yet to a person who may only read', async () => {
    await useProfile('read-only', 'en', {
      'GET /api/v1/directory/persons': { persons: [], truncated: false },
    });
    render(PersonsView);
    expect(
      await screen.findByText('Nobody has been entered in the directory yet.'),
    ).toBeInTheDocument();
  });

  it('says that the table cannot be read when the request fails', async () => {
    await useProfile('catalog-admin', 'en', {
      'GET /api/v1/directory/persons': new Response(JSON.stringify({ outcome: 'FORBIDDEN' }), {
        status: 403,
      }),
    });
    render(PersonsView);
    expect(await screen.findByText('You have no right for this action.')).toBeInTheDocument();
    expect(screen.queryByTestId('persons-table')).toBeNull();
  });
});

describe('the teams and roles', () => {
  it('keeps the notice that they cannot be read, though the table is read after it', async () => {
    await open('catalog-admin', 'en', {
      'GET /api/v1/catalogs/team': new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), {
        status: 503,
      }),
    });
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    expect(screen.getByTestId('persons-table')).toBeInTheDocument();
  });
});

describe('without the right', () => {
  it.each(['workshop', 'read-only'])('reads the table and offers no act in %s', async (profile) => {
    await open(profile);
    expect(screen.getByTestId('persons-read-only')).toHaveTextContent(
      'You can read the persons. Adding and erasing them needs the right to administer the catalogs.',
    );
    expect(screen.queryByTestId('persons-add')).toBeNull();
    expect(screen.queryByText('Erase')).toBeNull();
    // Name, team and role, tags, state: the column of the tags stands once the tag catalogs are read.
    await waitFor(() =>
      expect(screen.getByTestId('persons-table').querySelectorAll('thead th')).toHaveLength(4),
    );
    expect(screen.getByTestId(`person-${MIRA_HAAS}`)).toHaveTextContent('Mira Haas');
  });

  it('shows the notice only to a person without the right', async () => {
    await open('catalog-admin');
    expect(screen.queryByTestId('persons-read-only')).toBeNull();
    await waitFor(() =>
      expect(screen.getByTestId('persons-table').querySelectorAll('thead th')).toHaveLength(5),
    );
  });
});

describe('adding persons', () => {
  it('sends the filled rows in one request and shows the new persons in the table', async () => {
    const kit = await open();
    expect(screen.getByTestId('persons-submit')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Fill in a name, a team and a role first.')).toBeInTheDocument();
    await fill(0, ' Nadia Kovac ', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(1, 'Omar Haddad', 'catalogs/team/mobile', 'catalogs/role/developer');
    expect(screen.getByTestId('persons-submit')).toHaveTextContent('Add 2 persons');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await waitFor(() =>
      expect(sentTo(kit, 'POST /api/v1/directory/persons')).toEqual([
        {
          persons: [
            {
              name: 'Nadia Kovac',
              memberships: [{ team: 'catalogs/team/payments', role: 'catalogs/role/developer' }],
            },
            {
              name: 'Omar Haddad',
              memberships: [{ team: 'catalogs/team/mobile', role: 'catalogs/role/developer' }],
            },
          ],
        },
      ]),
    );
    // The confirmation stays visible, and the shell's announcer says it once.
    expect(await screen.findByTestId('persons-done')).toHaveTextContent('2 persons were added.');
    expect(screen.getByTestId('persons-done')).not.toHaveAttribute('role');
    await waitFor(() => expect(announcements.polite).toContain('2 persons were added.'));
    await waitFor(() =>
      expect(screen.getByTestId(`person-${NADIA_KOVAC}`)).toHaveTextContent('Nadia Kovac'),
    );
    expect(screen.getByTestId(`person-${OMAR_HADDAD}`)).toHaveTextContent('Not yet bound');
    // The entry starts again with one empty row.
    expect(screen.getByTestId('person-row-0-name')).toHaveValue('');
    expect(screen.queryByTestId('person-row-1')).toBeNull();
  });

  it('leaves rows that nothing was typed in out of the request', async () => {
    const kit = await open();
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(1, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await screen.findByTestId('persons-done');
    expect(
      (sentTo(kit, 'POST /api/v1/directory/persons')[0] as { persons: unknown[] }).persons,
    ).toHaveLength(1);
  });

  it('asks for what is missing in a filled row before it sends anything', async () => {
    const kit = await open();
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    expect(screen.getByText('Fill in this field.')).toBeInTheDocument();
    expect(sentTo(kit, 'POST /api/v1/directory/persons')).toEqual([]);
    await fill(0, '', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    expect(screen.getAllByText('Fill in this field.')).toHaveLength(1);
    expect(sentTo(kit, 'POST /api/v1/directory/persons')).toEqual([]);
  });

  it('warns about a name that is in the table already, and still allows it', async () => {
    await open();
    await fill(0, 'alex  example');
    expect(screen.getByTestId('person-row-0-same-name')).toHaveTextContent(
      'A person with this name is in the list already.',
    );
    await fill(0, 'Alex Examples');
    expect(screen.queryByTestId('person-row-0-same-name')).toBeNull();
  });

  it('shows the refusal of a team at the row and the field it belongs to', async () => {
    const kit = await open('catalog-admin#persons-invalid');
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(1, 'Omar Haddad', 'catalogs/team/mobile', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    const team = await screen.findByTestId('person-row-1-membership-0-team');
    await waitFor(() =>
      expect(
        within(screen.getByTestId('person-row-1')).getByText(/This reference leads nowhere/),
      ).toBeInTheDocument(),
    );
    expect(
      within(screen.getByTestId('person-row-0')).queryByText(/This reference leads nowhere/),
    ).toBeNull();
    expect(team).toHaveAccessibleDescription(/This reference leads nowhere/);
    expect(sentTo(kit, 'POST /api/v1/directory/persons')).toHaveLength(1);
    // What was typed stays.
    expect(screen.getByTestId('person-row-1-name')).toHaveValue('Omar Haddad');
  });

  it('puts the refusal at the row that was sent, whatever empty rows stand before it', async () => {
    await open('catalog-admin#persons-invalid');
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(1, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fill(2, 'Omar Haddad', 'catalogs/team/mobile', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await waitFor(() =>
      expect(
        within(screen.getByTestId('person-row-2')).getByText(/This reference leads nowhere/),
      ).toBeInTheDocument(),
    );
    expect(
      within(screen.getByTestId('person-row-1')).queryByText(/This reference leads nowhere/),
    ).toBeNull();
  });

  it('keeps the refusal at the person it was said of when a row before it is removed', async () => {
    await open('catalog-admin#persons-invalid');
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(1, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fill(2, 'Omar Haddad', 'catalogs/team/mobile', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await within(screen.getByTestId('person-row-2')).findByText(/This reference leads nowhere/);
    await fireEvent.click(screen.getByTestId('person-row-1-remove'));
    // Omar Haddad is the second row now, and the refusal went with him.
    expect(screen.getByTestId('person-row-1-name')).toHaveValue('Omar Haddad');
    expect(
      within(screen.getByTestId('person-row-1')).getByText(/This reference leads nowhere/),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('person-row-0')).queryByText(/This reference leads nowhere/),
    ).toBeNull();
  });

  it('keeps a person typed while the request waits, and clears only what was sent', async () => {
    await open();
    const release = hold('POST', '/api/v1/directory/persons');
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(1, 'Omar Haddad');
    release();
    await screen.findByTestId('persons-done');
    expect(screen.getByTestId('person-row-0-name')).toHaveValue('Omar Haddad');
    expect(screen.queryByTestId('person-row-1')).toBeNull();
  });

  it('says that the persons are kept elsewhere, and that nothing was changed', async () => {
    await open('catalog-admin#erase-managed-by-source');
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    const notice = await screen.findByTestId('managed-notice');
    expect(notice).toHaveTextContent("Persons are kept in your organisation's own source");
    expect(notice).toHaveTextContent('Nothing was changed here.');
    expect(screen.getByTestId('person-row-0-name')).toHaveValue('Nadia Kovac');
  });

  it('says that the Git server cannot be reached, and keeps what was typed', async () => {
    await open('catalog-admin#git-unavailable');
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    expect(screen.getByTestId('person-row-0-name')).toHaveValue('Nadia Kovac');
  });

  it('removes a row, and empties the only one once something is typed in it', async () => {
    await open();
    // The only row with nothing in it has nothing to remove: the act is not offered.
    expect(screen.queryByTestId('person-row-0-remove')).toBeNull();
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(0, 'One');
    await fill(1, 'Two');
    await fireEvent.click(screen.getByTestId('person-row-0-remove'));
    expect(screen.queryByTestId('person-row-1')).toBeNull();
    expect(screen.getByTestId('person-row-0-name')).toHaveValue('Two');
    await fireEvent.click(screen.getByTestId('person-row-0-remove'));
    expect(screen.getByTestId('person-row-0-name')).toHaveValue('');
    expect(screen.queryByTestId('person-row-0-remove')).toBeNull();
  });

  it('takes at most 100 persons at once, and says so at the act that would add more', async () => {
    // What a row offers is most of what it draws, and nothing here reads it: without a tag catalog no row has a tag
    // field, and without teams and roles no row is updated when they arrive.
    await open('catalog-admin', 'en', {
      'GET /api/v1/catalogs': { catalogs: [] },
      'GET /api/v1/catalogs/team': { entries: [] },
      'GET /api/v1/catalogs/role': { entries: [] },
    });
    expect(screen.queryByTestId('person-row-0-tags')).toBeNull();
    const addRow = screen.getByTestId('persons-add-row');
    for (let n = 1; n < 99; n += 1) addRow.click();
    await tick();
    const rows = screen.getByTestId('persons-add').getElementsByClassName('person');
    expect(rows).toHaveLength(99);
    expect(addRow).not.toHaveAttribute('aria-disabled');
    await fireEvent.click(addRow);
    expect(rows).toHaveLength(100);
    expect(addRow).toHaveAttribute('aria-disabled', 'true');
    expect(addRow).toHaveAccessibleDescription('At most 100 persons can be added at once.');
    await fireEvent.click(addRow);
    expect(rows).toHaveLength(100);
  });

  it('gives the focus to the row before a removed one, and to the act of adding when none is before it (UA-010)', async () => {
    await open();
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(0, 'One');
    await fill(1, 'Two');
    await fill(2, 'Three');
    const second = screen.getByTestId('person-row-1-remove');
    second.focus();
    await fireEvent.click(second);
    await waitFor(() => expect(screen.getByTestId('person-row-0-remove')).toHaveFocus());
    const first = screen.getByTestId('person-row-0-remove');
    await fireEvent.click(first);
    expect(screen.getByTestId('person-row-0-name')).toHaveValue('Three');
    await waitFor(() => expect(screen.getByTestId('persons-add-row')).toHaveFocus());
  });
});

describe('the teams and roles of a person', () => {
  it('offers the active entries only, and keeps at most five', async () => {
    await open();
    const team = screen.getByTestId('person-row-0-membership-0-team') as HTMLSelectElement;
    const names = [...team.options].map((option) => option.textContent);
    expect(names).toContain('Payments');
    expect(names).not.toContain('Legacy Billing');
    const role = screen.getByTestId('person-row-0-membership-0-role') as HTMLSelectElement;
    expect([...role.options].map((option) => option.textContent)).not.toContain('Release Manager');
    // One team and role cannot be removed: the act is not offered.
    expect(screen.queryByTestId('person-row-0-membership-0-remove')).toBeNull();
    for (let n = 1; n < 5; n += 1) {
      await fireEvent.click(screen.getByTestId('person-row-0-membership-add'));
    }
    expect(screen.getByTestId('person-row-0-membership-add')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByText('A person can have at most 5 teams and roles.')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('person-row-0-membership-4-remove'));
    expect(screen.queryByTestId('person-row-0-membership-4')).toBeNull();
  });

  it('keeps the fields of a team and role that stays when one before it is removed (UA-014)', async () => {
    await open();
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('person-row-0-membership-add'));
    await fill(0, 'Nadia Kovac', 'catalogs/team/mobile', 'catalogs/role/product-owner', 1);
    const stays = screen.getByTestId('person-row-0-membership-1-team');
    stays.focus();
    await fireEvent.click(screen.getByTestId('person-row-0-membership-0-remove'));
    // The row that stays is the same element, moved up: its field and the focus in it are not swapped for another.
    expect(screen.getByTestId('person-row-0-membership-0-team')).toBe(stays);
    expect(stays).toHaveValue('catalogs/team/mobile');
    expect(screen.queryByTestId('person-row-0-membership-1')).toBeNull();
  });

  it('sends a second membership with the first', async () => {
    const kit = await open();
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('person-row-0-membership-add'));
    await fill(0, 'Nadia Kovac', 'catalogs/team/mobile', 'catalogs/role/product-owner', 1);
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await screen.findByTestId('persons-done');
    expect(sentTo(kit, 'POST /api/v1/directory/persons')[0]).toEqual({
      persons: [
        {
          name: 'Nadia Kovac',
          memberships: [
            { team: 'catalogs/team/payments', role: 'catalogs/role/developer' },
            { team: 'catalogs/team/mobile', role: 'catalogs/role/product-owner' },
          ],
        },
      ],
    });
  });
});

describe('the tags of a prefilled person', () => {
  const field = (index: number, catalog: string) =>
    screen.getByTestId(`person-row-${index}-tags-${catalog}`);
  /** Types into the tag field of a row and chooses the option of that name. */
  async function choose(index: number, catalog: string, typed: string, option: RegExp) {
    await fireEvent.input(field(index, catalog), { target: { value: typed } });
    await fireEvent.click(await screen.findByRole('option', { name: option }));
  }

  it('offers one field per tag catalog of persons in each row', async () => {
    await open();
    expect(await screen.findByTestId('person-row-0-tags-company')).toHaveAccessibleName(
      'Companies',
    );
    expect(field(0, 'skill')).toHaveAccessibleName('Skills');
    expect(screen.queryByTestId('person-row-0-tags-data-class')).toBeNull();
  });

  it('an administrator tags a prefilled person, and a person without tags sends none', async () => {
    const kit = await open();
    await screen.findByTestId('person-row-0-tags-company');
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await choose(0, 'company', 'gip', /GIP/);
    await choose(0, 'skill', 'secure', /Secure coding/);
    await choose(0, 'skill', 'threat', /Threat modelling/);
    await fireEvent.click(screen.getByTestId('persons-add-row'));
    await fill(1, 'Omar Haddad', 'catalogs/team/mobile', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await waitFor(() =>
      expect(sentTo(kit, 'POST /api/v1/directory/persons')).toEqual([
        {
          persons: [
            {
              name: 'Nadia Kovac',
              memberships: [{ team: 'catalogs/team/payments', role: 'catalogs/role/developer' }],
              tags: [
                'catalogs/company/gip',
                'catalogs/skill/secure-coding',
                'catalogs/skill/threat-modelling',
              ],
            },
            {
              name: 'Omar Haddad',
              memberships: [{ team: 'catalogs/team/mobile', role: 'catalogs/role/developer' }],
            },
          ],
        },
      ]),
    );
    expect(await screen.findByTestId('persons-done')).toHaveTextContent('2 persons were added.');
  });

  it('drops a created row whose tags were taken out and chosen again in another order while the request waited', async () => {
    const kit = await open();
    await screen.findByTestId('person-row-0-tags-company');
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await choose(0, 'company', 'gip', /GIP/);
    await choose(0, 'skill', 'secure', /Secure coding/);
    await choose(0, 'skill', 'threat', /Threat modelling/);
    const release = hold('POST', '/api/v1/directory/persons');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    // The same tags, now in another order: a person's tags are a set, so the row is as it was sent.
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Secure coding' }));
    await choose(0, 'skill', 'secure', /Secure coding/);
    release();
    await screen.findByTestId('persons-done');
    await waitFor(() => expect(screen.getByTestId('person-row-0-name')).toHaveValue(''));
    expect(screen.queryByTestId('person-row-1')).toBeNull();
    // Nothing is left to add: a second submit creates nobody again.
    await fireEvent.click(screen.getByTestId('persons-submit'));
    expect(sentTo(kit, 'POST /api/v1/directory/persons')).toHaveLength(1);
  });

  it('counts a row in which only a tag was chosen as filled, and asks for the rest', async () => {
    const kit = await open();
    await screen.findByTestId('person-row-0-tags-company');
    await choose(0, 'company', 'gip', /GIP/);
    expect(screen.getByTestId('persons-submit')).toHaveTextContent('Add one person');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    expect(screen.getAllByText('Fill in this field.').length).toBeGreaterThan(0);
    expect(sentTo(kit, 'POST /api/v1/directory/persons')).toEqual([]);
  });

  it('shows the refusal at /persons/0/tags/0 at the field of its catalog in its row', async () => {
    await open('catalog-admin#persons-tags-invalid');
    await screen.findByTestId('person-row-0-tags-company');
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await choose(0, 'skill', 'secure', /Secure coding/);
    await choose(0, 'company', 'gip', /GIP/);
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await waitFor(() =>
      expect(field(0, 'skill')).toHaveAccessibleDescription(/This reference leads nowhere/),
    );
    expect(field(0, 'skill')).toHaveAttribute('aria-invalid', 'true');
    expect(field(0, 'company')).not.toHaveAttribute('aria-invalid');
    // What was chosen stays.
    expect(screen.getByRole('button', { name: 'Remove Secure coding' })).toBeInTheDocument();
  });

  it('says that the tags cannot be offered, and adds the persons without them', async () => {
    const kit = await open('catalog-admin', 'en', {
      'GET /api/v1/catalogs/skill': new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), {
        status: 503,
      }),
    });
    const failed = await screen.findByTestId('persons-tags-failed');
    expect(failed).toHaveTextContent('The tags cannot be offered now');
    expect(screen.queryByTestId('person-row-0-tags')).toBeNull();
    await fill(0, 'Nadia Kovac', 'catalogs/team/payments', 'catalogs/role/developer');
    await fireEvent.click(screen.getByTestId('persons-submit'));
    await waitFor(() =>
      expect(sentTo(kit, 'POST /api/v1/directory/persons')).toEqual([
        {
          persons: [
            {
              name: 'Nadia Kovac',
              memberships: [{ team: 'catalogs/team/payments', role: 'catalogs/role/developer' }],
            },
          ],
        },
      ]),
    );
  });

  it('says to a person who may only read that the tags cannot be shown, and still lists the persons', async () => {
    await open('workshop', 'en', {
      'GET /api/v1/catalogs/skill': new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), {
        status: 503,
      }),
    });
    const failed = await screen.findByTestId('persons-tags-failed');
    expect(failed).toHaveTextContent('The tags cannot be shown now');
    expect(failed).not.toHaveTextContent('offered');
    // Without the tag catalogs there is neither a column of tags nor a filter by them.
    expect(screen.queryByTestId('persons-filter')).toBeNull();
    expect(screen.queryByTestId(`person-${ALEX_EXAMPLE}-tags`)).toBeNull();
    expect(screen.getByTestId(`person-${ALEX_EXAMPLE}`)).toHaveTextContent('Alex Example');
  });
});

describe('the tags of the persons in the table', () => {
  /** @returns the names of the labels in the tag cell of a person, in the order they stand */
  const chips = (pseudonym: string): string[] =>
    [...screen.getByTestId(`person-${pseudonym}-tags`).querySelectorAll('li')].map(
      (item) => item.querySelector('.label__text')?.textContent?.trim() ?? '',
    );

  it('shows the tags of each person as labels with their description, in the order of the catalogs', async () => {
    await open();
    await screen.findByTestId(`person-${ALEX_EXAMPLE}-tags`);
    expect(screen.getByRole('columnheader', { name: 'Tags' })).toBeInTheDocument();
    expect(chips(ALEX_EXAMPLE)).toEqual(['GIP', 'Threat modelling']);
    expect(chips(LEA_BRANDT)).toEqual(['GIP', 'Incident response', 'Trainee']);
    // The description explains the label.
    expect(
      screen.getByTestId(`person-${ALEX_EXAMPLE}-tag-catalogs/company/gip-about`),
    ).toHaveTextContent('The own company');
    // A retired tag keeps its name and says so.
    expect(screen.getByTestId(`person-${LEA_BRANDT}-tag-catalogs/skill/trainee`)).toHaveTextContent(
      'Retired',
    );
    // A person without tags says so in words.
    expect(screen.getByTestId(`person-${SAM_OKAFOR}-tags`)).toHaveTextContent('None');
    expect(screen.getByTestId(`person-${SAM_OKAFOR}-tags`).querySelectorAll('li')).toHaveLength(0);
  });

  it('orders the labels by the declared catalogs and their entries, whatever order the server sent, and names an unknown tag by its id', async () => {
    await open('catalog-admin', 'en', {
      'GET /api/v1/directory/persons': {
        persons: [
          {
            pseudonym: 'p-9',
            name: 'Kim',
            state: 'bound',
            memberships: [{ team: 'catalogs/team/payments', role: 'catalogs/role/developer' }],
            tags: [
              'catalogs/skill/secure-coding',
              'catalogs/company/vanished',
              'catalogs/company/gip',
              'catalogs/skill/threat-modelling',
            ],
          },
        ],
        truncated: false,
      },
    });
    await screen.findByTestId('person-p-9-tags');
    expect(chips('p-9')).toEqual(['GIP', 'Threat modelling', 'Secure coding', 'vanished']);
  });
});

describe('the tag filter', () => {
  /** Types into a field of the filter and chooses the tag of that name. */
  async function choose(field: 'all' | 'any' | 'none', typed: string, option: RegExp) {
    await fireEvent.input(await screen.findByTestId(`persons-filter-${field}`), {
      target: { value: typed },
    });
    await fireEvent.click(await screen.findByRole('option', { name: option }));
  }
  /** @returns the pseudonyms of the rows of the table */
  const listed = () =>
    [...screen.getByTestId('persons-table').querySelectorAll('tbody tr')].map((row) =>
      (row.getAttribute('data-testid') ?? '').replace(/^person-/, ''),
    );

  it('offers three fields, all of, any of and none of, with the tags of every catalog of persons', async () => {
    await open('workshop');
    const filter = await screen.findByTestId('persons-filter');
    expect(screen.getByRole('group', { name: 'Filter by tags' })).toBe(filter);
    expect(screen.getByTestId('persons-filter-all')).toHaveAccessibleName('Tagged with all of');
    expect(screen.getByTestId('persons-filter-any')).toHaveAccessibleName('Tagged with any of');
    expect(screen.getByTestId('persons-filter-none')).toHaveAccessibleName('Tagged with none of');
    await fireEvent.input(screen.getByTestId('persons-filter-all'), { target: { value: 'r' } });
    // A retired tag is offered as well, since a filter accepts it.
    expect(await screen.findByRole('option', { name: /Trainee/ })).toHaveTextContent('Retired');
  });

  it('lists every person of catalogs/company/gip with all of, and asks the server with tagAll', async () => {
    const kit = await open('workshop');
    await choose('all', 'gip', /GIP/);
    await waitFor(() => expect(listed()).toEqual([ALEX_EXAMPLE, JORDAN_WEBER, LEA_BRANDT]));
    await waitFor(() =>
      expect(kit.requests).toContain(
        'GET /api/v1/directory/persons?tagAll=catalogs%2Fcompany%2Fgip',
      ),
    );
    // The outcome is announced once the server answered.
    await waitFor(() => expect(announcements.polite).toContain('3 people match.'));
  });

  it('lists the persons with at least one tag of any of', async () => {
    const kit = await open('workshop');
    await choose('any', 'secure', /Secure coding/);
    await choose('any', 'incident', /Incident response/);
    await waitFor(() => expect(listed()).toEqual([JORDAN_WEBER, LEA_BRANDT]));
    await waitFor(() =>
      expect(kit.requests).toContain(
        'GET /api/v1/directory/persons?tagAny=catalogs%2Fskill%2Fsecure-coding&tagAny=catalogs%2Fskill%2Fincident-response',
      ),
    );
  });

  it('leaves out the persons with a tag of none of', async () => {
    const kit = await open('workshop');
    await choose('none', 'gip', /GIP/);
    await waitFor(() => expect(listed()).toEqual([MIRA_HAAS, SAM_OKAFOR]));
    await waitFor(() =>
      expect(kit.requests).toContain(
        'GET /api/v1/directory/persons?tagNone=catalogs%2Fcompany%2Fgip',
      ),
    );
    await waitFor(() => expect(announcements.polite).toContain('2 people match.'));
  });

  it('says that nobody matches the filter, and how to see more, and lists everyone again once it is removed', async () => {
    await open('workshop');
    await choose('all', 'gip', /GIP/);
    await choose('none', 'gip', /GIP/);
    expect(await screen.findByText('No person matches')).toBeInTheDocument();
    expect(screen.getByText('Change the search or the filter to see more.')).toBeInTheDocument();
    await waitFor(() => expect(announcements.polite).toContain('No person matches.'));
    for (const chip of screen.getAllByRole('button', { name: 'Remove GIP' })) {
      await fireEvent.click(chip);
    }
    await waitFor(() => expect(listed()).toHaveLength(5));
  });

  it('shows a refusal of the filter at its field and in a notice, never as an empty table', async () => {
    await open('workshop');
    const inner = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes('tagAll=')) {
        return new Response(
          JSON.stringify({
            outcome: 'VALIDATION',
            errors: [{ pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' }],
          }),
          { status: 422 },
        );
      }
      return inner(input, init);
    });
    await choose('all', 'gip', /GIP/);
    expect(await screen.findByTestId('persons-filter-refused')).toHaveTextContent(
      'The filter names a tag that this list cannot be filtered by. Remove it from the filter.',
    );
    const field = screen.getByTestId('persons-filter-all');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/This reference leads nowhere/);
    expect(screen.getByTestId('persons-filter-any')).not.toHaveAttribute('aria-invalid');
    // Neither the table of the earlier filter nor "nobody matches" stands under the refusal.
    expect(screen.queryByTestId('persons-table')).toBeNull();
    expect(screen.queryByText('No person matches')).toBeNull();
    // Removing the refused tag reads the table again.
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    expect(await screen.findByTestId('persons-table')).toBeInTheDocument();
    expect(screen.queryByTestId('persons-filter-refused')).toBeNull();
    expect(screen.getByTestId('persons-filter-all')).not.toHaveAttribute('aria-invalid');
  });

  it('shows the read failure and the table again when the read after a refusal fails without an answer', async () => {
    await open('workshop');
    const inner = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes('tagAll=')) {
        return new Response(
          JSON.stringify({
            outcome: 'VALIDATION',
            errors: [{ pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' }],
          }),
          { status: 422 },
        );
      }
      return inner(input, init);
    });
    await choose('all', 'gip', /GIP/);
    await screen.findByTestId('persons-filter-refused');
    expect(screen.queryByTestId('persons-table')).toBeNull();
    // The person removes the refused tag, and the next request fails with no answer at all.
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('offline');
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    expect(await screen.findByText(/No connection to Audit Notary/)).toBeInTheDocument();
    // The refusal is not asked for again, and the table is not hidden for it.
    expect(screen.queryByTestId('persons-filter-refused')).toBeNull();
    expect(screen.getByTestId('persons-filter-all')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByTestId('persons-table')).toBeInTheDocument();
  });
});

describe('erasing a person', () => {
  /** Opens the confirmation for Jordan Weber. */
  async function ask() {
    await fireEvent.click(screen.getByTestId(`erase-${JORDAN_WEBER}`));
    return screen.findByRole('dialog');
  }

  it('asks first, says that it cannot be undone, and names the person by the name the table shows', async () => {
    const kit = await open();
    expect(screen.getByTestId(`erase-${JORDAN_WEBER}`)).toHaveAccessibleName('Erase Jordan Weber');
    const dialog = await ask();
    expect(dialog).toHaveAccessibleName('Erase Jordan Weber?');
    expect(dialog).toHaveTextContent('cannot be brought back');
    expect(dialog).not.toHaveTextContent(JORDAN_WEBER);
    expect(sentTo(kit, 'POST /api/v1/directory/erasures')).toEqual([]);
  });

  it('erases nothing when the person cancels', async () => {
    const kit = await open();
    await ask();
    await fireEvent.click(screen.getByTestId('erase-cancel'));
    expect(sentTo(kit, 'POST /api/v1/directory/erasures')).toEqual([]);
    expect(screen.getByTestId(`person-${JORDAN_WEBER}`)).toBeInTheDocument();
  });

  it('erases at once, without a step-up, and the table no longer lists the person', async () => {
    const kit = await open();
    await ask();
    await fireEvent.click(screen.getByTestId('erase-confirm'));
    expect(await screen.findByTestId('persons-done')).toHaveTextContent('Jordan Weber is erased.');
    await waitFor(() => expect(announcements.polite).toContain('Jordan Weber is erased.'));
    // The confirmation stays as plain text: the page keeps no live region of its own (UA-040). A dialog draws regions
    // of its own for the time it is open; they are not the page's.
    expect(screen.queryByRole('status')).toBeNull();
    expect(
      Array.from(document.querySelectorAll('[aria-live]')).filter(
        (region) => !region.closest('dialog'),
      ),
    ).toEqual([]);
    expect(sentTo(kit, 'POST /api/v1/directory/erasures')).toEqual([{ pseudonym: JORDAN_WEBER }]);
    await waitFor(() => expect(screen.queryByTestId(`person-${JORDAN_WEBER}`)).toBeNull());
    expect(kit.scenario.state()).toBe('person-erased');
    expect(kit.requests.filter((request) => request.includes('stepup'))).toEqual([]);
  });

  it('says that the person is erased in the organisation’s own source, and changes nothing here', async () => {
    await open('catalog-admin#erase-managed-by-source');
    await ask();
    await fireEvent.click(screen.getByTestId('erase-confirm'));
    const notice = await screen.findByTestId('managed-notice');
    expect(notice).toHaveTextContent('Add and erase persons there. Nothing was changed here.');
    expect(screen.getByTestId(`person-${JORDAN_WEBER}`)).toBeInTheDocument();
    expect(screen.queryByText('Jordan Weber is erased.')).toBeNull();
  });

  it('says that the Git server cannot be reached', async () => {
    await open('catalog-admin#git-unavailable', 'en', {
      'POST /api/v1/directory/erasures': new Response(
        JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }),
        { status: 503 },
      ),
    });
    await ask();
    await fireEvent.click(screen.getByTestId('erase-confirm'));
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    expect(screen.getByTestId(`person-${JORDAN_WEBER}`)).toBeInTheDocument();
  });

  it('reads the table again when the person was erased by someone else meanwhile', async () => {
    const kit = await open('catalog-admin', 'en', {
      'POST /api/v1/directory/erasures': new Response(JSON.stringify({ outcome: 'NOT_FOUND' }), {
        status: 404,
      }),
    });
    await ask();
    const reads = () =>
      kit.requests.filter((request) => request === 'GET /api/v1/directory/persons').length;
    const before = reads();
    await fireEvent.click(screen.getByTestId('erase-confirm'));
    expect(
      await screen.findByText('This entry is gone already. The list is up to date.'),
    ).toBeInTheDocument();
    expect(reads()).toBe(before + 1);
    // The read that follows does not wipe the notice: give it time to finish.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(
      screen.getByText('This entry is gone already. The list is up to date.'),
    ).toBeInTheDocument();
  });

  it('gives the focus to the erasure of the row that took the place of the erased one (UA-008)', async () => {
    await open();
    const acts = within(screen.getByTestId('persons-table'))
      .getAllByTestId(/^erase-p-/)
      .map((act) => act.dataset.testid!);
    const position = acts.indexOf(`erase-${JORDAN_WEBER}`);
    const next = acts[position + 1] ?? acts[position - 1];
    await ask();
    await fireEvent.click(screen.getByTestId('erase-confirm'));
    await screen.findByText('Jordan Weber is erased.');
    await waitFor(() => expect(screen.queryByTestId(`person-${JORDAN_WEBER}`)).toBeNull());
    await waitFor(() => expect(screen.getByTestId(next)).toHaveFocus());
  });

  it('gives the focus to the heading of the table when the last person was erased, with no row and no search left', async () => {
    await useProfile('catalog-admin');
    const real = (globalThis as { fetch: typeof fetch }).fetch;
    let erased = false;
    const jordan = {
      pseudonym: JORDAN_WEBER,
      name: 'Jordan Weber',
      state: 'bound',
      memberships: [{ team: 'catalogs/team/payments', role: 'catalogs/role/developer' }],
    };
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const address = String(input);
      if (init?.method === 'POST' && address.endsWith('/directory/erasures')) {
        erased = true;
        return real(input, init);
      }
      if ((init?.method ?? 'GET') === 'GET' && address.endsWith('/directory/persons')) {
        return new Response(JSON.stringify({ persons: erased ? [] : [jordan], truncated: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return real(input, init);
    });
    try {
      render(PersonsView);
      await screen.findByTestId('persons-table');
      const act = screen.getByTestId(`erase-${JORDAN_WEBER}`);
      act.focus();
      await ask();
      await fireEvent.click(screen.getByTestId('erase-confirm'));
      await screen.findByText('Jordan Weber is erased.');
      expect(await screen.findByText('No persons yet')).toBeInTheDocument();
      expect(screen.queryByTestId('persons-search')).toBeNull();
      await waitFor(() => expect(screen.getByTestId('persons-table-title')).toHaveFocus());
    } finally {
      vi.unstubAllGlobals();
    }
  });

  /**
   * Lets the read of the table that follows the erasure fail, so the old list with the erased person stays.
   *
   * @param erasure the answer to the erasure; the scenario's own when absent
   */
  function failTheReadAfter(erasure?: () => Response) {
    const real = (globalThis as { fetch: typeof fetch }).fetch;
    let erased = false;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const address = String(input);
      if (init?.method === 'POST' && address.endsWith('/directory/erasures')) {
        erased = true;
        return erasure ? erasure() : real(input, init);
      }
      if (erased && (init?.method ?? 'GET') === 'GET' && address.endsWith('/directory/persons')) {
        return new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), { status: 503 });
      }
      return real(input, init);
    });
  }

  it('gives the focus to the search, not to the stale row, when the table cannot be read after the erasure', async () => {
    await useProfile('catalog-admin');
    failTheReadAfter();
    try {
      render(PersonsView);
      await screen.findByTestId('persons-table');
      await ask();
      await fireEvent.click(screen.getByTestId('erase-confirm'));
      expect(await screen.findByTestId('persons-done')).toHaveTextContent(
        'Jordan Weber is erased.',
      );
      expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
      // The old list stays: the erased person's row still stands, but it is no place for the focus.
      expect(screen.getByTestId(`erase-${JORDAN_WEBER}`)).toBeInTheDocument();
      await waitFor(() => expect(screen.getByTestId('persons-search')).toHaveFocus());
      expect(screen.getByTestId(`erase-${JORDAN_WEBER}`)).not.toHaveFocus();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('gives the focus to the search, not to the stale row, when the person was gone already and the table cannot be read', async () => {
    await useProfile('catalog-admin');
    failTheReadAfter(() => new Response(JSON.stringify({ outcome: 'NOT_FOUND' }), { status: 404 }));
    try {
      render(PersonsView);
      await screen.findByTestId('persons-table');
      await ask();
      await fireEvent.click(screen.getByTestId('erase-confirm'));
      expect(
        await screen.findByText('This entry is gone already. The list is up to date.'),
      ).toBeInTheDocument();
      expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
      expect(screen.getByTestId(`erase-${JORDAN_WEBER}`)).toBeInTheDocument();
      await waitFor(() => expect(screen.getByTestId('persons-search')).toHaveFocus());
      expect(screen.getByTestId(`erase-${JORDAN_WEBER}`)).not.toHaveFocus();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('in German', () => {
  it('speaks German in the table, the entry and the confirmation', async () => {
    await open('catalog-admin', 'de');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Personen');
    expect(screen.getByTestId(`person-${MIRA_HAAS}`)).toHaveTextContent('Noch nicht verknüpft');
    expect(screen.getByTestId(`person-${ALEX_EXAMPLE}`)).toHaveTextContent(
      'Mit einer Anmeldung verknüpft',
    );
    expect(screen.getByTestId('persons-submit')).toHaveTextContent('Personen anlegen');
    await fireEvent.click(screen.getByTestId(`erase-${JORDAN_WEBER}`));
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Jordan Weber löschen?');
  });
});
