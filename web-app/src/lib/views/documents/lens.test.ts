import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import { ANNOUNCE_DELAY_MS, announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { unseenElement } from '../../shell/place';
import { breadcrumb } from '../../stores/breadcrumb';
import { railRead } from '../../stores/rail';
import { railOf } from '../../../test/rail-fixture';
import { findAlert, queryAlert } from '../../test/notices';
import { scenarioFetch } from '../../test/scenarioFetch';
import DocumentsView from './DocumentsView.svelte';
import {
  failTagCatalogs,
  hold,
  N1,
  N2,
  N3,
  N6,
  REPOSITORY,
  resetKit,
  useProfile,
  walkTagsUnread,
  type Kit,
} from './testkit';
import { NOOR_HADDAD } from '../../test/personIds';

/**
 * The documents lens against the `workshop` and `read-only` profiles of the scenario mock (AUN-TEST-1): the categories,
 * the document list with its filters and states, the addresses that are no address of the lens, and the switched-off
 * category that stays readable.
 */
afterEach(resetKit);

const CATEGORY = { route: 'categories.category', params: { category: 'test-note' } } as const;

/** The category of the mock as `GET /api/v1/categories` lists it, with changes. */
function categories(...list: Record<string, unknown>[]) {
  return { categories: list };
}

/**
 * @param list the document list
 * @returns its rows: the items directly under it, never the chips of the tags inside a row, which are items too
 */
const rows = (list: HTMLElement) => list.querySelectorAll(':scope > li');

/** The states of the category with words that are not the catalogue's, as a configuration may name them. */
const SERVED_STATES = {
  category: 'test-note',
  kinds: [
    {
      id: 'note',
      states: [
        { id: 'draft', name: { en: 'Being written', de: 'In Arbeit' } },
        { id: 'in-review', name: { en: 'With the reviewer', de: 'Beim Prüfer' } },
        { id: 'released', name: { en: 'Sealed and valid', de: 'Besiegelt und gültig' } },
      ],
    },
  ],
};

const TEST_NOTE = {
  id: 'test-note',
  generic: true,
  kinds: [{ id: 'note', repository: REPOSITORY }],
};

describe('the categories', () => {
  it('opens the only category at once, in place of the address', async () => {
    await useProfile();
    const onnavigate = vi.fn();
    render(DocumentsView, { route: 'categories', params: {}, onnavigate });
    await vi.waitFor(() =>
      expect(onnavigate).toHaveBeenCalledWith('/test-note', { replace: true }),
    );
  });

  it('lists the categories when there are several, with the names of their document types', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories(
        TEST_NOTE,
        { id: 'form-sections', generic: true, kinds: [{ id: 'sections', repository: 'x' }] },
        { id: 'custom', generic: false, kinds: [] },
      ),
    });
    const onnavigate = vi.fn();
    render(DocumentsView, { route: 'categories', params: {}, onnavigate });
    const list = await screen.findByTestId('category-list');
    expect(within(list).getAllByRole('link')).toHaveLength(2);
    expect(screen.getByTestId('category-test-note')).toHaveTextContent('Test notes');
    expect(screen.getByTestId('category-test-note')).toHaveTextContent('Document types: Note');
    expect(onnavigate).not.toHaveBeenCalled();
  });

  it('names several document types of a category as a list of the language', async () => {
    const kinds = [
      { id: 'note', repository: REPOSITORY },
      { id: 'memo', repository: REPOSITORY },
    ];
    const several = categories(
      { ...TEST_NOTE, kinds },
      { id: 'form-sections', generic: true, kinds: [{ id: 'sections', repository: 'x' }] },
    );
    await useProfile('workshop', 'en', { 'GET /api/v1/categories': several });
    const english = render(DocumentsView, { route: 'categories', params: {}, onnavigate: vi.fn() });
    expect(await screen.findByTestId('category-test-note')).toHaveTextContent(
      'Document types: Note and Memo',
    );
    english.unmount();
    resetKit();
    await useProfile('workshop', 'de', { 'GET /api/v1/categories': several });
    render(DocumentsView, { route: 'categories', params: {}, onnavigate: vi.fn() });
    const row = await screen.findByTestId('category-test-note');
    expect(row.textContent).toMatch(/Dokumenttypen: \S+ und \S+/);
    expect(row.textContent).not.toMatch(/Dokumenttypen: \S+, /);
  });

  it('says so when no category is shown', async () => {
    await useProfile('empty');
    render(DocumentsView, { route: 'categories', params: {}, onnavigate: vi.fn() });
    expect(await screen.findByText('No document categories')).toBeInTheDocument();
  });

  it('keeps the list of categories beside the documents when there are several', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories(TEST_NOTE, {
        id: 'form-sections',
        generic: true,
        kinds: [{ id: 'sections', repository: 'x' }],
      }),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await screen.findByTestId('category-list')).toBeInTheDocument();
    expect(await screen.findByTestId('document-list')).toBeInTheDocument();
    expect(screen.getByTestId('category-test-note')).toHaveAttribute('aria-current', 'page');
  });
});

