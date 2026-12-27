import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigation = vi.hoisted(() => ({
  callback: null as null | ((navigation: unknown) => void),
  goto: vi.fn(),
}));

vi.mock('$app/navigation', () => ({
  beforeNavigate: (callback: (navigation: unknown) => void) => {
    navigation.callback = callback;
  },
  afterNavigate: () => {},
  goto: navigation.goto,
}));

import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { session } from '../../stores/app';
import { breadcrumb } from '../../stores/breadcrumb';
import { bodyOf, loadScenario, mockMessages } from '../../test/scenarioFetch';
import { hold, resetKit, useProfile, type Kit } from '../documents/testkit';
import ProfileView from './ProfileView.svelte';

/**
 * The own directory entry (UC-ACC-5, `/settings/profile`) against the `workshop`, `read-only`, `first-login`, `local` and
 * `no-rights` profiles of the scenario mock (AUN-TEST-1): reading and changing the entry, "Is this still right?" once the
 * confirmation is due, a saved change as a confirmation, the refusals, a read that fails and is tried again, and the page
 * left with unsaved changes.
 */
beforeEach(() => {
  navigation.callback = null;
  navigation.goto.mockClear();
});
afterEach(() => {
  cleanup();
  resetKit();
  clearAnnouncements();
});

/** Opens the page and waits for the form. */
async function open(
  profile = 'workshop',
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit> {
  const kit = await useProfile(profile, lang, answers);
  render(ProfileView);
  await screen.findByTestId('profile-name');
  // The entry does not wait for the tag catalogs: wait until their read has settled, whatever its outcome.
  await waitFor(() => expect(screen.queryByTestId('profile-tags-loading')).toBeNull());
  return kit;
}

const sentTo = (kit: Kit, request: string) =>
  kit.bodies.filter((body) => body.request === request).map((body) => body.body);
const save = () => screen.getByTestId('profile-save');
const team = () => screen.getByTestId('profile-membership-0-team') as HTMLSelectElement;
const role = () => screen.getByTestId('profile-membership-0-role') as HTMLSelectElement;

describe('the entry', () => {
  it('shows the name and the memberships as they are, and says when they were confirmed', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your entry');
    expect(screen.getByTestId('profile-name')).toHaveValue('Alex Example');
    expect(team()).toHaveValue('catalogs/team/payments');
    expect(role()).toHaveValue('catalogs/role/security-champion');
    expect(screen.getByTestId('profile-information')).toHaveTextContent('Art. 13 GDPR');
    expect(screen.getByTestId('profile-last-confirmed')).toHaveTextContent(
      /Last confirmed on .*2026/,
    );
    expect(screen.queryByTestId('profile-confirm')).toBeNull();
    expect(save()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Nothing changed since the last save.')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([{ label: 'Your entry', href: '/settings/profile' }]);
  });

  it('saves a changed name and a changed membership, and counts the save as the confirmation', async () => {
    const kit = await open('workshop#confirmation-due');
    expect(get(session)?.directoryConfirmationDue).toBe(true);
    await fireEvent.input(screen.getByTestId('profile-name'), {
      target: { value: 'Alex Q. Example' },
    });
    await fireEvent.change(team(), { target: { value: 'catalogs/team/identity' } });
    await fireEvent.change(role(), { target: { value: 'catalogs/role/developer' } });
    await fireEvent.click(save());
    await waitFor(() =>
      expect(sentTo(kit, 'PUT /api/v1/directory/me')).toEqual([
        {
          name: 'Alex Q. Example',
          memberships: [{ team: 'catalogs/team/identity', role: 'catalogs/role/developer' }],
          // The tags are sent as they stand whenever their fields stand: here unchanged.
          tags: ['catalogs/company/gip', 'catalogs/skill/threat-modelling'],
        },
      ]),
    );
    await waitFor(() =>
      expect(screen.getByTestId('profile-done')).toHaveTextContent(
        /Saved\. Your entry counts as confirmed as of .*2026/,
      ),
    );
    // The page asks no more, and the shell's notice goes: the session was read again.
    expect(screen.queryByTestId('profile-confirm')).toBeNull();
    await waitFor(() => expect(get(session)?.directoryConfirmationDue).toBe(false));
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/session').length,
    ).toBeGreaterThan(1);
    expect(save()).toHaveAttribute('aria-disabled', 'true');
    expect(kit.requests.filter((request) => request.includes('stepup'))).toEqual([]);
  });

  it('keeps a name typed while the save waits as an unsaved change', async () => {
    await open();
    const release = hold('PUT', '/api/v1/directory/me');
    await fireEvent.input(screen.getByTestId('profile-name'), {
      target: { value: 'Alex Q. Example' },
    });
    await fireEvent.click(save());
    await fireEvent.input(screen.getByTestId('profile-name'), {
      target: { value: 'Alex Z. Later' },
    });
    release();
    await screen.findByTestId('profile-done');
    // The save ends after the session is read again: give it time to finish.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByTestId('profile-name')).toHaveValue('Alex Z. Later');
    expect(save()).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText('Nothing changed since the last save.')).toBeNull();
  });

  it('saves a second membership with the first', async () => {
    const kit = await open();
    await fireEvent.click(screen.getByTestId('profile-membership-add'));
    await fireEvent.change(screen.getByTestId('profile-membership-1-team'), {
      target: { value: 'catalogs/team/mobile' },
    });
    await fireEvent.change(screen.getByTestId('profile-membership-1-role'), {
      target: { value: 'catalogs/role/developer' },
    });
    await fireEvent.click(save());
    await waitFor(() => expect(sentTo(kit, 'PUT /api/v1/directory/me')).toHaveLength(1));
    expect(
      (sentTo(kit, 'PUT /api/v1/directory/me')[0] as { memberships: unknown[] }).memberships,
    ).toEqual([
      { team: 'catalogs/team/payments', role: 'catalogs/role/security-champion' },
      { team: 'catalogs/team/mobile', role: 'catalogs/role/developer' },
    ]);
  });

  it('asks for a name and for both of a membership before it sends anything', async () => {
    const kit = await open();
    await fireEvent.input(screen.getByTestId('profile-name'), { target: { value: '  ' } });
    await fireEvent.click(save());
    expect(screen.getAllByText('Fill in this field.')).toHaveLength(1);
    await fireEvent.input(screen.getByTestId('profile-name'), { target: { value: 'Alex' } });
    await fireEvent.change(role(), { target: { value: '' } });
    await fireEvent.click(save());
    expect(role()).toHaveAccessibleDescription('Fill in this field.');
    expect(sentTo(kit, 'PUT /api/v1/directory/me')).toEqual([]);
  });

  it('shows the refusal of a team at its field and keeps what was typed', async () => {
    await open('workshop#entry-invalid');
    await fireEvent.change(team(), { target: { value: 'catalogs/team/mobile' } });
    await fireEvent.click(save());
    await waitFor(() => expect(team()).toHaveAccessibleDescription(/This reference leads nowhere/));
    expect(
      screen.getByText('Some entries are not valid. Correct the marked fields.'),
    ).toBeInTheDocument();
    expect(team()).toHaveValue('catalogs/team/mobile');
  });

  it('says that the Git server cannot be reached, for a save and for a confirmation', async () => {
    await open('workshop#confirmation-due');
    await fireEvent.input(screen.getByTestId('profile-name'), { target: { value: 'Alex Q.' } });
    await useProfile('workshop', 'en', {
      'PUT /api/v1/directory/me': new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), {
        status: 503,
      }),
    });
    await fireEvent.click(save());
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    expect(save()).not.toHaveAttribute('aria-disabled');
  });

  it('is refused for a user who may not write, and says so', async () => {
    await open('read-only');
    await fireEvent.input(screen.getByTestId('profile-name'), { target: { value: 'Kim L.' } });
    await fireEvent.click(save());
    expect(await screen.findByText('You have no right for this action.')).toBeInTheDocument();
  });

  it('invites the first login when the user has no entry', async () => {
    await useProfile('first-login');
    render(ProfileView);
    expect(await screen.findByText('You have no entry yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create my entry' })).toHaveAttribute(
      'href',
      '/welcome',
    );
  });

  it('says that the first login offers an entry an administrator prepared, to take over', async () => {
    await useProfile('first-login');
    render(ProfileView);
    await screen.findByText('You have no entry yet');
    expect(
      screen.getByText(
        /If an administrator has prepared an entry for you, the first login offers it to you to take over\./,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('profile-tags')).toBeNull();
  });

  it('says that the entry cannot be read when the request fails', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/directory/me': new Response(JSON.stringify({ outcome: 'FORBIDDEN' }), {
        status: 403,
      }),
    });
    render(ProfileView);
    expect(await screen.findByText('You have no right for this action.')).toBeInTheDocument();
    expect(screen.queryByText('You have no entry yet')).toBeNull();
  });
});

