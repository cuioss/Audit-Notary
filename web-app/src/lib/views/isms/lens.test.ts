import { tick } from 'svelte';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { CategoryStates } from '../../api/types';
import { documentAddress } from '../../isms/model';
import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { breadcrumb } from '../../stores/breadcrumb';
import { scenarioFetch } from '../../test/scenarioFetch';
import {
  chooseEarlierState,
  failTagCatalogs,
  resetKit,
  useProfile,
  walkTagsUnread,
  type Kit,
} from '../documents/testkit';
import IsmsView from './IsmsView.svelte';
import * as ismsModel from '../../isms/model';

/**
 * The lens ISMS, its documents (UC-ISMS-1), against the profiles of the mock (AUN-TEST-1): the types as the first column,
 * the documents of a type or of every type, the way into the risk register, and the persons who may read less. The day is
 * the mock's, 2026-11-26.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

const POLICY = '01JZB1C3E5G7J9M1P3R5T7W9Y2';
const ACCESS = '01JZB2D4F6H8K0N2Q4S6V8X0Z3';
const SECURE_DEVELOPMENT = '01JZB3E5G7J9M1P3R5T7W9Y1B4';
const AUDIT_2026 = '01JZB6H8K0N2Q4S6V8X0Z2C4E7';
const MANAGEMENT_REVIEW_H1 = '01JZB7J9M1P3R5T7W9Y1B3D5F8';

/**
 * @param profile `name` or `name#state`
 * @param route the route id
 * @param query the admitted query
 * @param params the values of the address
 * @param lang the language
 * @returns the kit and the navigation spy
 */
async function open(
  profile: string,
  route: string,
  query: Record<string, string> = {},
  params: Record<string, string> = {},
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang, answers);
  const onnavigate = vi.fn();
  render(IsmsView, { route, params, query, onnavigate });
  return { ...kit, onnavigate };
}

/**
 * @returns the answer of the server for `isms-core` when it holds more documents than the page: only the policies of the
 * workshop are on it, the rest is not
 */
async function policiesOnlyPage(): Promise<Record<string, unknown>> {
  await useProfile('workshop');
  const whole = (await (await fetch('/api/v1/documents/isms-core')).json()) as {
    documents: { kind: string }[];
  };
  return {
    'GET /api/v1/documents/isms-core': {
      ...whole,
      documents: whole.documents.filter((entry) => entry.kind === 'policy'),
      truncated: true,
    },
  };
}