describe('a category that is switched on while the lens is open', () => {
  const SECTIONS = {
    id: 'form-sections',
    generic: true,
    kinds: [{ id: 'sections', repository: REPOSITORY }],
  };
  const OPENED = { route: 'categories.category', params: { category: 'form-sections' } } as const;
  const READ = 'GET /api/v1/categories';

  it('is read when its address is opened, and is never answered as unknown before', async () => {
    const answers: Record<string, unknown> = { [READ]: categories(TEST_NOTE) };
    const { requests } = await useProfile('workshop', 'en', answers);
    const { rerender } = render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    answers[READ] = categories(TEST_NOTE, SECTIONS);
    const release = hold('GET', '/api/v1/categories');
    await rerender({ ...OPENED, onnavigate: vi.fn() });
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    release();
    await vi.waitFor(() =>
      expect(screen.getByTestId('category-form-sections')).toHaveAttribute('aria-current', 'page'),
    );
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    expect(requests.filter((request) => request === READ)).toHaveLength(2);
  });

  it('answers a category the server does not know as unknown, after one more read', async () => {
    const { requests } = await useProfile('workshop', 'en', { [READ]: categories(TEST_NOTE) });
    const { rerender } = render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    await rerender({ ...OPENED, onnavigate: vi.fn() });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(requests.filter((request) => request === READ)).toHaveLength(2);
  });

  it('can be written in again once the rail offers a category that was switched off', async () => {
    const OFF = { ...TEST_NOTE, enabled: false };
    const answers: Record<string, unknown> = { [READ]: categories(OFF) };
    const { requests } = await useProfile('workshop', 'en', answers);
    railRead.set({ state: 'ready', list: await railOf('no-category') });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    expect(screen.queryByTestId('document-new')).toBeNull();
    answers[READ] = categories(TEST_NOTE);
    railRead.set({ state: 'ready', list: await railOf() });
    expect(await screen.findByTestId('document-new')).toBeInTheDocument();
    expect(requests.filter((request) => request === READ)).toHaveLength(2);
  });

  it('is asked for once only where the server still answers it as switched off', async () => {
    const OFF = { ...TEST_NOTE, enabled: false };
    const { requests } = await useProfile('workshop', 'en', { [READ]: categories(OFF) });
    railRead.set({ state: 'ready', list: await railOf('no-category') });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    railRead.set({ state: 'ready', list: await railOf() });
    await vi.waitFor(() => expect(requests.filter((request) => request === READ)).toHaveLength(2));
    await tick();
    await screen.findByTestId('document-list');
    expect(requests.filter((request) => request === READ)).toHaveLength(2);
  });

  it('leaves an open document as it is when a configuration takes effect', async () => {
    const answers: Record<string, unknown> = { [READ]: categories(TEST_NOTE) };
    const { emit, requests } = await useProfile('workshop', 'en', answers);
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    const sheet = await screen.findByTestId('document-sheet');
    const before = requests.length;
    answers[READ] = categories(SECTIONS);
    emit('configuration-applied', { commit: 'e8b41c6' });
    await tick();
    expect(screen.getByTestId('document-sheet')).toBe(sheet);
    expect(requests.slice(before)).not.toContain(READ);
  });

  it('is named as its entry in the rail is', async () => {
    const list = await railOf('long-name');
    railRead.set({ state: 'ready', list });
    await useProfile();
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    expect(
      screen.getByRole('heading', {
        name: 'Records of processing activities and technical measures',
      }),
    ).toBeInTheDocument();
  });
});