describe('the tags', () => {
  const field = (catalog: string) => screen.getByTestId(`profile-tags-${catalog}`);
  /** Types into the field of a catalog and chooses the option of that name. */
  async function choose(catalog: string, typed: string, option: RegExp) {
    await fireEvent.input(field(catalog), { target: { value: typed } });
    await fireEvent.click(await screen.findByRole('option', { name: option }));
  }
  const unavailable = () =>
    new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), { status: 503 });

  it('shows one field per tag catalog of persons, with the tags held as chips', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 2, name: 'Tags' })).toBeInTheDocument();
    expect(field('company')).toHaveAccessibleName('Companies');
    expect(field('skill')).toHaveAccessibleName('Skills');
    expect(screen.getByRole('button', { name: 'Remove GIP' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Threat modelling' })).toBeInTheDocument();
    // A catalog that tags documents only has no field here.
    expect(screen.queryByTestId('profile-tags-data-class')).toBeNull();
  });

  it('sets and removes own tags, and saves the whole list', async () => {
    const kit = await open();
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Threat modelling' }));
    expect(save()).not.toHaveAttribute('aria-disabled', 'true');
    await choose('skill', 'secure', /Secure coding/);
    await choose('skill', 'incident', /Incident response/);
    expect(screen.getByRole('button', { name: 'Remove Secure coding' })).toBeInTheDocument();
    await fireEvent.click(save());
    await waitFor(() =>
      expect(sentTo(kit, 'PUT /api/v1/directory/me')).toEqual([
        {
          name: 'Alex Example',
          memberships: [
            { team: 'catalogs/team/payments', role: 'catalogs/role/security-champion' },
          ],
          tags: [
            'catalogs/company/gip',
            'catalogs/skill/secure-coding',
            'catalogs/skill/incident-response',
          ],
        },
      ]),
    );
    await screen.findByTestId('profile-done');
    // The saved tags are the new baseline: nothing is left to save.
    await waitFor(() => expect(save()).toHaveAttribute('aria-disabled', 'true'));
  });

  it('offers the entries of a catalog with their description, and no retired entry', async () => {
    await open();
    await fireEvent.input(field('skill'), { target: { value: '' } });
    await fireEvent.keyDown(field('skill'), { key: 'ArrowDown', altKey: true });
    const list = await screen.findByRole('listbox', { name: 'Skills' });
    const options = within(list).getAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      expect.stringContaining('Threat modelling'),
      expect.stringContaining('Secure coding'),
      expect.stringContaining('Incident response'),
    ]);
    expect(screen.getByRole('option', { name: /Secure coding/ })).toHaveTextContent(
      'Reviews code for security defects',
    );
    expect(screen.queryByRole('option', { name: /Trainee/ })).toBeNull();
  });

  it('holds one tag in a catalog of one: a second choice replaces the first', async () => {
    const kit = await open();
    await choose('company', 'ama', /Amazon/);
    expect(screen.getByRole('button', { name: 'Remove Amazon' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove GIP' })).toBeNull();
    await fireEvent.click(save());
    await waitFor(() => expect(sentTo(kit, 'PUT /api/v1/directory/me')).toHaveLength(1));
    expect((sentTo(kit, 'PUT /api/v1/directory/me')[0] as { tags: string[] }).tags).toEqual([
      'catalogs/skill/threat-modelling',
      'catalogs/company/amazon',
    ]);
  });

  it('counts the same tags in another order as no change', async () => {
    await open();
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    expect(save()).not.toHaveAttribute('aria-disabled', 'true');
    await choose('company', 'gip', /GIP/);
    // Held again, though after the skill now: a person's tags are a set.
    expect(save()).toHaveAttribute('aria-disabled', 'true');
  });

  it('asks before the page is left with a tag change that is not saved', async () => {
    await open();
    const leaving = {
      cancel: vi.fn(),
      willUnload: false,
      to: { url: new URL('http://localhost/settings') },
      type: 'link',
    };
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Threat modelling' }));
    navigation.callback!(leaving);
    expect(leaving.cancel).toHaveBeenCalled();
    expect(await screen.findByTestId('leave-confirm')).toBeInTheDocument();
  });

  it.each([
    ['REFERENCE_NOT_FOUND', /This reference leads nowhere/],
    ['TAG_NOT_APPLICABLE', /The tags of this catalog cannot be set here\. Remove this tag\./],
    ['MAX_ITEMS', /This catalog takes fewer tags here\. Remove one\./],
    ['TAG_RETIRED', /This tag is retired and cannot be newly set\. Remove it\./],
  ])('shows the refusal %s at the field of the catalog of the tag', async (code, text) => {
    await open('workshop', 'en', {
      'PUT /api/v1/directory/me': new Response(
        JSON.stringify({ outcome: 'VALIDATION', errors: [{ pointer: '/tags/1', code }] }),
        { status: 422 },
      ),
    });
    // Sent as [catalogs/company/gip, catalogs/skill/secure-coding]: the pointer /tags/1 names the skill.
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Threat modelling' }));
    await choose('skill', 'secure', /Secure coding/);
    await fireEvent.click(save());
    await waitFor(() => expect(field('skill')).toHaveAccessibleDescription(text));
    expect(field('skill')).toHaveAttribute('aria-invalid', 'true');
    expect(field('company')).not.toHaveAttribute('aria-invalid');
    // What was chosen stays, so that the person can remove it.
    expect(screen.getByRole('button', { name: 'Remove Secure coding' })).toBeInTheDocument();
  });

  it('places every refusal of the scenario at the field of its catalog', async () => {
    await open('workshop#entry-tags-invalid');
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Threat modelling' }));
    await fireEvent.click(save());
    // Sent as [catalogs/company/gip]: only /tags/0 names a tag that was sent, the others name none.
    await waitFor(() =>
      expect(field('company')).toHaveAccessibleDescription(/This reference leads nowhere/),
    );
    expect(field('skill')).not.toHaveAttribute('aria-invalid');
  });

  it('says where the tags would stand that they cannot be read, and keeps the rest of the entry usable', async () => {
    const kit = await open('workshop', 'en', { 'GET /api/v1/catalogs/skill': unavailable() });
    const failed = screen.getByTestId('profile-tags-failed');
    expect(failed).toHaveTextContent('Your tags cannot be read now');
    expect(failed).toHaveTextContent(/The Git server cannot be reached/);
    expect(screen.queryByTestId('profile-tags')).toBeNull();
    await fireEvent.input(screen.getByTestId('profile-name'), { target: { value: 'Alex Q.' } });
    await fireEvent.click(save());
    // The tags are left out of the save: the server keeps them as they are.
    await waitFor(() =>
      expect(sentTo(kit, 'PUT /api/v1/directory/me')).toEqual([
        {
          name: 'Alex Q.',
          memberships: [
            { team: 'catalogs/team/payments', role: 'catalogs/role/security-champion' },
          ],
        },
      ]),
    );
  });

  it('reads the tags again, and gives the focus to the first tag field', async () => {
    await open('workshop', 'en', { 'GET /api/v1/catalogs/skill': unavailable() });
    await useProfile('workshop');
    await fireEvent.click(screen.getByTestId('profile-tags-retry'));
    await waitFor(() => expect(field('company')).toHaveFocus());
    expect(screen.queryByTestId('profile-tags-failed')).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Threat modelling' })).toBeInTheDocument();
  });

  it('keeps the focus on the act when the tags cannot be read again', async () => {
    await open('workshop', 'en', { 'GET /api/v1/catalogs/skill': unavailable() });
    await fireEvent.click(screen.getByTestId('profile-tags-retry'));
    await waitFor(() => expect(screen.getByTestId('profile-tags-retry')).toHaveFocus());
    expect(screen.getByTestId('profile-tags-failed')).toBeInTheDocument();
  });

  it('does not hold the entry back for a tag catalog that is slow, and says that the tags are loading', async () => {
    const kit = await useProfile('workshop');
    const release = hold('GET', '/api/v1/catalogs/skill');
    render(ProfileView);
    // The name and the memberships are there while the catalog request is still pending.
    const name = await screen.findByTestId('profile-name');
    expect(screen.getByTestId('profile-tags-loading')).toHaveTextContent('Loading…');
    expect(screen.queryByTestId('profile-tags')).toBeNull();
    await fireEvent.input(name, { target: { value: 'Alex Q.' } });
    expect(save()).not.toHaveAttribute('aria-disabled', 'true');
    // A save before the catalogs are read leaves the tags out: the server keeps them as they are.
    await fireEvent.click(save());
    await waitFor(() =>
      expect(sentTo(kit, 'PUT /api/v1/directory/me')).toEqual([
        {
          name: 'Alex Q.',
          memberships: [
            { team: 'catalogs/team/payments', role: 'catalogs/role/security-champion' },
          ],
        },
      ]),
    );
    release();
    await waitFor(() => expect(field('skill')).toBeInTheDocument());
    expect(screen.queryByTestId('profile-tags-loading')).toBeNull();
    expect(screen.queryByTestId('profile-tags-failed')).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Threat modelling' })).toBeInTheDocument();
  });

  it('says a retry of the tag read that fails with the same message once more, out loud', async () => {
    await open('workshop', 'en', { 'GET /api/v1/catalogs/skill': unavailable() });
    const said = () =>
      announcements.assertive.some((text) => /The Git server cannot be reached/.test(text));
    // The notice says its text as it appears; a text that stays the same is not said again by the notice.
    await waitFor(() => expect(said()).toBe(true));
    clearAnnouncements();
    await fireEvent.click(screen.getByTestId('profile-tags-retry'));
    await waitFor(() => expect(said()).toBe(true));
    expect(screen.getByTestId('profile-tags-failed')).toHaveTextContent(
      /The Git server cannot be reached/,
    );
  });

  it('does not let an older read of the tags that ends last overwrite the outcome of a newer one', async () => {
    const forbidden = new Response(JSON.stringify({ outcome: 'FORBIDDEN' }), { status: 403 });
    await useProfile('workshop', 'en', { 'GET /api/v1/directory/me': forbidden });
    // The first read of the tags stalls on the skill catalog and fails once it is released.
    const inner = globalThis.fetch;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let stalled = false;
    vi.stubGlobal('fetch', (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input), 'http://localhost');
      if (!stalled && url.pathname === '/api/v1/catalogs/skill') {
        stalled = true;
        await gate;
        return unavailable();
      }
      return inner(input, init);
    }) as typeof fetch);
    render(ProfileView);
    await screen.findByTestId('profile-read-failed');
    // The person reads again, against a server that answers: the newer read of the tags succeeds first.
    await useProfile('workshop');
    await fireEvent.click(screen.getByTestId('profile-retry'));
    await waitFor(() => expect(field('skill')).toBeInTheDocument());
    release();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByTestId('profile-tags-failed')).toBeNull();
    expect(field('skill')).toBeInTheDocument();
    expect(screen.queryByTestId('profile-tags-loading')).toBeNull();
  });

  it('names the fields and the tags in German', async () => {
    await open('workshop', 'de');
    expect(screen.getByRole('heading', { level: 2, name: 'Tags' })).toBeInTheDocument();
    expect(field('skill')).toHaveAccessibleName('Fähigkeiten');
    expect(screen.getByRole('button', { name: /Bedrohungsmodellierung/ })).toBeInTheDocument();
  });
});

