import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { DocumentRead } from '../../api/types';
import { unseenElement } from '../../shell/place';
import { status } from '../../stores/app';
import { findAlert, findStatusNotice, getAlert } from '../../test/notices';
import { scenarioFetch } from '../../test/scenarioFetch';
import { breadcrumb } from '../../stores/breadcrumb';
import DocumentReleaseView from './DocumentReleaseView.svelte';
import { N1, N2, N4, N5, REPOSITORY, resetKit, useProfile, type Kit } from './testkit';
import { JORDAN_WEBER } from '../../test/personIds';

/**
 * The release of a document of the generic lens (UC-DOC-7, UC-DOC-8; AUN-WEB-6) against the `note-release-*` states of
 * the `workshop` profile (AUN-TEST-1): the review with its diff, the release by every way of confirming, every refusal
 * with its text, the seal, and the addresses that are no release.
 */
afterEach(() => {
  resetKit();
});

/**
 * Opens the release of a note.
 *
 * @param profile `name` or `name#state`
 * @param id the note
 * @param lang the language
 * @param answers answers that replace the profile's own
 * @returns the kit
 */
async function open(
  profile: string,
  id: string,
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit> {
  const kit = await useProfile(profile, lang, answers);
  status.set(await apiClient.getStatus());
  render(DocumentReleaseView, { params: { category: 'test-note', type: 'note', document: id } });
  await screen.findByTestId('release-record');
  return kit;
}

/** @returns the dialog of the confirmation */
function dialog(): HTMLDialogElement {
  return document.querySelector('dialog') as HTMLDialogElement;
}

describe('the review', () => {
  it('shows what is released: the document, the changes grouped by property and the checks', async () => {
    await open('workshop', N4);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Release Supplier security questionnaire',
    );
    expect(screen.getByTestId('release-act')).toHaveTextContent(/^Release$/);
    expect(screen.getByTestId('release-facts')).toHaveTextContent('Version 1');
    expect(screen.getByTestId('release-facts')).toHaveTextContent('Jordan Weber');
    // The first release: nothing to compare with, every field is new.
    expect(screen.getByText(/The first release: everything in the document/)).toBeInTheDocument();
    const status = screen.getByTestId('record-status');
    expect(status).toHaveTextContent('Status');
    expect(status).toHaveTextContent('one change');
    // A value is read as the form reads it: the text of the option, the name of the person, never the code.
    expect(status).toHaveTextContent('Open');
    await vi.waitFor(() =>
      expect(screen.getByTestId('record-owner')).toHaveTextContent('Jordan Weber'),
    );
    expect(screen.getByTestId('record-owner')).not.toHaveTextContent(JORDAN_WEBER);
    expect(screen.getByTestId('record-pinned')).toHaveTextContent('No');
    expect(screen.queryByTestId('release-tag')).toBeNull();
    // Nothing was before: no struck-out value.
    expect(screen.getByTestId('release-record').querySelectorAll('del')).toHaveLength(0);
    expect(screen.getByText('Every mandatory field is filled in')).toBeInTheDocument();
    expect(screen.getByText(/Submitted for review by Jordan Weber/)).toBeInTheDocument();
    expect(
      screen.getByText('The release is signed in your name and recorded as a version.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('You confirm your identity once more before the release.'),
    ).toBeInTheDocument();
    expect(get(breadcrumb).map((crumb) => crumb.label)).toEqual([
      'Test notes',
      'Supplier security questionnaire',
      'Release',
    ]);
  });

  it('reads a new list row by row and field by field, with the name of a person and never the pseudonym', async () => {
    await open('workshop', N4);
    const actions = screen.getByTestId('record-actions');
    expect(actions).toHaveTextContent('Row 1');
    expect(actions).toHaveTextContent('Send the questionnaire to the three largest suppliers');
    await vi.waitFor(() => expect(actions).toHaveTextContent('Jordan Weber'));
    expect(actions).not.toHaveTextContent(JORDAN_WEBER);
    expect(actions).not.toHaveTextContent('1 entry');
  });

  it('compares with the last release, shows the earlier value and names the row of a table', async () => {
    await open('workshop', N5);
    expect(screen.getByText('Changes since v1.')).toBeInTheDocument();
    const summary = screen.getByTestId('record-summary');
    expect(summary.querySelectorAll('del')).toHaveLength(1);
    expect(summary.querySelector('del')).toHaveTextContent('Review who has access');
    expect(summary.querySelector('ins')).toHaveTextContent('the service accounts every half year');
    // The change of one field of a row stands under the table, with the row and the field.
    expect(screen.getByTestId('record-actions')).toHaveTextContent('Row 2, Done');
    expect(screen.getByTestId('record-actions').querySelector('del')).toHaveTextContent('No');
    expect(screen.getByTestId('record-actions').querySelector('ins')).toHaveTextContent('Yes');
    // The request of the agent is read before the release.
    expect(screen.getByTestId('release-request')).toHaveTextContent('Jordan Weber asked');
    expect(screen.getByTestId('release-request')).toHaveTextContent(
      'Reviewed with the team; ready to release.',
    );
  });

  it('says that nothing changed when the diff is empty, and draws a field the schema dropped as it is', async () => {
    await open('workshop', N5, 'en', {
      'GET /api/v1/documents/test-notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/diff': {
        repository: REPOSITORY,
        id: N5,
        from: 'notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/v1',
        to: 'working',
        sections: [
          {
            part: 'data',
            changes: [{ pointer: '/dropped', before: 'old', after: { a: 1, b: [1, 2] } }],
          },
        ],
      },
    });
    expect(screen.getByTestId('record-dropped')).toHaveTextContent('old');
    expect(screen.getByTestId('record-dropped')).toHaveTextContent('2 fields');
  });

  it('reads a row that is gone field by field, and a row with more than plain fields in one line', async () => {
    await open('workshop', N5, 'en', {
      'GET /api/v1/documents/test-notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/diff': {
        repository: REPOSITORY,
        id: N5,
        from: 'notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/v1',
        to: 'working',
        sections: [
          {
            part: 'data',
            changes: [
              {
                pointer: '/actions/0',
                before: { what: 'Old task', who: JORDAN_WEBER, due: '2026-12-05', done: false },
                after: null,
              },
              {
                pointer: '/actions/1',
                before: { what: 'Other task', extra: { nested: true } },
                after: null,
              },
            ],
          },
        ],
      },
    });
    const actions = screen.getByTestId('record-actions');
    expect(actions).toHaveTextContent('Row 1');
    expect(actions).toHaveTextContent('Old task');
    await vi.waitFor(() => expect(actions).toHaveTextContent('Jordan Weber'));
    expect(actions).not.toHaveTextContent(JORDAN_WEBER);
    // A row with a member the schema does not read is told in one line, as before.
    expect(actions).toHaveTextContent('2 fields');
  });

  it('reads a tag as its chip: the name, the icon and the colour of its entry, for one tag and for a list', async () => {
    await open('workshop', N5, 'en', {
      'GET /api/v1/documents/test-notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/diff': {
        repository: REPOSITORY,
        id: N5,
        from: 'notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/v1',
        to: 'working',
        sections: [
          {
            part: 'data',
            changes: [
              {
                pointer: '/tags',
                before: ['catalogs/topic/paper-archive'],
                after: ['catalogs/topic/key-management', 'catalogs/topic/retention'],
              },
              { pointer: '/company', before: null, after: 'catalogs/company/gip' },
            ],
          },
        ],
      },
    });
    const tags = screen.getByTestId('record-tags');
    await vi.waitFor(() => expect(tags).toHaveTextContent('Key management'));
    expect(tags).toHaveTextContent('Retention');
    // Never the reference, and never the count of a list read as data.
    expect(tags).not.toHaveTextContent('catalogs/topic/');
    expect(tags).not.toHaveTextContent('entries');
    // Each tag is the label of its entry, with the icon and the colour the catalog declares for it.
    const after = within(tags.querySelector('ins') as HTMLElement);
    const labels = after.getAllByTestId('resolved-catalog-label');
    expect(labels.map((label) => label.querySelector('.label__text')?.textContent)).toEqual([
      'Key management',
      'Retention',
    ]);
    for (const label of labels) {
      expect(label.querySelector('.ui-icon')).not.toBeNull();
      expect(label.querySelector('.label__swatch')).not.toBeNull();
    }
    // The tag that is gone was retired meanwhile: it keeps its name and says so.
    const before = tags.querySelector('del') as HTMLElement;
    expect(before).toHaveTextContent('Paper archive');
    expect(before).toHaveTextContent('Retired');
    // One tag reads the same way.
    const company = screen.getByTestId('record-company');
    await vi.waitFor(() => expect(company).toHaveTextContent('GIP'));
    expect(company).not.toHaveTextContent('catalogs/company/gip');
    expect(within(company).getByTestId('resolved-catalog-label')).toBeInTheDocument();
  });

  it('reads the tag of a row that is new field by field, and a tag the catalog does not list as not found', async () => {
    const answer = await (
      await fetchRead('workshop', '/api/v1/categories/test-note/schema')
    ).json();
    // The rows of the actions hold a tag and a list of tags, as a category of an installation may declare them.
    const row = answer.kinds[0].schema.properties.actions.items;
    row.properties.area = { type: 'string', format: 'gdr-tag', 'x-catalog': 'topic' };
    row.properties.areas = {
      type: 'array',
      items: { type: 'string', format: 'gdr-tag', 'x-catalog': 'topic' },
    };
    await open('workshop', N5, 'en', {
      'GET /api/v1/categories/test-note/schema': answer,
      'GET /api/v1/documents/test-notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/diff': {
        repository: REPOSITORY,
        id: N5,
        from: 'notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/v1',
        to: 'working',
        sections: [
          {
            part: 'data',
            changes: [
              {
                pointer: '/actions/0',
                before: null,
                after: {
                  what: 'Rotate the keys',
                  area: 'catalogs/topic/key-management',
                  areas: ['catalogs/topic/retention', 'catalogs/topic/vanished'],
                },
              },
            ],
          },
        ],
      },
    });
    const actions = screen.getByTestId('record-actions');
    await vi.waitFor(() => expect(actions).toHaveTextContent('Key management'));
    expect(actions).toHaveTextContent('Rotate the keys');
    expect(actions).toHaveTextContent('Retention');
    // The row is read field by field, not told as a section of so many fields.
    expect(actions).not.toHaveTextContent('3 fields');
    expect(actions).not.toHaveTextContent('catalogs/topic/key-management');
    // A tag that names no entry stays as its reference and says that it was not found.
    expect(actions).toHaveTextContent('catalogs/topic/vanished');
    expect(actions).toHaveTextContent('Not found');
  });

  it('says so when nothing changed since the last release', async () => {
    await open('workshop', N5, 'en', {
      'GET /api/v1/documents/test-notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/diff': {
        repository: REPOSITORY,
        id: N5,
        from: 'notes/01JZ8V8D0F2H4K6N8Q0S2W4Y6A/v1',
        to: 'working',
        sections: [],
      },
    });
    expect(screen.getByText('Nothing changed since v1.')).toBeInTheDocument();
  });

  it('offers the way back to the document, which writes nothing', async () => {
    const kit = await open('workshop', N4);
    expect(screen.getByTestId('release-back')).toHaveAttribute('href', `/test-note/note/${N4}`);
    expect(screen.getByTestId('release-back')).toHaveTextContent('Back to the document');
    expect(kit.requests.filter((request) => request.startsWith('POST'))).toEqual([]);
  });

  it('is read in German with the words of the domain only', async () => {
    await open('workshop', N4, 'de');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Supplier security questionnaire freigeben',
    );
    expect(screen.getByTestId('release-act')).toHaveTextContent(/^Freigeben$/);
    expect(screen.getByText('Alle Pflichtfelder sind ausgefüllt')).toBeInTheDocument();
    expect(
      screen.getByText('Vor der Freigabe bestätigen Sie noch einmal Ihre Identität.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Die erste Freigabe: Alles im Dokument/)).toBeInTheDocument();
    expect(screen.getByTestId('record-pinned')).toHaveTextContent('Nein');
    expect(screen.getByTestId('record-actions')).toHaveTextContent('eine Änderung');
  });

  it('counts the mandatory fields that are empty and lets the server decide', async () => {
    const read = await (
      await fetchRead('workshop', `/api/v1/documents/${REPOSITORY}/${N4}`)
    ).json();
    delete read.parts.data.value.status;
    await open('workshop', N4, 'en', {
      [`GET /api/v1/documents/${REPOSITORY}/${N4}`]: read,
    });
    expect(screen.getByText('One mandatory field is empty')).toBeInTheDocument();
    expect(screen.getByTestId('release-act')).not.toHaveAttribute('aria-disabled');
  });
});

/** @returns the answer of a profile to a request, to change it */
async function fetchRead(profile: string, path: string): Promise<Response> {
  const { scenarioFetch } = await import('../../test/scenarioFetch');
  return scenarioFetch(profile).fetch(path);
}

describe('the release', () => {
  it('steps up with the identity provider first, then presses the seal', async () => {
    const kit = await open('workshop#note-release-step-up', N4);
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await fireEvent.click(screen.getByTestId('release-act'));
    await vi.waitFor(() => expect(stepUp).toHaveBeenCalledWith('/api/v1/auth/login?step-up=mfa'));
    expect(kit.scenario.state()).toBe('note-release-stepped-up');
    expect(screen.queryByTestId('release-done')).toBeNull();
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByTestId('release-done')).toHaveTextContent('Released as v1');
    expect(kit.scenario.state()).toBe('note-release-done');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Supplier security questionnaire is released',
    );
    const seal = screen.getByTestId('release-seal');
    expect(seal).toHaveAttribute('data-sealed', 'v1');
    expect(within(seal).getByRole('img')).toHaveAccessibleName(
      'Seal of the release of Supplier security questionnaire: v1',
    );
    expect(screen.getByText('Released by Alex Example', { exact: false })).toBeInTheDocument();
    expect(screen.getByTestId('release-tag')).toHaveTextContent('notes/');
    expect(screen.getByTestId('release-open')).toHaveAttribute('href', `/test-note/note/${N4}`);
    expect(screen.getByTestId('release-open')).toHaveTextContent('Open the released document');
    expect(screen.queryByTestId('release-act')).toBeNull();
  });

  it('asks a local user for the password, refuses an empty one and releases with it', async () => {
    const kit = await open('workshop#note-release-password', N4);
    await fireEvent.click(screen.getByTestId('release-act'));
    await vi.waitFor(() => expect(dialog()).toHaveAttribute('open'));
    expect(within(dialog()).getByText('Confirm your identity')).toBeInTheDocument();
    expect(
      within(dialog()).getByText('Enter your password to release Supplier security questionnaire.'),
    ).toBeInTheDocument();
    await fireEvent.click(within(dialog()).getByTestId('release-confirm'));
    expect(within(dialog()).getByText('Fill in this field.')).toBeInTheDocument();
    await fireEvent.input(within(dialog()).getByTestId('release-password'), {
      target: { value: 'secret' },
    });
    await fireEvent.click(within(dialog()).getByTestId('release-confirm'));
    expect(await screen.findByTestId('release-done')).toBeInTheDocument();
    expect(kit.bodies).toContainEqual({
      request: `POST /api/v1/releases/${REPOSITORY}/${N4}`,
      body: { password: 'secret' },
    });
    expect(dialog()).not.toHaveAttribute('open');
  });

  it('says when the password is not right and writes nothing', async () => {
    await open('workshop#note-release-wrong-password', N4);
    await fireEvent.click(screen.getByTestId('release-act'));
    await vi.waitFor(() => expect(dialog()).toHaveAttribute('open'));
    await fireEvent.input(within(dialog()).getByTestId('release-password'), {
      target: { value: 'wrong' },
    });
    await fireEvent.click(within(dialog()).getByTestId('release-confirm'));
    expect(
      await within(dialog()).findByText('The password is not right. Nothing was changed.'),
    ).toBeInTheDocument();
    expect(dialog()).toHaveAttribute('open');
    expect(screen.queryByTestId('release-done')).toBeNull();
  });

  it('says that many people are signing in and keeps the review as it was', async () => {
    await open('workshop#note-release-too-many-logins', N4);
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await findStatusNotice()).toHaveTextContent(
      'Many people are signing in right now. Try again in a minute.',
    );
    expect(screen.queryByTestId('release-done')).toBeNull();
    await vi.waitFor(() =>
      expect(screen.getByTestId('release-act')).not.toHaveAttribute('aria-disabled'),
    );
    expect(screen.getByTestId('release-record')).toBeInTheDocument();
  });

  it('reads the review again when someone saved meanwhile, then releases what was shown', async () => {
    const kit = await open('workshop#note-release-changed', N4);
    expect(screen.getByTestId('record-summary')).toHaveTextContent('in January');
    vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(
      await screen.findByText(
        'Someone saved after you opened the release. Check the changes again.',
      ),
    ).toBeInTheDocument();
    // The diff was read again: that read is the review of the mock.
    await vi.waitFor(() => expect(kit.scenario.state()).toBe('note-release-changed-reviewed'));
    expect(screen.queryByTestId('release-done')).toBeNull();
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByTestId('release-done')).toBeInTheDocument();
    expect(kit.scenario.state()).toBe('note-release-changed-done');
    expect(
      kit.requests.filter((request) => request.includes('/diff')).length,
    ).toBeGreaterThanOrEqual(2);
  });

  it('sends one release for two presses, and keeps the act busy while the review is read again', async () => {
    const kit = await open('workshop#note-release-changed', N4);
    vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const act = screen.getByTestId('release-act');
    await fireEvent.click(act);
    await fireEvent.click(act);
    expect(
      await screen.findByText(/Someone saved after you opened the release/),
    ).toBeInTheDocument();
    // Pressed again before the record is read anew, the act sends nothing: the person has not seen the new changes.
    await fireEvent.click(act);
    await vi.waitFor(() => expect(act).not.toHaveAttribute('data-busy'));
    expect(
      kit.requests.filter((request) => request.startsWith('POST /api/v1/releases/')),
    ).toHaveLength(1);
  });

  it('lists the mandatory fields the server found empty, by their words', async () => {
    await open('workshop#note-release-incomplete', N4);
    await fireEvent.click(screen.getByTestId('release-act'));
    const notice = await screen.findByText('Some mandatory fields are empty.');
    expect(notice).toBeInTheDocument();
    expect(
      screen.getByText('Fill in Owner, then release again. Nothing was changed.'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('release-done')).toBeNull();
  });

  it('lists several empty mandatory fields as a list of the language, in English and in German', async () => {
    const missing = () =>
      new ApiError('MANDATORY_FIELDS_MISSING', 422, [], {
        missing: ['/title', '/status', '/owner'],
      });
    await open('workshop', N4);
    vi.spyOn(apiClient, 'release').mockRejectedValueOnce(missing());
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(
      await screen.findByText(
        'Fill in Title, Status, and Owner, then release again. Nothing was changed.',
      ),
    ).toBeInTheDocument();
    resetKit();
    document.body.innerHTML = '';
    await open('workshop', N4, 'de');
    vi.spyOn(apiClient, 'release').mockRejectedValueOnce(missing());
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByText(/Titel, \S+ und \S+/)).toBeInTheDocument();
  });

  it('shows the document as released when someone released it meanwhile, and writes nothing', async () => {
    // The state reads N4 as released from the start: the first read is the review as it was when it was opened.
    const inReview = (await (
      await fetchRead('workshop', `/api/v1/documents/${REPOSITORY}/${N4}`)
    ).json()) as DocumentRead;
    vi.spyOn(apiClient, 'getDocument').mockResolvedValueOnce(inReview);
    const kit = await open('workshop#note-release-released-meanwhile', N4);
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(
      await screen.findByText(
        'Someone released this document while you were reviewing it. Nothing was changed.',
      ),
    ).toBeInTheDocument();
    // A busy act is aria-disabled as well: wait for the reason, not for the attribute.
    expect(await screen.findByText('This document is released already.')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(screen.getByTestId('release-act')).not.toHaveAttribute('data-busy'),
    );
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByTestId('release-done')).toBeNull();
    expect(kit.requests.filter((request) => request.startsWith('POST'))).toHaveLength(1);
  });

  it('tells a release the Git server refused and one it cannot reach', async () => {
    await open('workshop#note-rejected', N4);
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await findAlert()).toHaveTextContent('The Git server refused the change.');
    resetKit();
    document.body.innerHTML = '';
    await open('workshop#note-git-unavailable', N4);
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached.');
    expect(screen.queryByTestId('release-done')).toBeNull();
  });

  it('shows any other failure as a notice and keeps the review', async () => {
    await open('workshop', N4);
    vi.spyOn(apiClient, 'release').mockRejectedValueOnce(new TypeError('boom'));
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await findAlert()).toHaveTextContent('Something went wrong.');
    vi.spyOn(apiClient, 'release').mockRejectedValueOnce(new ApiError('FORBIDDEN', 403));
    await fireEvent.click(screen.getByTestId('release-act'));
    await vi.waitFor(() =>
      expect(getAlert()).toHaveTextContent('You have no right for this action.'),
    );
  });

  it('releases the document of a request and the release goes to the repository of its type', async () => {
    const kit = await open('workshop#note-release-request', N5);
    vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByTestId('release-done')).toHaveTextContent('Released as v2');
    expect(kit.requests).toContain(`POST /api/v1/releases/${REPOSITORY}/${N5}`);
  });

  it('gives the way to the released document the focus once the act that was pressed is gone (UA-013)', async () => {
    await open('workshop#note-release-request', N5);
    vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const act = screen.getByTestId('release-act');
    act.focus();
    await fireEvent.click(act);
    await screen.findByTestId('release-done');
    await vi.waitFor(() => expect(screen.getByTestId('release-open')).toHaveFocus());
  });
});