describe('the document list', () => {
  it('lists every document of the category with its state, version and last change', async () => {
    await useProfile();
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    const list = await screen.findByTestId('document-list');
    expect(rows(list)).toHaveLength(9);
    const row = screen.getByTestId(`document-${N1}`);
    expect(row).toHaveTextContent('Key rotation, decision of 24 November');
    expect(row).toHaveTextContent('Released');
    expect(row).toHaveTextContent('Version 1');
    expect(row).toHaveTextContent('Noor Haddad');
    expect(row).toHaveAttribute('href', `/test-note/note/${N1}`);
    expect(screen.getByText('9 documents')).toBeInTheDocument();
  });

  it('names the state of a row by the word the server serves for its document type', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories/test-note/states': SERVED_STATES,
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    const row = screen.getByTestId(`document-${N1}`);
    await vi.waitFor(() => expect(row).toHaveTextContent('Sealed and valid'));
    expect(row).not.toHaveTextContent('Released');
    expect(screen.getByTestId(`document-${N2}`)).toHaveTextContent('Being written');
  });

  it('names the state of a row in German by the served German word', async () => {
    await useProfile('workshop', 'de', {
      'GET /api/v1/categories/test-note/states': SERVED_STATES,
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    await vi.waitFor(() =>
      expect(screen.getByTestId(`document-${N1}`)).toHaveTextContent('Besiegelt und gültig'),
    );
  });

  it('shows a state neither the server nor the catalogue names as its id, never as a key', async () => {
    const answer = await scenarioFetch('workshop').fetch(`/api/v1/documents/${REPOSITORY}`);
    const page = (await answer.json()) as { documents: { id: string; state: string }[] };
    page.documents.find((entry) => entry.id === N2)!.state = 'approved';
    await useProfile('workshop', 'en', { [`GET /api/v1/documents/${REPOSITORY}`]: page });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    const row = screen.getByTestId(`document-${N2}`);
    expect(row).toHaveTextContent('approved');
    expect(row).not.toHaveTextContent('workflow.');
  });

  it('keeps the words of the catalogue for the rows while the served states cannot be read', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories/test-note/states': new Response(null, { status: 500 }),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    expect(screen.getByTestId(`document-${N1}`)).toHaveTextContent('Released');
    expect(screen.getByTestId(`document-${N2}`)).toHaveTextContent('Draft');
  });

  it('marks a pending release request with a box and names no other mark', async () => {
    await useProfile();
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    expect(screen.getAllByText('Release requested')).toHaveLength(2);
    expect(screen.getByTestId(`document-${N1}`)).not.toHaveTextContent('Release requested');
  });

  it('filters by state and by title', async () => {
    await useProfile();
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    const list = await screen.findByTestId('document-list');
    await fireEvent.change(screen.getByTestId('filter-state'), { target: { value: 'released' } });
    expect(rows(list)).toHaveLength(2);
    await fireEvent.input(screen.getByLabelText('Filter by title'), {
      target: { value: 'KEY ROT' },
    });
    expect(rows(list)).toHaveLength(1);
    await fireEvent.input(screen.getByLabelText('Filter by title'), { target: { value: 'zzz' } });
    expect(await screen.findByText('No document matches')).toBeInTheDocument();
  });

  describe('the count of a filter, said by the announcer (UA-041)', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    /** Opens the list with real timers, then takes over the clock for the filters. */
    async function openList() {
      await useProfile();
      render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
      await screen.findByTestId('document-list');
      vi.useFakeTimers();
    }

    const typeTitle = (value: string) =>
      fireEvent.input(screen.getByLabelText('Filter by title'), { target: { value } });

    it('says once, politely, how many documents match when the person stops typing', async () => {
      await openList();
      await typeTitle('K');
      await vi.advanceTimersByTimeAsync(300);
      await typeTitle('KEY');
      await vi.advanceTimersByTimeAsync(300);
      await typeTitle('KEY ROT');
      await vi.advanceTimersByTimeAsync(300);
      // Nothing is said while the person is still typing: no state in between.
      expect(announcements.polite).toEqual([]);
      await vi.advanceTimersByTimeAsync(300);
      const shown = rows(screen.getByTestId('document-list')).length;
      expect(announcements.polite).toEqual([
        shown === 1 ? 'One document matches.' : `${shown} documents match.`,
      ]);
      expect(announcements.assertive).toEqual([]);
    });

    it('says the count of a chosen state', async () => {
      await openList();
      await fireEvent.change(screen.getByTestId('filter-state'), {
        target: { value: 'released' },
      });
      await vi.advanceTimersByTimeAsync(600);
      expect(announcements.polite).toEqual(['2 documents match.']);
    });

    it('says that no document matches and how to see more', async () => {
      await openList();
      await typeTitle('zzz');
      await vi.advanceTimersByTimeAsync(600);
      expect(announcements.polite).toEqual(['No document matches. Change the filter to see more.']);
    });
  });

  it('offers New as a link for a person who may edit, and as an act that says why not for one who may not', async () => {
    await useProfile();
    const edit = render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await screen.findByTestId('new-document')).toHaveAttribute(
      'href',
      '/test-note/note/new',
    );
    edit.unmount();
    resetKit();
    await useProfile('read-only');
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    expect(screen.queryByTestId('new-document')).toBeNull();
    expect(screen.getByText('Creating a document needs the edit right.')).toBeInTheDocument();
  });

  it('offers one New per document type when a category has several, by the type', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories({
        ...TEST_NOTE,
        kinds: [
          { id: 'note', repository: REPOSITORY },
          { id: 'memo', repository: REPOSITORY },
        ],
      }),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await screen.findByTestId('new-document-note')).toHaveAttribute(
      'href',
      '/test-note/note/new',
    );
    expect(screen.getByTestId('new-document-memo')).toHaveTextContent('New Memo');
  });

  describe('the create key N', () => {
    /** @returns the keydown of N, pressed on the page outside any field */
    function pressN(): KeyboardEvent {
      const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
      document.body.dispatchEvent(event);
      return event;
    }

    it('follows New of a category with one document type, which names the key', async () => {
      await useProfile();
      render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
      const link = await screen.findByTestId('new-document');
      const clicks = vi.fn((event: Event) => event.preventDefault());
      link.addEventListener('click', clicks);
      expect(link).toHaveAttribute('aria-keyshortcuts', 'N');
      expect(screen.getByTestId('new-document-keys')).toHaveTextContent('N');
      expect(pressN().defaultPrevented).toBe(true);
      expect(clicks).toHaveBeenCalledTimes(1);
    });

    it('only moves the focus to New for a person who may not create, whose reason stands beside it', async () => {
      await useProfile('read-only');
      render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
      await screen.findByTestId('document-list');
      const act = screen.getByRole('button', { name: 'New document' });
      expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
      pressN();
      await vi.waitFor(() => expect(act).toHaveFocus());
      expect(act).toHaveAccessibleDescription(
        expect.stringContaining('Creating a document needs the edit right.'),
      );
    });

    it('binds no key where a New per document type leaves no single act to take', async () => {
      await useProfile('workshop', 'en', {
        'GET /api/v1/categories': categories({
          ...TEST_NOTE,
          kinds: [
            { id: 'note', repository: REPOSITORY },
            { id: 'memo', repository: REPOSITORY },
          ],
        }),
      });
      render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
      const note = await screen.findByTestId('new-document-note');
      expect(note).not.toHaveAttribute('aria-keyshortcuts');
      expect(pressN().defaultPrevented).toBe(false);
    });
  });

  it('waits for the documents, then says there are none', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/documents/test-notes': {
        repository: REPOSITORY,
        documents: [],
        truncated: false,
      },
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await screen.findByText('No documents yet')).toBeInTheDocument();
    expect(screen.getByText('Create the first one.')).toBeInTheDocument();
  });

  it('tells a reader that nothing has been written yet, without an invitation to create', async () => {
    await useProfile('read-only', 'en', {
      'GET /api/v1/documents/test-notes': {
        repository: REPOSITORY,
        documents: [],
        truncated: false,
      },
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(
      await screen.findByText('Nothing has been written in this category yet.'),
    ).toBeInTheDocument();
  });

  it('says that the filters work on the listed documents only when the list is cut', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/documents/test-notes': {
        repository: REPOSITORY,
        documents: [
          {
            id: N1,
            kind: 'note',
            title: 'One',
            state: 'draft',
            version: 1,
            updatedAt: '2026-11-24T10:05:00Z',
            updatedBy: { pseudonym: NOOR_HADDAD, name: 'Noor Haddad' },
            release: null,
            requested: false,
            address: `/test-note/note/${N1}`,
          },
        ],
        truncated: true,
      },
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(
      await screen.findByText('Only the newest 1 documents are listed. The filters work on these.'),
    ).toBeInTheDocument();
  });

  it('shows a refusal of the list as a notice', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/documents/test-notes': Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached');
  });

  it('lists the readable repositories when another one of the category refuses', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories({
        ...TEST_NOTE,
        kinds: [...TEST_NOTE.kinds, { id: 'memo', repository: 'closed' }],
      }),
      'GET /api/v1/documents/closed': Response.json({ outcome: 'FORBIDDEN' }, { status: 403 }),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    const list = await screen.findByTestId('document-list');
    expect(within(list).getAllByRole('link').length).toBeGreaterThan(0);
    expect(queryAlert()).toBeNull();
  });

  it('shows the readable repositories and the failure when another one cannot be read', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories({
        ...TEST_NOTE,
        kinds: [...TEST_NOTE.kinds, { id: 'memo', repository: 'broken' }],
      }),
      'GET /api/v1/documents/broken': Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached');
    expect(
      within(await screen.findByTestId('document-list')).getAllByRole('link').length,
    ).toBeGreaterThan(0);
  });

  it('lists the documents of the own document types only, also when a repository is shared', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories({
        ...TEST_NOTE,
        kinds: [{ id: 'memo', repository: REPOSITORY }],
      }),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await screen.findByText('No documents yet')).toBeInTheDocument();
  });

  it('reads the list again when the event stream names a document of the category', async () => {
    const kit = await useProfile();
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    const reads = () => kit.requests.filter((r) => r === 'GET /api/v1/documents/test-notes').length;
    expect(reads()).toBe(1);
    kit.emit('document-created', { repository: REPOSITORY, id: 'x', kind: 'note' });
    await vi.waitFor(() => expect(reads()).toBe(2));
    kit.emit('document-created', { repository: 'elsewhere', id: 'x', kind: 'note' });
    kit.emit('status', {});
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(reads()).toBe(2);
  });

  it('names the category in the breadcrumb and drops it with the view', async () => {
    await useProfile();
    const view = render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    expect(get(breadcrumb)).toEqual([{ label: 'Test notes', href: '/test-note' }]);
    view.unmount();
    expect(get(breadcrumb)).toEqual([]);
  });
});