describe('the types, the first column', () => {
  it('lists the four types with how many documents each holds and how many wait in review', async () => {
    await open('workshop', 'isms');
    const list = await screen.findByTestId('type-list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByTestId('type-all')).toHaveTextContent('All documents');
    expect(screen.getByTestId('type-all')).toHaveTextContent('8 documents');
    expect(screen.getByTestId('type-all')).toHaveAttribute('href', ismsModel.documentsAddress());
    const policy = screen.getByTestId('type-policy');
    expect(policy).toHaveAttribute('href', ismsModel.documentsAddress('policy'));
    expect(policy).toHaveTextContent('Policy');
    expect(policy).toHaveTextContent('3 documents');
    expect(policy).toHaveTextContent('1 in review');
    expect(screen.getByTestId('type-isms-scope')).toHaveTextContent('Scope of the ISMS');
    expect(screen.getByTestId('type-isms-scope')).toHaveTextContent('One document');
    expect(screen.getByTestId('type-isms-scope')).not.toHaveTextContent('in review');
    expect(screen.getByTestId('type-audit-report')).toHaveTextContent('2 documents');
    expect(screen.getByTestId('type-management-review')).toHaveTextContent('Management review');
  });

  it('says "at least" for every count when the server holds more documents than the page', async () => {
    const page = await policiesOnlyPage();
    await open('workshop', 'isms', {}, {}, 'en', page);
    await screen.findByTestId('type-list');
    expect(screen.getByTestId('type-all')).toHaveTextContent('At least 3 documents');
    expect(screen.getByTestId('type-policy')).toHaveTextContent('At least 3 documents');
    expect(screen.getByTestId('type-policy')).toHaveTextContent('At least 1 in review');
    expect(screen.getByTestId('type-audit-report')).toHaveTextContent('At least 0 documents');
  });

  it('is the only column of the start address, and no risk type is among the document types', async () => {
    await open('workshop', 'isms');
    await screen.findByTestId('type-list');
    expect(screen.queryByTestId('documents-column')).toBeNull();
    expect(screen.queryByTestId('type-risk')).toBeNull();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('leads to the risk register, which the next part of the lens builds', async () => {
    await open('workshop', 'isms');
    expect(await screen.findByTestId('register-link')).toHaveAttribute(
      'href',
      ismsModel.REGISTER_ADDRESS,
    );
    expect(screen.getByTestId('register-link')).toHaveTextContent('Risk register');
  });

  it('tells a person who may not read the documents so, and still leads to the register', async () => {
    await open('release', 'isms');
    expect(await screen.findByTestId('isms-forbidden')).toHaveTextContent(
      'You may not read the ISMS documents',
    );
    expect(screen.queryByTestId('type-list')).toBeNull();
    expect(screen.getByTestId('register-link')).toBeInTheDocument();
  });

  it('tells an installation without a document what to do', async () => {
    await open('empty', 'isms');
    expect(await screen.findByTestId('types-empty')).toHaveTextContent('No ISMS documents yet');
    expect(screen.getByTestId('type-all')).toHaveTextContent('0 documents');
  });

  it('is written in German', async () => {
    await open('workshop', 'isms', {}, {}, 'de');
    expect(await screen.findByTestId('type-all')).toHaveTextContent('Alle Dokumente');
    expect(screen.getByTestId('type-policy')).toHaveTextContent('Richtlinie');
    expect(screen.getByTestId('type-policy')).toHaveTextContent('3 Dokumente');
    expect(screen.getByTestId('type-policy')).toHaveTextContent('1 in Prüfung');
    expect(screen.getByTestId('type-isms-scope')).toHaveTextContent('Geltungsbereich des ISMS');
    expect(screen.getByTestId('type-isms-scope')).toHaveTextContent('Ein Dokument');
    expect(screen.getByTestId('register-link')).toHaveTextContent('Risikoregister');
  });
});

describe('the documents of a type, the second column', () => {
  it('lists the documents of the type, newest change first, with the state and the last release', async () => {
    await open('workshop', 'isms.documents', { kind: 'policy' });
    const list = await screen.findByTestId('document-list');
    expect(
      within(list)
        .getAllByRole('link')
        .map((row) => row.getAttribute('data-testid')),
    ).toEqual([`document-${SECURE_DEVELOPMENT}`, `document-${POLICY}`, `document-${ACCESS}`]);
    const released = screen.getByTestId(`document-${POLICY}`);
    expect(released).toHaveAttribute('href', documentAddress('policy', POLICY));
    expect(released).toHaveTextContent('Information security policy');
    expect(released).toHaveTextContent('Released as v3');
    expect(released).toHaveTextContent('Last release v3, May 20, 2026');
    expect(released).not.toHaveTextContent('in work');
    expect(screen.getByTestId('documents-column')).toHaveTextContent('3 documents');
  });

  it('says of a document in review which release it holds and what is in work', async () => {
    await open('workshop', 'isms.documents', { kind: 'policy' });
    const row = await screen.findByTestId(`document-${SECURE_DEVELOPMENT}`);
    expect(row).toHaveTextContent('In review');
    expect(row).toHaveTextContent('Last release v1, Feb 12, 2026');
    expect(row).toHaveTextContent('Version 2 in work, changed Nov 25, 2026 by Jordan Weber');
  });

  it('names the state of a row by the word the server serves for its document type', async () => {
    const served = (await (
      await scenarioFetch('workshop').fetch('/api/v1/categories/isms/states')
    ).json()) as CategoryStates;
    for (const kind of served.kinds) {
      for (const state of kind.states) state.name = { en: `${state.name?.en} of a ${kind.id}` };
    }
    await open('workshop', 'isms.documents', {}, {}, 'en', {
      'GET /api/v1/categories/isms/states': served,
    });
    const review = await screen.findByTestId(`document-${SECURE_DEVELOPMENT}`);
    await vi.waitFor(() => expect(review).toHaveTextContent('In review of a policy'));
    expect(screen.getByTestId(`document-${AUDIT_2026}`)).toHaveTextContent(
      'Draft of a audit-report',
    );
    // A released document says its version, which is no state word of the server.
    expect(screen.getByTestId(`document-${POLICY}`)).toHaveTextContent('Released as v3');
  });

  it('keeps the words of the catalogue while the served states cannot be read, and shows no key', async () => {
    const whole = (await (
      await scenarioFetch('workshop').fetch('/api/v1/documents/isms-core')
    ).json()) as { documents: { id: string; state: string }[] };
    whole.documents.find((entry) => entry.id === ACCESS)!.state = 'approved';
    await open('workshop', 'isms.documents', { kind: 'policy' }, {}, 'en', {
      'GET /api/v1/categories/isms/states': new Response(null, { status: 500 }),
      'GET /api/v1/documents/isms-core': whole,
    });
    expect(await screen.findByTestId(`document-${SECURE_DEVELOPMENT}`)).toHaveTextContent(
      'In review',
    );
    const row = screen.getByTestId(`document-${ACCESS}`);
    expect(row).toHaveTextContent('approved');
    expect(row).not.toHaveTextContent('workflow.');
  });

  it('says of a draft that was never released that nothing was released', async () => {
    await open('workshop', 'isms.documents', { kind: 'audit-report' });
    const row = await screen.findByTestId(`document-${AUDIT_2026}`);
    expect(row).toHaveTextContent('Draft');
    expect(row).not.toHaveTextContent('Last release');
    expect(row).toHaveTextContent('Version 1 in work, changed Nov 20, 2026 by Alex Example');
  });

  it('lists every type without a query, and names the type of each row', async () => {
    await open('workshop', 'isms.documents');
    const list = await screen.findByTestId('document-list');
    expect(within(list).getAllByRole('link')).toHaveLength(8);
    expect(screen.getByTestId(`document-${MANAGEMENT_REVIEW_H1}`)).toHaveTextContent(
      'Management review',
    );
    expect(screen.getByTestId('type-all')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('documents-column')).toHaveTextContent('All documents');
  });

  it('marks the open type in the first column and builds the breadcrumb', async () => {
    await open('workshop', 'isms.documents', { kind: 'audit-report' });
    await screen.findByTestId('document-list');
    expect(screen.getByTestId('type-audit-report')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('type-policy')).not.toHaveAttribute('aria-current');
    expect(get(breadcrumb).map((crumb) => crumb.label)).toEqual(['Audit report']);
    expect(get(breadcrumb)[0].href).toBe(ismsModel.documentsAddress('audit-report'));
  });

  it('lists nothing for a type the category does not have', async () => {
    await open('workshop', 'isms.documents', { kind: 'procedure' });
    expect(await screen.findByText('No documents yet')).toBeInTheDocument();
    expect(screen.queryByTestId('document-list')).toBeNull();
  });

  it('is no empty list when the page holds none of the type but the server holds more', async () => {
    const page = await policiesOnlyPage();
    await open('workshop', 'isms.documents', { kind: 'audit-report' }, {}, 'en', page);
    expect(await screen.findByTestId('documents-incomplete')).toHaveTextContent(
      'None of the newest 3 documents is of this type. The list is not complete',
    );
    expect(screen.queryByText('No documents yet')).toBeNull();
    expect(screen.queryByTestId('document-list')).toBeNull();
  });

  it('offers a new document of the type to a person who may edit', async () => {
    await open('workshop', 'isms.documents', { kind: 'policy' });
    const act = await screen.findByTestId('new-document');
    expect(act).toHaveAttribute('href', ismsModel.newDocumentAddress('policy'));
    expect(act).toHaveTextContent('New document');
  });

  it('offers a new document without a type as the choice', async () => {
    await open('workshop', 'isms.documents');
    expect(await screen.findByTestId('new-document')).toHaveAttribute(
      'href',
      ismsModel.newDocumentAddress(),
    );
  });

  it('says why a person without the right edit cannot create one, and still reads', async () => {
    await open('read-only', 'isms.documents', { kind: 'policy' });
    await screen.findByTestId('document-list');
    expect(screen.queryByTestId('new-document')).toBeNull();
    expect(screen.getByText('Creating a document needs the edit right.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New document/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('follows New document on the create key N, and names the key at the link', async () => {
    await open('workshop', 'isms.documents', { kind: 'policy' });
    const act = await screen.findByTestId('new-document');
    const clicks = vi.fn((event: Event) => event.preventDefault());
    act.addEventListener('click', clicks);
    expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
    expect(screen.getByTestId('new-document-keys')).toHaveTextContent('N');
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('only moves the focus to New document on N for a person who may not create', async () => {
    await open('read-only', 'isms.documents', { kind: 'policy' });
    await screen.findByTestId('document-list');
    const act = screen.getByRole('button', { name: /New document/ });
    expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() => expect(act).toHaveFocus());
  });

  it('refuses the list to a person who may not read the repository, in the place of the list', async () => {
    await open('release', 'isms.documents', { kind: 'policy' });
    expect(await screen.findAllByTestId('isms-forbidden')).toHaveLength(2);
    expect(screen.queryByTestId('document-list')).toBeNull();
  });

  it('reads the list again when the stream names a document of isms-core, and only then', async () => {
    const kit = await open('workshop', 'isms.documents', { kind: 'policy' });
    await screen.findByTestId('document-list');
    const reads = () => kit.requests.filter((r) => r === 'GET /api/v1/documents/isms-core').length;
    expect(reads()).toBe(1);
    kit.emit('document-saved', { repository: 'isms-register', id: 'R-004' });
    kit.emit('document-created', { repository: 'test-notes', id: 'x' });
    kit.emit('document-moved', { repository: 'isms-core', id: POLICY });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(reads()).toBe(1);
    kit.emit('document-created', { repository: 'isms-core', id: POLICY });
    await vi.waitFor(() => expect(reads()).toBe(2));
  });

  it('is written in German', async () => {
    await open('workshop', 'isms.documents', { kind: 'policy' }, {}, 'de');
    const row = await screen.findByTestId(`document-${SECURE_DEVELOPMENT}`);
    expect(row).toHaveTextContent('In Prüfung');
    expect(row).toHaveTextContent('Letzte Freigabe v1, 12.02.2026');
    expect(row).toHaveTextContent('Version 2 in Arbeit, geändert am 25.11.2026 von Jordan Weber');
    expect(screen.getByTestId(`document-${POLICY}`)).toHaveTextContent('Freigegeben als v3');
    expect(screen.getByTestId('new-document')).toHaveTextContent('Neues Dokument');
  });
});

describe('the document in the chain', () => {
  it('opens the document of the list as the last column and selects it', async () => {
    await open(
      'workshop',
      'isms.document',
      { kind: 'policy' },
      { type: 'policy', ismsdocument: POLICY },
    );
    expect(await screen.findByTestId('document-sheet')).toBeInTheDocument();
    // The chain is types, the type of the document, the document: the type is the one the address names, known
    // before the read answers.
    await vi.waitFor(() =>
      expect(get(breadcrumb)[0]).toEqual({
        label: 'Policy',
        href: ismsModel.documentsAddress('policy'),
      }),
    );
    expect(get(breadcrumb).map((crumb) => crumb.label)).toEqual([
      'Policy',
      'Information security policy',
    ]);
  });

  it('is the not-found view for a document that does not exist', async () => {
    await open(
      'workshop',
      'isms.document',
      { kind: 'policy' },
      { type: 'policy', ismsdocument: '01JZZZZZZZZZZZZZZZZZZZZZZZ' },
    );
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('offers a retry when the document cannot be read, and the retry reads it again (UA-081)', async () => {
    await useProfile('workshop', 'en');
    const read = vi
      .spyOn(apiClient, 'getDocument')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503));
    render(IsmsView, {
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: POLICY },
      query: { kind: 'policy' },
      onnavigate: vi.fn(),
    });
    await fireEvent.click(await screen.findByTestId('reads-retry'));
    expect(await screen.findByTestId('document-sheet')).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('reads-retry')).toBeNull();
  });

  it('refuses the document to a person who may not read the repository', async () => {
    await open(
      'release',
      'isms.document',
      { kind: 'policy' },
      { type: 'policy', ismsdocument: POLICY },
    );
    expect((await screen.findAllByTestId('isms-forbidden')).length).toBeGreaterThan(0);
    expect(screen.queryByTestId('document-sheet')).toBeNull();
  });

  it('says the failed read of each document the person chooses, also when the one before failed the same way', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(IsmsView, {
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: POLICY },
      query: { kind: 'policy' },
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('reads-retry');
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        `The document “${POLICY}” could not be read.`,
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
    // The next document fails the same way: its failure is its own, and is said for it.
    await view.rerender({ params: { type: 'policy', ismsdocument: ACCESS } });
    await screen.findByTestId('reads-retry');
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        `The document “${ACCESS}” could not be read.`,
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
  });

  it('says the id of a document whose read failed, once, and the id of the next one', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(IsmsView, {
      route: 'isms.documents',
      params: {},
      query: { kind: 'policy' },
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('document-list');
    await view.rerender({
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: POLICY },
      query: { kind: 'policy' },
    });
    await vi.waitFor(() => expect(announcements.polite).toEqual([`Document ${POLICY} opened`]));
    await view.rerender({
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: ACCESS },
      query: { kind: 'policy' },
    });
    await vi.waitFor(() => expect(announcements.polite).toEqual([`Document ${ACCESS} opened`]));
    clearAnnouncements();
  });

  it('moves the focus from the retry of a failed read to the refusal that answers it', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockRejectedValue(new ApiError('FORBIDDEN', 403));
    render(IsmsView, {
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: POLICY },
      query: { kind: 'policy' },
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('reads-retry');
    retry.focus();
    await fireEvent.click(retry);
    const refusal = await screen.findByTestId('isms-forbidden');
    // The failure of the read before is gone with its button, and the focus stands on what took its place.
    await vi.waitFor(() => {
      expect(document.body).not.toHaveFocus();
      expect(document.activeElement).toContainElement(refusal);
    });
    expect(screen.queryByTestId('reads-retry')).toBeNull();
  });

  it('leaves the focus on the retry of another load when a read is refused meanwhile', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getCategorySchema').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    let refuse: (error: Error) => void = () => undefined;
    vi.spyOn(apiClient, 'getDocument').mockReturnValue(
      new Promise((_resolve, reject) => {
        refuse = reject;
      }),
    );
    render(IsmsView, {
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: POLICY },
      query: { kind: 'policy' },
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('reads-retry');
    retry.focus();
    refuse(new ApiError('FORBIDDEN', 403));
    await screen.findByTestId('isms-forbidden');
    await tick();
    expect(retry).toHaveFocus();
  });

  it('names a refused document by its id, in the crumb and when it is announced', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('FORBIDDEN', 403));
    const view = render(IsmsView, {
      route: 'isms.documents',
      params: {},
      query: { kind: 'policy' },
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('document-list');
    await view.rerender({
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: POLICY },
      query: { kind: 'policy' },
    });
    expect(await screen.findByTestId('isms-forbidden')).toBeInTheDocument();
    // The announcement waits while the level is `pending`: that the id is said shows that it is not.
    await vi.waitFor(() => {
      expect(announcements.polite).toHaveLength(3);
      expect(announcements.polite).toEqual(
        expect.arrayContaining([
          `Document ${POLICY} opened`,
          'You may not read the ISMS documents',
          'Reading them needs the right to read in the repository of the ISMS documents. Ask the person who grants rights.',
        ]),
      );
    });
    expect(get(breadcrumb).at(-1)?.label).toBe(POLICY);
    clearAnnouncements();
  });

  describe('a choice of an earlier state', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    it('draws the sheet of the chosen state only, whose heading takes the focus and is announced', async () => {
      await useProfile('workshop', 'en');
      const onnavigate = vi.fn();
      const view = render(IsmsView, {
        route: 'isms.document',
        params: { type: 'policy', ismsdocument: POLICY },
        query: { kind: 'policy' },
        onnavigate,
      });
      await screen.findByTestId('document-sheet');
      const ref = await chooseEarlierState();
      expect(onnavigate).toHaveBeenCalledTimes(1);
      expect(onnavigate).toHaveBeenLastCalledWith(documentAddress('policy', POLICY, ref), {
        keepFocus: true,
      });
      // The router moves to the address: the document of the current state is never drawn under it.
      await view.rerender({ query: { kind: 'policy', at: ref } });
      const stale = screen.queryByTestId('document-sheet');
      if (stale) expect(within(stale).getByTestId('revision-notice')).toBeInTheDocument();
      await vi.waitFor(() => expect(screen.getByTestId('revision-notice')).toBeInTheDocument());
      await vi.waitFor(() =>
        expect(
          within(screen.getByTestId('document-sheet')).getByRole('heading', { level: 1 }),
        ).toHaveFocus(),
      );
      await vi.waitFor(() =>
        expect(announcements.polite).toEqual([
          expect.stringMatching(/^Showing the document as it was: .+\.$/),
        ]),
      );
    });
  });
});

describe('the tags of the documents (AUN-WEB-12)', () => {
  beforeEach(clearAnnouncements);
  afterEach(clearAnnouncements);

  it('offers to read the tag catalogs again where the page holds none of the type but the server holds more', async () => {
    const page = await policiesOnlyPage();
    await useProfile('workshop', 'en', page);
    const mend = failTagCatalogs();
    render(IsmsView, {
      route: 'isms.documents',
      params: {},
      query: { kind: 'audit-report' },
      onnavigate: vi.fn(),
    });
    // No row of the type is on the page, yet a tag filter would find the documents beyond it: the notice stands.
    expect(await screen.findByTestId('documents-incomplete')).toBeInTheDocument();
    const again = await screen.findByTestId('tags-unread-retry');
    mend();
    await fireEvent.click(again);
    expect(await screen.findByTestId('filter-tags')).toBeInTheDocument();
    expect(screen.queryByTestId('tags-unread')).toBeNull();
  });

  it('keeps its rows while the tag catalogs cannot be read, says so once, and reads them again on request', async () => {
    await useProfile('workshop', 'en');
    const mend = failTagCatalogs();
    render(IsmsView, {
      route: 'isms.documents',
      params: {},
      query: { kind: 'policy' },
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('document-list');
    await walkTagsUnread(mend, {
      rows: () => within(screen.getByTestId('document-list')).getAllByRole('link').length,
      chip: {
        testId: `document-${POLICY}-tag-catalogs/topic/supplier`,
        reference: 'catalogs/topic/supplier',
        name: 'Suppliers',
      },
    });
  });

  /** @returns the ids of the rows of the list of documents, in their order */
  const listed = (): string[] =>
    within(screen.getByTestId('document-list'))
      .getAllByRole('link')
      .map((row) => (row.getAttribute('data-testid') ?? '').replace(/^document-/, ''));

  /** Types into a field of the tag filter and chooses the tag of that name. */
  async function choose(field: 'all' | 'any' | 'none', typed: string, option: RegExp) {
    await fireEvent.input(await screen.findByTestId(`filter-tags-${field}`), {
      target: { value: typed },
    });
    await fireEvent.click(await screen.findByRole('option', { name: option }));
  }

  it('shows the tags of a document as chips, and none on a document without them', async () => {
    await open('workshop', 'isms.documents', { kind: 'policy' });
    const chip = await screen.findByTestId(`document-${POLICY}-tag-catalogs/topic/supplier`);
    expect(chip).toHaveTextContent('Suppliers');
    expect(
      within(screen.getByTestId(`document-${ACCESS}`)).queryByRole('list', { name: 'Tags' }),
    ).toBeNull();
  });

  it('filters the documents by the three lists of the tag filter and says the count', async () => {
    await open('workshop', 'isms.documents');
    expect(await screen.findByRole('group', { name: 'Filter by tags' })).toBeInTheDocument();
    await choose('all', 'supp', /Suppliers/);
    expect(listed()).toEqual([POLICY]);
    await vi.waitFor(() => expect(announcements.polite).toEqual(['One document matches.']), {
      timeout: 2000,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Suppliers' }));
    await choose('none', 'supp', /Suppliers/);
    expect(listed()).toHaveLength(7);
    expect(listed()).not.toContain(POLICY);
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Suppliers' }));
    await choose('any', 'key', /Key management/);
    expect(await screen.findByText('No document matches')).toBeInTheDocument();
  });

  it('asks the server for the filter while the list is cut at its limit', async () => {
    const page = await policiesOnlyPage();
    const kit = await open('workshop', 'isms.documents', {}, {}, 'en', page);
    await screen.findByTestId('document-list');
    const inner = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/v1/documents/isms-core' && url.search.includes('tagAll=')) {
        kit.requests.push(`GET ${url.pathname}${url.search}`);
        return kit.scenario.fetch(input, init);
      }
      return inner(input, init);
    });
    await choose('all', 'supp', /Suppliers/);
    await vi.waitFor(() =>
      expect(kit.requests).toContain(
        'GET /api/v1/documents/isms-core?tagAll=catalogs%2Ftopic%2Fsupplier',
      ),
    );
    await vi.waitFor(() => expect(listed()).toEqual([POLICY]));
  });

  it('offers the tag filter for a type the cut page holds none of, so that the server can be asked for it', async () => {
    const page = await policiesOnlyPage();
    await open('workshop', 'isms.documents', { kind: 'audit-report' }, {}, 'en', page);
    await screen.findByTestId('documents-incomplete');
    expect(screen.getByTestId('filter-tags')).toBeInTheDocument();
  });

  it('is no "No document matches" while the answer for the filter is cut and holds none of the type', async () => {
    const page = await policiesOnlyPage();
    const cut = page['GET /api/v1/documents/isms-core'] as { documents: { kind: string }[] };
    const kit = await open('workshop', 'isms.documents', { kind: 'audit-report' }, {}, 'en', page);
    await screen.findByTestId('documents-incomplete');
    const inner = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/v1/documents/isms-core' && url.search.includes('tagAll=')) {
        kit.requests.push(`GET ${url.pathname}${url.search}`);
        return Response.json({ ...cut, documents: cut.documents.slice(0, 1) });
      }
      return inner(input, init);
    });
    await choose('all', 'supp', /Suppliers/);
    await vi.waitFor(() =>
      expect(kit.requests).toContain(
        'GET /api/v1/documents/isms-core?tagAll=catalogs%2Ftopic%2Fsupplier',
      ),
    );
    // The server cut the answer for the filter too: documents of this type may lie beyond it.
    expect(await screen.findByTestId('documents-incomplete')).toBeInTheDocument();
    expect(screen.queryByText('No document matches')).toBeNull();
  });

  it('calls a tag Tag in German', async () => {
    await open('workshop', 'isms.documents', { kind: 'policy' }, {}, 'de');
    expect(await screen.findByRole('group', { name: 'Nach Tags filtern' })).toBeInTheDocument();
    expect(screen.getByTestId('filter-tags-all')).toHaveAccessibleName('Mit allen diesen Tags');
    await screen.findByTestId(`document-${POLICY}-tag-catalogs/topic/supplier`);
    expect(
      within(screen.getByTestId(`document-${POLICY}`)).getByRole('list', { name: 'Tags' }),
    ).toBeInTheDocument();
  });
});

describe('a register that cannot be read', () => {
  it('is said above the documents, which are drawn', async () => {
    await open('workshop', 'isms', {}, {}, 'en', {
      'GET /api/v1/isms/register': new Response('{}', { status: 503 }),
    });
    expect(await screen.findByTestId('type-list')).toBeInTheDocument();
    expect(await screen.findByTestId('reads-failed')).toHaveTextContent(
      'The risk register could not be read.',
    );
  });

  it('is a failure of the documents, in words of a read, when they cannot be read', async () => {
    await open('workshop', 'isms', {}, {}, 'en', {
      'GET /api/v1/documents/isms-core': new Response('{}', { status: 503 }),
    });
    expect(await screen.findByTestId('reads-retry')).toBeInTheDocument();
    expect(screen.queryByText(/save again/)).toBeNull();
  });
});