describe('when the release cannot be taken', () => {
  it('says why without the approve right, and sends nothing', async () => {
    const kit = await open('read-only', N4);
    const act = screen.getByTestId('release-act');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Releasing needs the approve right.')).toBeInTheDocument();
    // The margin states the facts of the review and promises no release that cannot be taken.
    expect(screen.getByText('Every mandatory field is filled in')).toBeInTheDocument();
    expect(
      screen.queryByText('The release is signed in your name and recorded as a version.'),
    ).toBeNull();
    expect(
      screen.queryByText('You confirm your identity once more before the release.'),
    ).toBeNull();
    await fireEvent.click(act);
    expect(kit.requests.filter((request) => request.startsWith('POST'))).toEqual([]);
  });

  it('asks for the submit first for a draft, and says that a released document is released already', async () => {
    await open('workshop', N2);
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Submit the document for review first.')).toBeInTheDocument();
    expect(screen.getByTestId('release-request')).toHaveTextContent('Alex Example asked');
    resetKit();
    document.body.innerHTML = '';
    await open('workshop', N1);
    expect(screen.getByText('This document is released already.')).toBeInTheDocument();
  });

  it('lets the workflow decide: a release it offers from a draft, and none it does not offer in review', async () => {
    const read = async (id: string): Promise<DocumentRead> =>
      (await (
        await scenarioFetch('workshop').fetch(`/api/v1/documents/${REPOSITORY}/${id}`)
      ).json()) as DocumentRead;
    const offered = await read(N2);
    offered.transitions = [
      { id: 'release', to: 'released', right: 'approve', stepUp: false, release: true },
    ];
    await open('workshop', N2, 'en', { [`GET /api/v1/documents/${REPOSITORY}/${N2}`]: offered });
    expect(screen.getByTestId('release-act')).not.toHaveAttribute('aria-disabled');
    expect(screen.queryByText('Submit the document for review first.')).toBeNull();
    resetKit();
    document.body.innerHTML = '';
    const withheld = await read(N4);
    withheld.transitions = [];
    await open('workshop', N4, 'en', { [`GET /api/v1/documents/${REPOSITORY}/${N4}`]: withheld });
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByText('This document cannot be released in its current state.'),
    ).toBeInTheDocument();
  });

  it('offers no release for a category that is switched off, which stays readable', async () => {
    const kit = await open('workshop', N4, 'en', {
      'GET /api/v1/categories': {
        categories: [
          {
            id: 'test-note',
            generic: true,
            enabled: false,
            kinds: [{ id: 'note', repository: REPOSITORY }],
          },
        ],
      },
    });
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByText('This category is switched off. Its documents can be read only.'),
    ).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(kit.requests.filter((request) => request.startsWith('POST'))).toEqual([]);
  });
});