describe('the tags of the documents (AUN-WEB-12)', () => {
  beforeEach(clearAnnouncements);
  afterEach(clearAnnouncements);

  it('keeps its rows while the tag catalogs cannot be read, says so once, and reads them again on request', async () => {
    await useProfile();
    const mend = failTagCatalogs();
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    await walkTagsUnread(mend, {
      rows: () => rows(screen.getByTestId('document-list')).length,
      chip: {
        testId: `document-${N1}-tag-catalogs/company/gip`,
        reference: 'catalogs/company/gip',
        name: 'GIP',
      },
    });
  });

  /**
   * @param id the id of a document
   * @returns the names of the chips of its row, in the order they stand
   */
  const chips = (id: string): string[] =>
    [
      ...within(screen.getByTestId(`document-${id}`))
        .getByRole('list', { name: 'Tags' })
        .querySelectorAll(':scope > li'),
    ].map((item) => item.querySelector('.label__text')?.textContent?.trim() ?? '');

  /** @returns the ids of the rows of the list, in their order */
  const listed = (): string[] =>
    [...rows(screen.getByTestId('document-list'))].map((row) =>
      (row.querySelector('[data-testid^="document-"]')?.getAttribute('data-testid') ?? '').replace(
        /^document-/,
        '',
      ),
    );

  /** Opens the list of the test notes and waits for the tag catalogs. */
  async function openList(): Promise<void> {
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    await screen.findByTestId('filter-tags');
  }

  /** Types into a field of the tag filter and chooses the tag of that name. */
  async function choose(field: 'all' | 'any' | 'none', typed: string, option: RegExp) {
    await fireEvent.input(screen.getByTestId(`filter-tags-${field}`), { target: { value: typed } });
    await fireEvent.click(await screen.findByRole('option', { name: option }));
  }

  /**
   * Answers the list of the test notes as cut at its limit, holding every note but N1, and sends every read with a tag
   * filter to the scenario, whose handler applies the filter to all the notes.
   *
   * @param tagged what answers a read with a tag filter; the scenario by default
   * @returns the kit
   */
  async function useCutList(
    tagged?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  ): Promise<Kit> {
    const first = await useProfile();
    const full = await (
      await first.scenario.fetch(new Request(`http://localhost/api/v1/documents/${REPOSITORY}`))
    ).json();
    const kit = await useProfile('workshop', 'en', {
      [`GET /api/v1/documents/${REPOSITORY}`]: {
        ...full,
        documents: full.documents.filter((entry: { id: string }) => entry.id !== N1),
        truncated: true,
      },
    });
    const inner = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost');
      if (
        url.pathname !== `/api/v1/documents/${REPOSITORY}` ||
        !/tag(All|Any|None)=/.test(url.search)
      )
        return inner(input, init);
      kit.requests.push(`GET ${url.pathname}${url.search}`);
      return tagged ? tagged(input, init) : kit.scenario.fetch(input, init);
    });
    return kit;
  }

  it('shows the tags of a document as chips in the order of the catalogs, a retired one marked', async () => {
    await useProfile();
    await openList();
    await screen.findByTestId(`document-${N1}-tag-catalogs/company/gip`);
    expect(chips(N1)).toEqual(['GIP', 'Key management']);
    expect(chips(N2)).toEqual(['Google', 'Retention', 'Paper archive']);
    expect(screen.getByTestId(`document-${N2}-tag-catalogs/topic/paper-archive`)).toHaveTextContent(
      'Retired',
    );
    expect(screen.getByTestId(`document-${N1}-tag-catalogs/company/gip`)).not.toHaveTextContent(
      'Retired',
    );
    // A note without tags has no list of them.
    expect(
      within(screen.getByTestId(`document-${N3}`)).queryByRole('list', { name: 'Tags' }),
    ).toBeNull();
  });

  it('offers the three lists of the tag filter, all of, any of and none of', async () => {
    await useProfile();
    await openList();
    expect(screen.getByRole('group', { name: 'Filter by tags' })).toBe(
      screen.getByTestId('filter-tags'),
    );
    expect(screen.getByTestId('filter-tags-all')).toHaveAccessibleName('Tagged with all of');
    expect(screen.getByTestId('filter-tags-any')).toHaveAccessibleName('Tagged with any of');
    expect(screen.getByTestId('filter-tags-none')).toHaveAccessibleName('Tagged with none of');
  });

  it('filtered all of catalogs/company/gip shows only the documents tagged catalogs/company/gip, and the announcer says the count', async () => {
    const kit = await useProfile();
    await openList();
    await choose('all', 'gip', /GIP/);
    expect(listed()).toEqual([N1]);
    await vi.waitFor(() => expect(announcements.polite).toEqual(['One document matches.']), {
      timeout: 2000,
    });
    // The list is complete, so the filter works in the browser and asks the server nothing.
    expect(kit.requests.filter((request) => request.includes('tagAll'))).toEqual([]);
  });

  it('keeps the documents with at least one tag of any of, and leaves out those with a tag of none of', async () => {
    await useProfile();
    await openList();
    await choose('any', 'gip', /GIP/);
    await choose('any', 'goo', /Google/);
    expect(listed()).toEqual(expect.arrayContaining([N1, N2]));
    expect(listed()).toHaveLength(2);
    await vi.waitFor(() => expect(announcements.polite).toEqual(['2 documents match.']), {
      timeout: 2000,
    });
    for (const chip of screen.getAllByRole('button', { name: /^Remove / })) {
      await fireEvent.click(chip);
    }
    await choose('none', 'gip', /GIP/);
    expect(listed()).toHaveLength(8);
    expect(listed()).not.toContain(N1);
  });

  it('finds a retired tag: the filter offers it, and the document that still carries it', async () => {
    await useProfile();
    await openList();
    await choose('all', 'paper', /Paper archive/);
    expect(listed()).toEqual([N2]);
  });

  it('says that no document matches a filter no row passes, never an empty category', async () => {
    await useProfile();
    await openList();
    await choose('all', 'gip', /GIP/);
    await choose('none', 'key', /Key management/);
    expect(await screen.findByText('No document matches')).toBeInTheDocument();
    expect(screen.queryByText('No documents yet')).toBeNull();
    await vi.waitFor(
      () =>
        expect(announcements.polite).toEqual([
          'No document matches. Change the filter to see more.',
        ]),
      { timeout: 2000 },
    );
  });

  it('asks the server for the tag filter while the list is cut, and says the count once the answer is in', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let scenario: Kit['scenario'] | null = null;
    const kit = await useCutList(async (input, init) => {
      await gate;
      return (scenario as Kit['scenario']).fetch(input, init);
    });
    scenario = kit.scenario;
    await openList();
    expect(listed()).not.toContain(N1);
    await choose('all', 'gip', /GIP/);
    await vi.waitFor(() =>
      expect(kit.requests).toContain(
        `GET /api/v1/documents/${REPOSITORY}?tagAll=catalogs%2Fcompany%2Fgip`,
      ),
    );
    // The filter rests, but the read for it is still out: no count of the list the filter has left is said.
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(announcements.polite).toEqual([]);
    release();
    // The server finds N1, which the cut list did not hold.
    await vi.waitFor(() => expect(listed()).toEqual([N1]));
    await vi.waitFor(() => expect(announcements.polite).toEqual(['One document matches.']));
    // Without the filter the list is read again as it was.
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    await vi.waitFor(() => expect(listed()).toHaveLength(8));
    expect(listed()).not.toContain(N1);
  });

  it('keeps the filter within reach when the read with it fails, and does not say that nothing matches', async () => {
    await useCutList(async () => new Response('{"outcome":"GIT_UNAVAILABLE"}', { status: 503 }));
    await openList();
    await choose('all', 'gip', /GIP/);
    await screen.findByTestId('reads-failed');
    expect(screen.queryByText('No document matches')).toBeNull();
    // Without the filter the list is read again as it was, and the failure goes with the read that needed it.
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    await vi.waitFor(() => expect(listed()).toHaveLength(8));
    expect(screen.queryByTestId('reads-failed')).toBeNull();
  });

  it('reads a cut list with the filter again when a document changes while the first read for the filter is out', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let scenario: Kit['scenario'] | null = null;
    const kit = await useCutList(async (input, init) => {
      await gate;
      return (scenario as Kit['scenario']).fetch(input, init);
    });
    scenario = kit.scenario;
    await openList();
    await choose('all', 'gip', /GIP/);
    const filtered = () => kit.requests.filter((request) => request.includes('tagAll')).length;
    await vi.waitFor(() => expect(filtered()).toBe(1));
    const unfiltered = () =>
      kit.requests.filter((request) => request === `GET /api/v1/documents/${REPOSITORY}`).length;
    const before = unfiltered();
    kit.emit('document-created', { repository: REPOSITORY, id: 'x', kind: 'note' });
    // The refresh asks for the filter the person has set, never for the whole list that would overtake the read.
    await vi.waitFor(() => expect(filtered()).toBe(2));
    expect(unfiltered()).toBe(before);
    release();
    await vi.waitFor(() => expect(listed()).toEqual([N1]));
  });

  it('drops the read for a filter that is removed before its answer is in, and keeps the list shown', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let scenario: Kit['scenario'] | null = null;
    const kit = await useCutList(async (input, init) => {
      await gate;
      return (scenario as Kit['scenario']).fetch(input, init);
    });
    scenario = kit.scenario;
    await openList();
    await choose('all', 'gip', /GIP/);
    await vi.waitFor(() =>
      expect(kit.requests).toContain(
        `GET /api/v1/documents/${REPOSITORY}?tagAll=catalogs%2Fcompany%2Fgip`,
      ),
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    release();
    await new Promise((resolve) => setTimeout(resolve, 50));
    // No tag is chosen any more: the answer of the filter that was removed never replaces the list.
    expect(listed()).toHaveLength(8);
    expect(listed()).not.toContain(N1);
  });

  it('says the count of the restored list, not that of the filter that was removed, when its read is slow', async () => {
    const kit = await useCutList();
    await openList();
    await choose('all', 'gip', /GIP/);
    await vi.waitFor(() => expect(listed()).toEqual([N1]));
    await vi.waitFor(() => expect(announcements.polite).toEqual(['One document matches.']));
    clearAnnouncements();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const inner = globalThis.fetch;
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === `/api/v1/documents/${REPOSITORY}` && url.search === '') await gate;
      return inner(input, init);
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    // The filter rests while the whole list is still being read: nothing is said of the subset the filter left.
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(announcements.polite).toEqual([]);
    release();
    await vi.waitFor(() => expect(listed()).toHaveLength(8));
    await vi.waitFor(() => expect(announcements.polite).toEqual(['8 documents match.']));
    expect(kit.requests.length).toBeGreaterThan(0);
  });

  it('shows a tag the server refuses at its field and in a notice, never as an empty list', async () => {
    await useCutList(async () =>
      Response.json(
        {
          outcome: 'VALIDATION',
          errors: [{ pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' }],
        },
        { status: 422 },
      ),
    );
    await openList();
    await choose('all', 'gip', /GIP/);
    expect(await screen.findByTestId('filter-tags-refused')).toHaveTextContent(
      'The filter names a tag that this list cannot be filtered by. Remove it from the filter.',
    );
    expect(screen.getByTestId('filter-tags-all')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('filter-tags-any')).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByTestId('document-list')).toBeNull();
    expect(screen.queryByText('No document matches')).toBeNull();
    // The refusal is the one notice: it is no failure of the read.
    expect(screen.getAllByTestId('notice')).toHaveLength(1);
    await vi.waitFor(
      () =>
        expect(announcements.polite).toEqual([
          'The filter names a tag that this list cannot be filtered by. Remove it from the filter.',
        ]),
      { timeout: 2000 },
    );
    // Removing the refused tag lists the documents again.
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    expect(await screen.findByTestId('document-list')).toBeInTheDocument();
    expect(screen.queryByTestId('filter-tags-refused')).toBeNull();
    expect(screen.getByTestId('filter-tags-all')).not.toHaveAttribute('aria-invalid');
  });

  it('keeps the documents when the list cannot be read after a refused tag was removed', async () => {
    await useCutList(async () =>
      Response.json(
        {
          outcome: 'VALIDATION',
          errors: [{ pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' }],
        },
        { status: 422 },
      ),
    );
    await openList();
    await choose('all', 'gip', /GIP/);
    await screen.findByTestId('filter-tags-refused');
    vi.spyOn(apiClient, 'listDocuments').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    await screen.findByTestId('reads-failed');
    // The refused filter replaced nothing: the documents shown are those read without a filter.
    expect(listed()).toHaveLength(8);
  });

  it('gives up the documents of a repository that is refused beside a refused tag', async () => {
    await useCutList();
    vi.spyOn(apiClient, 'listCategories').mockResolvedValue({
      categories: [
        {
          id: 'test-note',
          generic: true,
          kinds: [
            { id: 'note', repository: REPOSITORY },
            { id: 'minutes', repository: 'meeting-minutes' },
          ],
        },
      ],
    } as never);
    const answered = apiClient.listDocuments.bind(apiClient);
    const list = vi
      .spyOn(apiClient, 'listDocuments')
      .mockImplementation((repository, ...rest) =>
        repository === REPOSITORY
          ? answered(repository, ...rest)
          : Promise.resolve({ repository, documents: [], truncated: false } as never),
      );
    await openList();
    // The right to the notes goes while the other repository refuses the tag of the filter.
    list.mockImplementation((repository) =>
      Promise.reject(
        repository === REPOSITORY
          ? new ApiError('FORBIDDEN', 403)
          : new ApiError('VALIDATION', 422, [
              { pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' },
            ]),
      ),
    );
    await choose('all', 'gip', /GIP/);
    await screen.findByTestId('filter-tags-refused');
    list.mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    await fireEvent.click(screen.getByRole('button', { name: 'Remove GIP' }));
    await screen.findByTestId('reads-failed');
    expect(screen.queryByTestId('document-list')).toBeNull();
  });

  it('known gap: when the tag catalogs cannot be read, shows the tags as references, offers no tag filter and says nothing of it', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/catalogs/company': Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    });
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    // The references as the server listed them: without the catalogs there is no declared order either.
    await vi.waitFor(() =>
      expect(chips(N1)).toEqual(['catalogs/topic/key-management', 'catalogs/company/gip']),
    );
    expect(screen.queryByTestId('filter-tags')).toBeNull();
    // Nothing tells the person why the tags stand as references and the filter is missing.
    expect(queryAlert()).toBeNull();
  });

  it('calls a tag Tag in German, at the chips and at the filter', async () => {
    await useProfile('workshop', 'de');
    await openList();
    expect(screen.getByRole('group', { name: 'Nach Tags filtern' })).toBeInTheDocument();
    expect(screen.getByTestId('filter-tags-all')).toHaveAccessibleName('Mit allen diesen Tags');
    expect(screen.getByTestId('filter-tags-any')).toHaveAccessibleName('Mit einem dieser Tags');
    expect(screen.getByTestId('filter-tags-none')).toHaveAccessibleName('Ohne diese Tags');
    await screen.findByTestId(`document-${N1}-tag-catalogs/company/gip`);
    expect(
      within(screen.getByTestId(`document-${N1}`)).getByRole('list', { name: 'Tags' }),
    ).toBeInTheDocument();
  });
});

describe('addresses that are no address of the lens', () => {
  it('shows the not-found view for a category that is not generic and for one the server does not list', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories(TEST_NOTE, {
        id: 'delivered',
        generic: false,
        kinds: [],
      }),
    });
    const first = render(DocumentsView, {
      route: 'categories.category',
      params: { category: 'delivered' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    // An address that leads nowhere has no chain: the crumb does not stay at "Loading…".
    expect(get(breadcrumb)).toEqual([]);
    // The shell is told, so that the title and the rail answer as for an unknown address; a view that is gone tells nothing.
    expect(get(unseenElement)).toBe('delivered');
    first.unmount();
    expect(get(unseenElement)).toBeNull();
    render(DocumentsView, {
      route: 'categories.category',
      params: { category: 'nothing-like-it' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(unseenElement)).toBe('nothing-like-it');
  });

  it('shows the not-found view for a document the category does not hold', async () => {
    await useProfile('workshop', 'en', {
      [`GET /api/v1/documents/${REPOSITORY}/01JZ00000000000000000000XX`]: Response.json(
        { outcome: 'NOT_FOUND' },
        { status: 404 },
      ),
    });
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: '01JZ00000000000000000000XX' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('shows the not-found view for a document of another type than the one the address names', async () => {
    const kit = await useProfile();
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'memo', document: N6 },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(kit.requests).toContain(`GET /api/v1/documents/${REPOSITORY}/${N6}`);
    expect(screen.queryByTestId('document-sheet')).toBeNull();
  });

  it('shows the not-found view for a revision that does not exist, and for one of a wrong shape', async () => {
    await useProfile();
    const unknown = render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N6 },
      query: { at: 'deadbee' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    unknown.unmount();
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N6 },
      query: { at: 'zzz' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('shows the not-found view for a new document of a type the category does not have', async () => {
    await useProfile();
    render(DocumentsView, {
      route: 'categories.new',
      params: { category: 'test-note', type: 'unknown' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });
});

describe('a switched-off category that still holds documents', () => {
  const OFF = { categories: [{ ...TEST_NOTE, enabled: false }] };

  it('stays readable and offers nothing to create, and neither lens counts it', async () => {
    await useProfile('workshop', 'en', { 'GET /api/v1/categories': OFF });
    const onnavigate = vi.fn();
    render(DocumentsView, { ...CATEGORY, onnavigate });
    expect(await screen.findByTestId('document-list')).toBeInTheDocument();
    expect(screen.queryByTestId('document-new')).toBeNull();
    expect(screen.queryByTestId('category-list')).toBeNull();
  });

  it('does not offer the lens a list of it, and does not open it on its own', async () => {
    await useProfile('workshop', 'en', { 'GET /api/v1/categories': OFF });
    const onnavigate = vi.fn();
    render(DocumentsView, { route: 'categories', params: {}, onnavigate });
    expect(await screen.findByText('No document categories')).toBeInTheDocument();
    expect(onnavigate).not.toHaveBeenCalled();
  });

  it('has no new document', async () => {
    await useProfile('workshop', 'en', { 'GET /api/v1/categories': OFF });
    const named = render(DocumentsView, {
      route: 'categories.new',
      params: { category: 'test-note', type: 'note' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    named.unmount();
    // The address without a document type has none either.
    render(DocumentsView, {
      route: 'categories.choose',
      params: { category: 'test-note' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('shows its document as read-only, with the reason', async () => {
    await useProfile('workshop', 'en', { 'GET /api/v1/categories': OFF });
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('document-sheet')).toBeInTheDocument();
    expect(screen.getByText('This category is switched off')).toBeInTheDocument();
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'This category is switched off. Its documents can be read only.',
    );
    expect(screen.queryByTestId('save-everyone')).toBeNull();
    expect(screen.queryByTestId('transition-bar')).toBeNull();
    expect(within(screen.getByTestId('document-form')).queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.getByTestId('document-form')).toHaveTextContent('Retention schedule');
  });
});

describe('the document of an address', () => {
  it('says the id of a document whose read failed, once, and the id of the next one, also while the failure of the schema keeps the notice', async () => {
    clearAnnouncements();
    await useProfile();
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    vi.spyOn(apiClient, 'getCategorySchema').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    const view = render(DocumentsView, {
      ...CATEGORY,
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('document-list');
    await view.rerender({
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
    });
    await vi.waitFor(() => expect(announcements.polite).toEqual([`Document ${N2} opened`]));
    await view.rerender({
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N6 },
    });
    await vi.waitFor(() => expect(announcements.polite).toEqual([`Document ${N6} opened`]));
    clearAnnouncements();
  });

  it('says the failed read of each document the person chooses, also when the one before failed the same way', async () => {
    clearAnnouncements();
    await useProfile();
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        `The document “${N2}” could not be read.`,
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
    await view.rerender({ params: { category: 'test-note', type: 'note', document: N6 } });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        `The document “${N6}” could not be read.`,
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
  });

  it('opens its sheet beside the list, names it in the breadcrumb and selects its row', async () => {
    await useProfile();
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('document-sheet')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(get(breadcrumb).map((entry) => entry.label)).toEqual([
        'Test notes',
        'Retention schedule for audit evidence',
      ]),
    );
  });

  it('shows a refusal of the read as a notice', async () => {
    await useProfile('workshop', 'en', {
      [`GET /api/v1/documents/${REPOSITORY}/${N2}`]: Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    });
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached');
  });

  it('reads the schema again for nothing: once per category', async () => {
    const kit = await useProfile();
    render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('document-sheet');
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/categories/test-note/schema'),
    ).toHaveLength(1);
  });
});

describe('moving between addresses without leaving the lens', () => {
  it('reads the schema of the category it moved to, never keeping the one of the last', async () => {
    const first = await useProfile();
    const schema = await (
      await first.scenario.fetch(new Request('http://localhost/api/v1/categories/test-note/schema'))
    ).json();
    const kit = await useProfile('workshop', 'en', {
      'GET /api/v1/categories': categories(TEST_NOTE, { ...TEST_NOTE, id: 'other-note' }),
      'GET /api/v1/categories/other-note/schema': { ...schema, category: 'other-note' },
    });
    const view = render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('document-sheet');
    await view.rerender({
      route: 'categories.document',
      params: { category: 'other-note', type: 'note', document: N2 },
    });
    await vi.waitFor(() =>
      expect(kit.requests).toContain('GET /api/v1/categories/other-note/schema'),
    );
    expect(await screen.findByTestId('document-sheet')).toBeInTheDocument();
  });

  it('announces a chosen document by its title once it is read, never as "Loading…"', async () => {
    clearAnnouncements();
    await useProfile();
    const view = render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    await screen.findByTestId('document-list');
    // Every text written into the polite region: read several times within the pause of the announcer, so none is missed.
    const said: string[] = [];
    let last = '';
    const read = () => {
      const now = announcements.polite.join('\n');
      if (now === last) return;
      last = now;
      said.push(...announcements.polite);
    };
    const timer = setInterval(read, ANNOUNCE_DELAY_MS / 10);
    await view.rerender({
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
    });
    const sheet = await screen.findByTestId('document-sheet');
    const title = within(sheet).getByRole('heading', { level: 1 }).textContent;
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 3));
    clearInterval(timer);
    // Once more: on a loaded machine the timers of the whole pause can come due together.
    read();
    clearAnnouncements();
    expect(title).not.toBe('');
    expect(said).toEqual([`Document ${title} opened`]);
  });

  describe('a choice of an earlier state (UA-002)', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    const DOCUMENT = {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N6 },
    } as const;

    /** @returns the heading of the drawn sheet */
    const heading = () =>
      within(screen.getByTestId('document-sheet')).getByRole('heading', { level: 1 });

    it('draws the sheet of the chosen state only, whose heading takes the focus, there and back', async () => {
      await useProfile();
      const onnavigate = vi.fn();
      const view = render(DocumentsView, { ...DOCUMENT, query: {}, onnavigate });
      await screen.findByTestId('document-sheet');
      await fireEvent.change(await screen.findByTestId('revision-select'), {
        target: { value: 'v1' },
      });
      expect(onnavigate).toHaveBeenLastCalledWith(`/test-note/note/${N6}?at=v1`, {
        keepFocus: true,
      });
      // The router moves to the address: the document of the current state is never drawn under it.
      await view.rerender({ query: { at: 'v1' } });
      const stale = screen.queryByTestId('document-sheet');
      if (stale) expect(within(stale).getByTestId('revision-notice')).toBeInTheDocument();
      await vi.waitFor(() => expect(screen.getByTestId('revision-notice')).toBeInTheDocument());
      await vi.waitFor(() => expect(heading()).toHaveFocus());
      await vi.waitFor(() =>
        expect(announcements.polite).toEqual([
          expect.stringMatching(/^Showing the document as it was: .+\.$/),
        ]),
      );

      clearAnnouncements();
      await fireEvent.change(screen.getByTestId('revision-select'), { target: { value: '' } });
      expect(onnavigate).toHaveBeenLastCalledWith(`/test-note/note/${N6}`, {
        keepFocus: true,
      });
      await view.rerender({ query: {} });
      const earlier = screen.queryByTestId('document-sheet');
      if (earlier) expect(within(earlier).queryByTestId('revision-notice')).toBeNull();
      await vi.waitFor(() => expect(screen.getByTestId('document-sheet')).toBeInTheDocument());
      await vi.waitFor(() => expect(heading()).toHaveFocus());
      await vi.waitFor(() =>
        expect(announcements.polite).toEqual(['Showing the current state of the document.']),
      );
    });
  });

  it('drops the failure of a document read when the address moves to the list', async () => {
    await useProfile('workshop', 'en', {
      [`GET /api/v1/documents/${REPOSITORY}/${N2}`]: Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    });
    const view = render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached');
    await view.rerender({ ...CATEGORY });
    await vi.waitFor(() => expect(queryAlert()).toBeNull());
  });
});

describe('the failure of the schema', () => {
  it('does not stay over the list when the address moves away from the document', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/categories/test-note/schema': Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    });
    const view = render(DocumentsView, {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N2 },
      onnavigate: vi.fn(),
    });
    expect(await findAlert()).toHaveTextContent('The Git server cannot be reached');
    await view.rerender({ ...CATEGORY });
    await vi.waitFor(() => expect(queryAlert()).toBeNull());
  });
});

describe('in German', () => {
  it('shows the list, its filters and its marks with the German texts', async () => {
    await useProfile('workshop', 'de');
    render(DocumentsView, { ...CATEGORY, onnavigate: vi.fn() });
    expect(await screen.findByTestId('document-list')).toBeInTheDocument();
    expect(screen.getByText('9 Dokumente')).toBeInTheDocument();
    expect(screen.getByText('Testnotizen')).toBeInTheDocument();
    expect(screen.getByTestId('new-document')).toHaveTextContent('Neues Dokument');
    expect(screen.getByLabelText('Nach Titel filtern')).toBeInTheDocument();
    expect(screen.getAllByText('Freigabe angefragt')).toHaveLength(2);
    expect(screen.getByTestId(`document-${N1}`)).toHaveTextContent('Version 1');
    expect(screen.getByTestId(`document-${N1}`)).toHaveTextContent('Geändert am');
    expect(screen.getByTestId(`document-${N1}`)).toHaveTextContent('Freigegeben');
  });
});