describe('the one name of the page', () => {
  it.each([
    ['en', 'Your entry', /Your profile/],
    ['de', 'Ihr Eintrag', /Ihr Profil/],
  ] as const)('calls the page by one name in %s', async (lang, name, old) => {
    await open('workshop#confirmation-due', lang);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(name);
    expect(get(breadcrumb)).toEqual([{ label: name, href: '/settings/profile' }]);
    expect(document.body).not.toHaveTextContent(old);
  });

  it('calls the missing entry by the same name', async () => {
    await useProfile('first-login');
    render(ProfileView);
    expect(await screen.findByText('You have no entry yet')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/profile/i);
  });
});

describe('every kind of user', () => {
  const reads = (kit: Kit) =>
    kit.requests.filter((request) => request === 'GET /api/v1/directory/me').length;
  const unexpected = mockMessages('en')['error.unexpected'];
  /**
   * The answers of `workshop` for the reads of the page, which the profiles `local` and `no-rights` do not hold: every
   * GET route of the scenario that has a body of its own (the routes answered by a handler of the mock compute their
   * answer from the request and have none). Derived from the scenario, so that it follows what the page reads. The
   * session is not a route of the scenario: the session of the profile stays.
   */
  const workshopReads = () =>
    Object.fromEntries(
      Object.entries(loadScenario('workshop').routes)
        .filter(([key, route]) => key.startsWith('GET ') && route.handler === undefined)
        .map(([key, route]) => [key, bodyOf(route)]),
    );
  const forbidden = () => new Response(JSON.stringify({ outcome: 'FORBIDDEN' }), { status: 403 });
  /**
   * A read of the own entry that fails with no word the page knows: every scenario with a signed-in user answers the
   * own entry, so the failure is stubbed, as the neighbouring "says that the entry cannot be read" test does.
   */
  const failedRead = () => ({
    'GET /api/v1/directory/me': new Response(JSON.stringify({ outcome: 'MOCK_NO_ROUTE' }), {
      status: 404,
    }),
  });

  it('a local user whose entry cannot be read is told so and can read it again', async () => {
    const kit = await useProfile('local', 'en', failedRead());
    render(ProfileView);
    const failed = await screen.findByTestId('profile-read-failed');
    expect(failed).toHaveTextContent(unexpected);
    expect(screen.queryByText('You have no entry yet')).toBeNull();
    expect(screen.queryByTestId('profile-name')).toBeNull();
    const retry = screen.getByRole('button', { name: 'Try again' });
    expect(reads(kit)).toBe(1);
    await fireEvent.click(retry);
    await waitFor(() => expect(reads(kit)).toBe(2));
    // The read fails again: the notice and its act stay, and the focus stays on the act.
    await waitFor(() => expect(screen.getByTestId('profile-retry')).toHaveFocus());
    expect(screen.getByTestId('profile-read-failed')).toHaveTextContent(unexpected);
  });

  it('says a read asked again that fails with the same message once more, out loud', async () => {
    await useProfile('local', 'en', failedRead());
    render(ProfileView);
    await screen.findByTestId('profile-read-failed');
    // The notice says its text as it appears; a text that stays the same is not said again by the notice.
    await waitFor(() => expect(announcements.assertive).toContain(unexpected));
    clearAnnouncements();
    await fireEvent.click(screen.getByTestId('profile-retry'));
    await waitFor(() => expect(announcements.assertive).toContain(unexpected));
    expect(screen.getByTestId('profile-read-failed')).toHaveTextContent(unexpected);
  });

  it('a user without rights reaches the page, and once the entry is read sees it', async () => {
    const kit = await useProfile('no-rights', 'en', failedRead());
    expect(get(session)?.rights).toEqual([]);
    render(ProfileView);
    const failed = await screen.findByTestId('profile-read-failed');
    // The read is the shell's own request: a failed read says so, and nothing says it is refused for want of a right.
    expect(failed).toHaveTextContent(unexpected);
    expect(screen.queryByText('You have no right for this action.')).toBeNull();
    expect(kit.requests).toContain('GET /api/v1/directory/me');
    await useProfile('no-rights', 'en', workshopReads());
    await fireEvent.click(screen.getByTestId('profile-retry'));
    await waitFor(() => expect(screen.getByTestId('profile-name')).toHaveFocus());
    expect(screen.getByTestId('profile-name')).toHaveValue('Alex Example');
    expect(screen.queryByTestId('profile-read-failed')).toBeNull();
  });

  it('puts the focus on the act of the invitation when the read again finds no entry', async () => {
    await useProfile('first-login', 'en', { 'GET /api/v1/directory/me': forbidden() });
    render(ProfileView);
    await screen.findByTestId('profile-read-failed');
    // The retry is the one act that stands: after it the invitation stands where it was, and the focus goes there.
    await useProfile('first-login');
    await fireEvent.click(screen.getByTestId('profile-retry'));
    await waitFor(() => expect(screen.getByTestId('profile-missing-act')).toHaveFocus());
    expect(screen.queryByTestId('profile-read-failed')).toBeNull();
    expect(screen.getByTestId('profile-missing-act')).toHaveAttribute('href', '/welcome');
  });

  it('moves no focus for a read again that ends after the page was left and opened again', async () => {
    await useProfile('no-rights', 'en', failedRead());
    render(ProfileView);
    await screen.findByTestId('profile-read-failed');
    await useProfile('no-rights', 'en', workshopReads());
    const release = hold('GET', '/api/v1/directory/me');
    await fireEvent.click(screen.getByTestId('profile-retry'));
    await waitFor(() => expect(screen.getByTestId('profile-retry')).toHaveAttribute('data-busy'));
    // The person leaves the page while the read waits, and opens it again: the new page reads at once.
    cleanup();
    await useProfile('no-rights', 'en', workshopReads());
    render(ProfileView);
    const name = await screen.findByTestId('profile-name');
    release();
    // The old read ends now, with the entry: it must not take the focus to the field of the page that stands now.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(name).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });
});

describe('Is this still right?', () => {
  it('asks once the confirmation is due, with the confirmation as the one act', async () => {
    await open('workshop#confirmation-due');
    const block = screen.getByTestId('profile-confirm');
    expect(block).toHaveTextContent('Is this still right?');
    expect(block).toHaveTextContent(/You last confirmed your name, team and role on .*2025/);
    expect(screen.queryByTestId('profile-last-confirmed')).toBeNull();
    const act = screen.getByTestId('profile-confirm-act');
    expect(act).toHaveTextContent('Yes, this is right');
    expect(act).toHaveClass('btn--primary');
    expect(save()).toHaveClass('btn--secondary');
  });

  it('confirms the entry as it is, without a step-up, and the notice of the shell goes', async () => {
    const kit = await open('workshop#confirmation-due');
    await fireEvent.click(screen.getByTestId('profile-confirm-act'));
    await waitFor(() =>
      expect(screen.getByTestId('profile-done')).toHaveTextContent(
        /Thank you\. Your entry is confirmed as of .*2026/,
      ),
    );
    expect(kit.requests).toContain('POST /api/v1/directory/me/confirmation');
    expect(kit.requests.filter((request) => request.includes('stepup'))).toEqual([]);
    expect(screen.queryByTestId('profile-confirm')).toBeNull();
    await waitFor(() => expect(get(session)?.directoryConfirmationDue).toBe(false));
    expect(kit.scenario.state()).toBe('confirmation-done');
    expect(sentTo(kit, 'PUT /api/v1/directory/me')).toEqual([]);
  });

  it('keeps the confirmation visible and has the announcer say it once (UA-040)', async () => {
    await open('workshop#confirmation-due');
    // The line stands in the page before anything was done: it must not be a live region of its own.
    expect(screen.getByTestId('profile-done')).not.toHaveAttribute('role');
    expect(screen.getByTestId('profile-done')).not.toHaveAttribute('aria-live');
    await fireEvent.click(screen.getByTestId('profile-confirm-act'));
    await waitFor(() =>
      expect(announcements.polite).toContainEqual(
        expect.stringMatching(/^Thank you\. Your entry is confirmed as of .*2026/),
      ),
    );
    expect(screen.getByTestId('profile-done')).toHaveTextContent(
      /Thank you\. Your entry is confirmed as of .*2026/,
    );
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('does not confirm over changes only the person has: saving them confirms', async () => {
    await open('workshop#confirmation-due');
    await fireEvent.input(screen.getByTestId('profile-name'), { target: { value: 'Alex Q.' } });
    const act = screen.getByTestId('profile-confirm-act');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Save your changes first.')).toBeInTheDocument();
    // The notice says once that a saved change confirms; the reason of the disabled act does not say it again.
    expect(screen.getAllByText(/confirms the entry as well/)).toHaveLength(1);
    expect(act).not.toHaveClass('btn--primary');
    expect(save()).toHaveClass('btn--primary');
    await fireEvent.click(act);
    expect(screen.queryByTestId('profile-done')?.textContent ?? '').toBe('');
  });

  it('says that the Git server cannot be reached when it confirms', async () => {
    await open('workshop#confirmation-due', 'en', {
      'POST /api/v1/directory/me/confirmation': new Response(
        JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }),
        { status: 503 },
      ),
    });
    await fireEvent.click(screen.getByTestId('profile-confirm-act'));
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    expect(screen.getByTestId('profile-confirm')).toBeInTheDocument();
  });
});

describe('leaving the page', () => {
  it('asks before the page is left with changes that are not saved', async () => {
    await open();
    const leaving = {
      cancel: vi.fn(),
      willUnload: false,
      to: { url: new URL('http://localhost/settings') },
      type: 'link',
    };
    navigation.callback!(leaving);
    expect(leaving.cancel).not.toHaveBeenCalled();
    await fireEvent.input(screen.getByTestId('profile-name'), { target: { value: 'Alex Q.' } });
    navigation.callback!(leaving);
    expect(leaving.cancel).toHaveBeenCalled();
    await fireEvent.click(await screen.findByTestId('leave-confirm'));
    expect(navigation.goto).toHaveBeenCalledWith('/settings');
  });
});

describe('in German', () => {
  it('asks the question and answers in German', async () => {
    await open('workshop#confirmation-due', 'de');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ihr Eintrag');
    expect(screen.getByTestId('profile-confirm')).toHaveTextContent('Stimmt das noch?');
    expect(screen.getByTestId('profile-confirm-act')).toHaveTextContent('Ja, das stimmt');
    await fireEvent.click(screen.getByTestId('profile-confirm-act'));
    await waitFor(() =>
      expect(screen.getByTestId('profile-done')).toHaveTextContent(
        /Danke\. Ihr Eintrag gilt seit .* als bestätigt\./,
      ),
    );
  });
});