describe('addresses that are no release', () => {
  it('is the not-found view for a category that is not generic or unknown', async () => {
    await useProfile('workshop');
    const view = render(DocumentReleaseView, {
      params: { category: 'samm', type: 'note', document: N4 },
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([]);
    // The shell is told, so that the title and the rail answer as for an unknown address.
    expect(get(unseenElement)).toBe('samm');
    view.unmount();
    expect(get(unseenElement)).toBeNull();
    render(DocumentReleaseView, {
      params: { category: 'nothing-like-it', type: 'note', document: N4 },
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(unseenElement)).toBe('nothing-like-it');
  });

  it('tells the shell nothing for a document that is missing in a category the person sees', async () => {
    await useProfile('workshop');
    render(DocumentReleaseView, {
      params: { category: 'test-note', type: 'note', document: '01JZZZZZZZZZZZZZZZZZZZZZZZ' },
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(unseenElement)).toBeNull();
  });

  it('is the not-found view for a document that does not exist', async () => {
    await useProfile('workshop');
    render(DocumentReleaseView, {
      params: { category: 'test-note', type: 'note', document: '01JZZZZZZZZZZZZZZZZZZZZZZZ' },
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('is the not-found view for a document of another type than the one the address names', async () => {
    await useProfile('workshop');
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'memo', document: N4 } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(screen.queryByTestId('release-view')).toBeNull();
  });

  it('is the not-found view for a document of another type also when the read of its changes fails', async () => {
    await useProfile('workshop');
    const getDiff = vi
      .spyOn(apiClient, 'getDiff')
      .mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503, [], {}));
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'memo', document: N4 } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    // The type is decided before the further reads: the changes of a document of another type are not asked for.
    expect(getDiff).not.toHaveBeenCalled();
    getDiff.mockRestore();
  });

  it('tells the shell nothing when the categories answer after the view is gone', async () => {
    await useProfile('workshop');
    const view = render(DocumentReleaseView, {
      params: { category: 'nothing-like-it', type: 'note', document: N4 },
    });
    view.unmount();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(get(unseenElement)).toBeNull();
  });

  it('is the not-found view for a document type whose schema the server does not serve', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories/test-note/schema': { category: 'test-note', kinds: [] },
    });
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'note', document: N4 } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(screen.queryByText('Loading…')).toBeNull();
  });

  it('shows a failure to read as a notice', async () => {
    await useProfile('workshop', 'en', {
      [`GET /api/v1/documents/${REPOSITORY}/${N4}/diff`]: new Response(
        JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }),
        { status: 503 },
      ),
    });
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'note', document: N4 } });
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached.');
  });

  it('shows a failure to read the categories as a notice', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': new Response('{}', { status: 500 }),
    });
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'note', document: N4 } });
    expect(await findAlert()).toBeInTheDocument();
  });

  it('reads the categories again on Try again when their list failed, and then shows the review', async () => {
    await useProfile('workshop');
    const list = await (await fetchRead('workshop', '/api/v1/categories')).json();
    const getCategories = vi
      .spyOn(apiClient, 'listCategories')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockResolvedValue(list);
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'note', document: N4 } });
    await fireEvent.click(await screen.findByTestId('release-read-retry'));
    expect(await screen.findByTestId('release-record')).toBeInTheDocument();
    expect(getCategories).toHaveBeenCalledTimes(2);
  });

  it('keeps the failure and its busy retry, with the focus, while the record is read again, then focuses the title', async () => {
    await useProfile('workshop');
    const real = apiClient.getDiff.bind(apiClient);
    let answer: () => void = () => {};
    const diff = vi
      .spyOn(apiClient, 'getDiff')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(
        (...args) => new Promise((resolve) => (answer = () => resolve(real(...args)))),
      );
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'note', document: N4 } });
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached.');
    const retry = screen.getByTestId('release-read-retry');
    retry.focus();
    await fireEvent.click(retry);
    // The read runs: the notice and the pressed act stand, busy, and keep the focus (UA-007).
    await vi.waitFor(() => expect(retry).toHaveAttribute('data-busy', 'true'));
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(2));
    expect(retry.isConnected).toBe(true);
    expect(document.activeElement).toBe(retry);
    answer();
    expect(await screen.findByTestId('release-record')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })),
    );
  });

  it('leaves the focus on the retry when the record cannot be read again', async () => {
    await useProfile('workshop');
    const diff = vi
      .spyOn(apiClient, 'getDiff')
      .mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    render(DocumentReleaseView, { params: { category: 'test-note', type: 'note', document: N4 } });
    await findAlert();
    const retry = screen.getByTestId('release-read-retry');
    retry.focus();
    await fireEvent.click(retry);
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(retry).not.toHaveAttribute('data-busy', 'true'));
    expect(screen.getByTestId('release-read-retry')).toBe(retry);
    expect(document.activeElement).toBe(retry);
  });

  it('starts the retry of the next address while the retry of an earlier one is pending, and no second one for the same', async () => {
    await useProfile('workshop');
    const diff = vi
      .spyOn(apiClient, 'getDiff')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(() => new Promise(() => {}))
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(() => new Promise(() => {}));
    const view = render(DocumentReleaseView, {
      params: { category: 'test-note', type: 'note', document: N4 },
    });
    await findAlert();
    await fireEvent.click(screen.getByTestId('release-read-retry'));
    // The retry of N4 waits for an answer that has not come yet.
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(2));
    await view.rerender({ params: { category: 'test-note', type: 'note', document: N5 } });
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(3));
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached.');
    const retry = screen.getByTestId('release-read-retry');
    // The retry of N5 is not held busy by the one of N4.
    expect(retry).not.toHaveAttribute('data-busy', 'true');
    await fireEvent.click(retry);
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(4));
    expect(diff).toHaveBeenLastCalledWith(expect.anything(), N5);
    await vi.waitFor(() => expect(retry).toHaveAttribute('data-busy', 'true'));
    // A second press for the same address starts no second read.
    await fireEvent.click(retry);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(diff).toHaveBeenCalledTimes(4);
  });

  it('keeps the retry of an address busy until its own read answers, whatever the retry of another address does', async () => {
    await useProfile('workshop');
    const unavailable = () => new ApiError('GIT_UNAVAILABLE', 503);
    let settleN4: () => void = () => {};
    let settleN5: () => void = () => {};
    const diff = vi
      .spyOn(apiClient, 'getDiff')
      .mockRejectedValueOnce(unavailable())
      .mockImplementationOnce(
        () => new Promise((_, reject) => (settleN4 = () => reject(unavailable()))),
      )
      .mockRejectedValueOnce(unavailable())
      .mockImplementationOnce(
        () => new Promise((_, reject) => (settleN5 = () => reject(unavailable()))),
      )
      .mockRejectedValueOnce(unavailable());
    const view = render(DocumentReleaseView, {
      params: { category: 'test-note', type: 'note', document: N4 },
    });
    await findAlert();
    // The retry of N4 is pending; the person moves on to N5 and starts its retry too.
    await fireEvent.click(screen.getByTestId('release-read-retry'));
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(2));
    await view.rerender({ params: { category: 'test-note', type: 'note', document: N5 } });
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(3));
    await findAlert();
    await fireEvent.click(screen.getByTestId('release-read-retry'));
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(4));
    // Back on N4, whose read fails again: its retry is still under way.
    await view.rerender({ params: { category: 'test-note', type: 'note', document: N4 } });
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(5));
    await findAlert();
    const retry = screen.getByTestId('release-read-retry');
    await vi.waitFor(() => expect(retry).toHaveAttribute('data-busy', 'true'));
    await fireEvent.click(retry);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(diff).toHaveBeenCalledTimes(5);
    // The retry of N5 answers: the one of N4 stays busy and still starts no second read.
    settleN5();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(retry).toHaveAttribute('data-busy', 'true');
    await fireEvent.click(retry);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(diff).toHaveBeenCalledTimes(5);
    // The retry of N4 answers: its control is free again.
    settleN4();
    await vi.waitFor(() => expect(retry).not.toHaveAttribute('data-busy', 'true'));
  });

  it('moves no focus when the retry of an earlier address answers after the next one was read', async () => {
    await useProfile('workshop');
    const real = apiClient.getDiff.bind(apiClient);
    let answer: () => void = () => {};
    const diff = vi
      .spyOn(apiClient, 'getDiff')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(
        (...args) => new Promise((resolve) => (answer = () => resolve(real(...args)))),
      );
    const view = render(DocumentReleaseView, {
      params: { category: 'test-note', type: 'note', document: N4 },
    });
    await findAlert();
    await fireEvent.click(screen.getByTestId('release-read-retry'));
    await vi.waitFor(() => expect(diff).toHaveBeenCalledTimes(2));
    // The person moves on to N5, which is read, and chooses a control there.
    await view.rerender({ params: { category: 'test-note', type: 'note', document: N5 } });
    expect(await screen.findByTestId('release-record')).toBeInTheDocument();
    const chosen = screen.getByTestId('release-back');
    chosen.focus();
    // The read of N4 answers late; its result is dropped, and its retry asks for no focus.
    answer();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.activeElement).toBe(chosen);
  });

  it('draws nothing of the release of an earlier document while the next one is read', async () => {
    await useProfile('workshop');
    const view = render(DocumentReleaseView, {
      params: { category: 'test-note', type: 'note', document: N4 },
    });
    expect(await screen.findByTestId('release-record')).toBeInTheDocument();
    vi.spyOn(apiClient, 'getDiff').mockImplementationOnce(() => new Promise(() => {}));
    await view.rerender({ params: { category: 'test-note', type: 'note', document: N5 } });
    await vi.waitFor(() => expect(screen.queryByTestId('release-record')).toBeNull());
    expect(screen.queryByTestId('release-act')).toBeNull();
  });
});
