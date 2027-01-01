import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConflictField, DocumentTransition, Revision, RevisionAt } from '../../api/types';
import { forgetDeclaredCatalogs } from '../../catalogs/catalogs';
import { fieldLabels } from '../../choices/choices';
import { messagesStore } from '../../i18n';
import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { mockMessages } from '../../test/scenarioFetch';
import CategoryListColumn from './CategoryListColumn.svelte';
import ConflictPanel from './ConflictPanel.svelte';
import DiffRecord from './DiffRecord.svelte';
import DocumentListColumn from './DocumentListColumn.svelte';
import type { ReleaseChange, ReleaseGroup } from './ReleaseFlow.svelte';
import RevisionPicker from './RevisionPicker.svelte';
import TransitionBar from './TransitionBar.svelte';
import { resetKit, useProfile } from './testkit';
import { JORDAN_WEBER } from '../../test/personIds';

/**
 * The parts of the documents lens on their own, with the category's own texts of the scenario mock behind the catalogue.
 */
beforeEach(() => messagesStore.set(mockMessages('en')));

afterEach(resetKit);

const SUBMIT: DocumentTransition = {
  id: 'test-note.submit',
  to: 'in-review',
  right: 'edit',
  stepUp: false,
};
const RELEASE: DocumentTransition = {
  id: 'test-note.release',
  to: 'released',
  right: 'approve',
  stepUp: true,
  release: true,
};

const bar = (props: Partial<Parameters<typeof render<typeof TransitionBar>>[1]> = {}) => ({
  category: 'test-note',
  transitions: [SUBMIT],
  rights: ['read', 'edit', 'approve'] as ('read' | 'edit' | 'approve')[],
  releaseHref: '/test-note/note/X/release',
  busy: null,
  primary: true,
  askSave: null,
  missing: [],
  onact: vi.fn(),
  onsavefirst: vi.fn(),
  ongo: vi.fn(),
  onback: vi.fn(),
  ...props,
});

describe('TransitionBar', () => {
  it('shows nothing when there is nothing to do', () => {
    render(TransitionBar, bar({ transitions: [] }));
    expect(screen.queryByTestId('transition-bar')).toBeNull();
  });

  it('names a step with the category text and tells the act when it is pressed', async () => {
    const props = bar();
    render(TransitionBar, props);
    const act = screen.getByTestId('transition-test-note.submit');
    expect(act).toHaveTextContent('Submit for review');
    await fireEvent.click(act);
    expect(props.onact).toHaveBeenCalledWith(SUBMIT);
  });

  it('reads "Release" for the release and opens its address; without the right it says why', () => {
    const { unmount } = render(TransitionBar, bar({ transitions: [RELEASE] }));
    expect(screen.getByTestId('transition-test-note.release')).toHaveAttribute(
      'href',
      '/test-note/note/X/release',
    );
    expect(screen.getByTestId('transition-test-note.release')).toHaveTextContent('Release');
    unmount();
    render(TransitionBar, bar({ transitions: [RELEASE], rights: ['read'] }));
    expect(screen.getByTestId('transition-test-note.release')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByText('This step needs the approve right.')).toBeInTheDocument();
  });

  it('shows the running step as busy and gives the primary look to one act only', () => {
    render(TransitionBar, bar({ busy: 'test-note.submit', primary: false }));
    expect(screen.getByTestId('transition-test-note.submit')).toHaveAttribute('data-busy', 'true');
    expect(screen.getByTestId('transition-test-note.submit')).toHaveClass('btn--secondary');
  });

  it('asks to save first with the act of the step in the button', async () => {
    const props = bar({ askSave: SUBMIT });
    render(TransitionBar, props);
    expect(screen.getByText('Save your changes first')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('save-first'));
    expect(props.onsavefirst).toHaveBeenCalled();
    expect(screen.getByTestId('save-first')).toHaveTextContent(
      'Save for everyone, then Submit for review',
    );
  });

  it('leaves the save-first act the one primary act while it asks (UA-058)', () => {
    render(TransitionBar, bar({ askSave: SUBMIT, primary: true, transitions: [SUBMIT, RELEASE] }));
    const barEl = screen.getByTestId('transition-bar');
    const primaries = barEl.querySelectorAll('.btn--primary, .link--primary');
    expect(primaries).toHaveLength(1);
    expect(primaries[0]).toBe(screen.getByTestId('save-first'));
    expect(screen.getByTestId('transition-test-note.submit')).toHaveClass('btn--secondary');
    expect(screen.getByTestId('transition-test-note.release')).toHaveClass('link--secondary');
  });

  it('draws the release as one control with one stamp, open or held back (UA-060)', () => {
    const stamps = () =>
      [...screen.getByTestId('transition-test-note.release').querySelectorAll('.ui-icon')].map(
        (icon) => icon.getAttribute('data-icon'),
      );
    const { unmount } = render(TransitionBar, bar({ transitions: [RELEASE] }));
    expect(screen.getByTestId('transition-test-note.release').tagName).toBe('A');
    expect(stamps()).toEqual(['act.stamp']);
    unmount();
    render(TransitionBar, bar({ transitions: [RELEASE], rights: ['read'] }));
    expect(stamps()).toEqual(['act.stamp']);
  });

  it('lists the missing fields with a way to each, and a way back to editing', async () => {
    const props = bar({
      missing: [
        { pointer: '/noted', label: 'Noted at' },
        { pointer: '/status', label: 'Status' },
      ],
    });
    render(TransitionBar, props);
    const list = screen.getByTestId('missing-fields');
    await fireEvent.click(within(list).getByRole('button', { name: 'Go to Status' }));
    expect(props.ongo).toHaveBeenCalledWith('/status');
    await fireEvent.click(screen.getByTestId('back-to-editing'));
    expect(props.onback).toHaveBeenCalled();
  });
});

describe('ConflictPanel', () => {
  const by = { pseudonym: JORDAN_WEBER, name: 'Jordan Weber' };
  const conflicts: Record<string, ConflictField> = {
    '/status': { pointer: '/status', own: 'agreed', other: 'dropped', by },
    '/pinned': { pointer: '/pinned', own: true, other: false, by },
    '/actions': { pointer: '/actions', own: [{}], other: null, by },
  };

  it('shows nothing without a conflict', () => {
    render(ConflictPanel, {
      conflicts: {},
      category: 'test-note',
      kind: 'note',
      locked: false,
      onresolve: vi.fn(),
    });
    expect(screen.queryByTestId('conflict-panel')).toBeNull();
  });

  it('shows each field with both versions in words, and decides per field', async () => {
    const onresolve = vi.fn();
    render(ConflictPanel, {
      conflicts,
      category: 'test-note',
      kind: 'note',
      locked: false,
      onresolve,
    });
    expect(screen.getByTestId('conflict-/status')).toHaveTextContent('Agreed');
    expect(screen.getByTestId('conflict-/status')).toHaveTextContent('Dropped');
    expect(screen.getByTestId('conflict-/pinned')).toHaveTextContent('Yes');
    expect(screen.getByTestId('conflict-/pinned')).toHaveTextContent('No');
    expect(screen.getByTestId('conflict-/actions')).toHaveTextContent('one entry');
    expect(screen.getByTestId('conflict-/actions')).toHaveTextContent('No value');
    await fireEvent.click(screen.getByTestId('keep-own-/status'));
    await fireEvent.click(screen.getByTestId('take-other-/pinned'));
    expect(onresolve).toHaveBeenNthCalledWith(1, '/status', 'own');
    expect(onresolve).toHaveBeenNthCalledWith(2, '/pinned', 'other');
  });

  it('reads both versions of a kept enum by the label the server serves for the value', () => {
    render(ConflictPanel, {
      conflicts: { '/status': conflicts['/status'] },
      category: 'test-note',
      kind: 'note',
      labels: fieldLabels(
        { labels: { 'note.status': [{ id: 'agreed', name: { en: 'Agreed by all' } }] } },
        'note',
      ),
      locked: false,
      onresolve: vi.fn(),
    });
    const field = screen.getByTestId('conflict-/status');
    expect(field).toHaveTextContent('Agreed by all');
    // The server names no label for the other value: the text of the category's messages stays.
    expect(field).toHaveTextContent('Dropped');
  });

  it('names each field in conflict with a heading of level 2, under the title of the sheet (UA-100)', () => {
    render(ConflictPanel, {
      conflicts,
      category: 'test-note',
      kind: 'note',
      locked: false,
      onresolve: vi.fn(),
    });
    for (const pointer of Object.keys(conflicts)) {
      const field = within(screen.getByTestId(`conflict-${pointer}`)).getByRole('heading');
      expect(field.tagName).toBe('H2');
    }
    expect(screen.getByRole('heading', { level: 2, name: 'Status' })).toBeInTheDocument();
  });

  describe('a tag field in conflict (AUN-WEB-12)', () => {
    // The declared catalogs are read once per session: each test reads its own.
    beforeEach(forgetDeclaredCatalogs);
    afterEach(forgetDeclaredCatalogs);

    /** A schema with a field of several tags, a field of one tag and a text. */
    const schema = {
      type: 'object',
      properties: {
        tags: {
          type: 'array',
          items: { type: 'string', format: 'gdr-tag', 'x-catalog': 'topic' },
        },
        company: { type: 'string', format: 'gdr-tag', 'x-catalog': 'company' },
        title: { type: 'string' },
      },
    };

    it('reads no catalog while no tag field is in conflict, and reads them once one is', async () => {
      const kit = await useProfile('workshop', 'en');
      const catalogReads = () =>
        kit.requests.filter((request) => request.startsWith('GET /api/v1/catalogs'));
      const props = {
        category: 'test-note',
        kind: 'note',
        schema,
        locked: false,
        onresolve: vi.fn(),
      };
      const view = render(ConflictPanel, { ...props, conflicts: {} });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(catalogReads()).toEqual([]);
      // A conflict of a text alone needs no catalog either.
      await view.rerender({
        ...props,
        conflicts: { '/title': { pointer: '/title', own: 'One', other: 'Two', by } },
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(catalogReads()).toEqual([]);
      await view.rerender({
        ...props,
        conflicts: {
          '/company': { pointer: '/company', own: 'catalogs/company/gip', other: null, by },
        },
      });
      expect(
        await within(screen.getByTestId('conflict-own-/company')).findByText('GIP'),
      ).toBeInTheDocument();
      expect(catalogReads()).not.toEqual([]);
    });

    it('shows the tags of both sides by their names, a retired one marked, and no tag as its reference', async () => {
      await useProfile('workshop', 'en');
      render(ConflictPanel, {
        conflicts: {
          '/tags': {
            pointer: '/tags',
            own: ['catalogs/topic/paper-archive', 'catalogs/topic/retention'],
            other: ['catalogs/topic/key-management'],
            by,
          },
          '/company': { pointer: '/company', own: 'catalogs/company/gip', other: null, by },
        },
        category: 'test-note',
        kind: 'note',
        schema,
        locked: false,
        onresolve: vi.fn(),
      });
      const own = screen.getByTestId('conflict-own-/tags');
      const other = screen.getByTestId('conflict-other-/tags');
      // The names arrive with the tag catalogs; the chips stand in the order of the catalog, not of the value.
      expect(await within(own).findByText('Retention')).toBeInTheDocument();
      const chips = within(own).getAllByRole('listitem');
      expect(chips).toHaveLength(2);
      expect(chips[0]).toHaveTextContent(/^Retention/);
      expect(chips[0]).not.toHaveTextContent('Retired');
      expect(chips[1]).toHaveTextContent(/^Paper archive.*Retired$/);
      expect(within(own).getByRole('list', { name: 'Your version' })).toBeInTheDocument();
      expect(within(other).getByText('Key management')).toBeInTheDocument();
      expect(within(other).queryByText('Retired')).toBeNull();
      expect(
        within(other).getByRole('list', { name: 'Version of Jordan Weber' }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('conflict-/tags')).not.toHaveTextContent('catalogs/topic/');
      // A field of one tag reads the same way, and a side without a tag says so.
      expect(
        await within(screen.getByTestId('conflict-own-/company')).findByText('GIP'),
      ).toBeInTheDocument();
      expect(screen.getByTestId('conflict-other-/company')).toHaveTextContent('No value');
      expect(screen.getByTestId('conflict-/company')).not.toHaveTextContent('catalogs/company/');
    });

    it('reads a text that looks like a tag as the text it is', async () => {
      await useProfile('workshop', 'en');
      render(ConflictPanel, {
        conflicts: {
          '/title': { pointer: '/title', own: 'catalogs/topic/retention', other: 'Plan', by },
        },
        category: 'test-note',
        kind: 'note',
        schema,
        locked: false,
        onresolve: vi.fn(),
      });
      expect(screen.getByTestId('conflict-own-/title')).toHaveTextContent(
        'catalogs/topic/retention',
      );
      expect(within(screen.getByTestId('conflict-/title')).queryByRole('list')).toBeNull();
    });

    it('shows a tag as its reference while the tag catalogs cannot be read', async () => {
      await useProfile('workshop', 'en', {
        'GET /api/v1/catalogs': new Response(JSON.stringify({ outcome: 'GIT_UNAVAILABLE' }), {
          status: 503,
        }),
      });
      render(ConflictPanel, {
        conflicts: {
          '/tags': { pointer: '/tags', own: ['catalogs/topic/retention'], other: [], by },
        },
        category: 'test-note',
        kind: 'note',
        schema,
        locked: false,
        onresolve: vi.fn(),
      });
      expect(await screen.findByTestId('conflict-own-/tags')).toHaveTextContent(
        'catalogs/topic/retention',
      );
      expect(screen.getByTestId('conflict-other-/tags')).toHaveTextContent('No value');
    });
  });

  it('tells two lists of the same size apart by the ids inside their rows', () => {
    const row = (issue: string) => ({ id: 'M-01', attributes: { issues: [issue] } });
    render(ConflictPanel, {
      conflicts: {
        '/mitigations': {
          pointer: '/mitigations',
          own: [row('A-1')],
          other: [row('B-2')],
          by,
        },
      },
      category: 'test-note',
      kind: 'note',
      locked: false,
      onresolve: vi.fn(),
    });
    const panel = screen.getByTestId('conflict-/mitigations');
    expect(panel).toHaveTextContent('A-1');
    expect(panel).toHaveTextContent('B-2');
  });

  it('moves the focus on to the next field to decide, and to the sheet after the last', async () => {
    const ondecided = vi.fn();
    let current = { ...conflicts };
    const view = render(ConflictPanel, {
      conflicts: current,
      category: 'test-note',
      kind: 'note',
      locked: false,
      onresolve: (pointer: string) => {
        const { [pointer]: _decided, ...rest } = current;
        current = rest;
        void view.rerender({ conflicts: current });
      },
      ondecided,
    });
    await fireEvent.click(screen.getByTestId('keep-own-/status'));
    await vi.waitFor(() => expect(screen.getByTestId('keep-own-/pinned')).toHaveFocus());
    await fireEvent.click(screen.getByTestId('keep-own-/pinned'));
    await vi.waitFor(() => expect(screen.getByTestId('keep-own-/actions')).toHaveFocus());
    await fireEvent.click(screen.getByTestId('keep-own-/actions'));
    await vi.waitFor(() => expect(ondecided).toHaveBeenCalledOnce());
  });

  it('decides nothing while the sheet cannot be edited, and says so', async () => {
    const onresolve = vi.fn();
    render(ConflictPanel, {
      conflicts,
      category: 'test-note',
      kind: 'note',
      locked: true,
      onresolve,
    });
    await fireEvent.click(screen.getByTestId('keep-own-/status'));
    expect(onresolve).not.toHaveBeenCalled();
    expect(screen.getAllByText('Nothing can be decided now.')).toHaveLength(6);
  });
});

describe('the columns', () => {
  it('waits for the categories and the documents', () => {
    const categories = render(CategoryListColumn, { categories: null, selected: null });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    categories.unmount();
    render(DocumentListColumn, {
      category: {
        id: 'test-note',
        generic: true,
        kinds: [{ id: 'note', repository: 'test-notes' }],
      },
      documents: null,
      selected: null,
    });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('names a category by its own text and its document types', () => {
    render(CategoryListColumn, {
      categories: [
        { id: 'test-note', generic: true, kinds: [{ id: 'note', repository: 'test-notes' }] },
      ],
      selected: 'test-note',
    });
    expect(screen.getByTestId('category-test-note')).toHaveTextContent('Test notes');
  });
});

describe('the filters of the list column', () => {
  const NOTE_CATEGORY = {
    id: 'test-note',
    generic: true,
    kinds: [{ id: 'note', repository: 'test-notes' }],
  };
  const ONE = [
    {
      id: 'N1',
      kind: 'note',
      title: 'A note',
      state: 'draft' as const,
      version: 1,
      updatedAt: '2026-11-26T08:00:00Z',
      updatedBy: { pseudonym: 'p-1', name: 'Alex Example' },
      release: null,
      address: '/test-note/note/N1',
      requested: false,
    },
  ];

  afterEach(() => vi.unstubAllGlobals());

  it('stand open where the list is the page and there is room', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    render(DocumentListColumn, {
      category: NOTE_CATEGORY,
      documents: ONE,
      selected: null,
      object: true,
    });
    expect(screen.getByTestId('document-filters')).toHaveAttribute('open');
  });

  it('stand folded on a phone, so the documents come first', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(DocumentListColumn, {
      category: NOTE_CATEGORY,
      documents: ONE,
      selected: null,
      object: true,
    });
    expect(screen.getByTestId('document-filters')).not.toHaveAttribute('open');
  });
});

describe('RevisionPicker', () => {
  const by = { pseudonym: 'p', name: 'Noor Haddad' };
  const revisions: Revision[] = [
    {
      ref: 'v1',
      commit: 'c0ffee1',
      kind: 'release',
      tag: 'notes/X/v1',
      version: 1,
      at: '2026-11-05T09:40:00Z',
      by,
    },
  ];
  const reading: RevisionAt = {
    ref: 'v1',
    kind: 'release',
    commit: 'c0ffee1',
    tag: 'notes/X/v1',
    at: '2026-11-05T09:40:00Z',
    by,
  };

  it('shows nothing while the revisions are loading', () => {
    render(RevisionPicker, {
      category: 'test-note',
      type: 'note',
      document: 'X',
      revisions: null,
      reading: null,
      onnavigate: vi.fn(),
    });
    expect(screen.queryByTestId('revision-select')).toBeNull();
  });

  it('says when they could not be listed', () => {
    render(RevisionPicker, {
      category: 'test-note',
      type: 'note',
      document: 'X',
      revisions: null,
      failed: true,
      reading: null,
      onnavigate: vi.fn(),
    });
    expect(screen.getByText('The earlier states could not be listed.')).toBeInTheDocument();
  });

  it('opens a revision and goes back to the current state', async () => {
    const onnavigate = vi.fn();
    render(RevisionPicker, {
      category: 'test-note',
      type: 'note',
      document: 'X',
      revisions,
      reading,
      onnavigate,
    });
    const select = screen.getByTestId('revision-select');
    expect(select).toHaveValue('v1');
    await fireEvent.change(select, { target: { value: '' } });
    expect(onnavigate).toHaveBeenCalledWith('/test-note/note/X');
    // The link back is the sheet's notice's, said once on the screen (UA-069): the picker draws no second one.
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByText('Back to the current state')).toBeNull();
  });

  it('opens the address only, without a second argument, when the focus is not to be kept', async () => {
    const onnavigate = vi.fn();
    render(RevisionPicker, {
      category: 'test-note',
      type: 'note',
      document: 'X',
      revisions,
      reading: null,
      onnavigate,
    });
    await fireEvent.change(screen.getByTestId('revision-select'), { target: { value: 'v1' } });
    // The lenses that do not opt in (ISMS) call with the address alone.
    expect(onnavigate).toHaveBeenCalledTimes(1);
    expect(onnavigate.mock.calls[0]).toEqual(['/test-note/note/X?at=v1']);
  });

  it('asks the navigation to keep the focus when keepFocus is set, there and back', async () => {
    const onnavigate = vi.fn();
    render(RevisionPicker, {
      category: 'test-note',
      type: 'note',
      document: 'X',
      revisions,
      reading,
      onnavigate,
      keepFocus: true,
    });
    const select = screen.getByTestId('revision-select');
    await fireEvent.change(select, { target: { value: '' } });
    expect(onnavigate).toHaveBeenLastCalledWith('/test-note/note/X', { keepFocus: true });
    await fireEvent.change(select, { target: { value: 'v1' } });
    expect(onnavigate).toHaveBeenLastCalledWith('/test-note/note/X?at=v1', {
      keepFocus: true,
    });
  });

  describe('the focus after a choice (UA-002)', () => {
    const frames: HTMLElement[] = [];

    /** @returns the place of a picker inside a sheet frame with its heading, as the sheet draws it */
    function sheetFrame(): HTMLElement {
      const frame = document.createElement('section');
      frame.className = 'sheet-frame';
      const heading = document.createElement('h1');
      heading.textContent = 'Note X';
      const place = document.createElement('div');
      frame.append(heading, place);
      document.body.append(frame);
      frames.push(frame);
      return place;
    }

    const headingOf = (place: HTMLElement) =>
      place.closest('.sheet-frame')!.querySelector('h1') as HTMLElement;

    /** Chooses in a picker of the current state, then draws the sheet the choice leads to. */
    async function choose(value: string, shown: RevisionAt | null): Promise<HTMLElement> {
      const before = render(RevisionPicker, {
        target: sheetFrame(),
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading: null,
          onnavigate: vi.fn(),
        },
      });
      await fireEvent.change(screen.getByTestId('revision-select'), { target: { value } });
      before.unmount();
      const place = sheetFrame();
      render(RevisionPicker, {
        target: place,
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading: shown,
          onnavigate: vi.fn(),
        },
      });
      return place;
    }

    beforeEach(() => {
      // A choice that an earlier test made and never saw drawn is dropped by the next picker that is drawn.
      render(RevisionPicker, {
        category: 'test-note',
        type: 'note',
        document: 'X',
        revisions,
        reading,
        onnavigate: vi.fn(),
      }).unmount();
      clearAnnouncements();
    });

    afterEach(() => {
      clearAnnouncements();
      for (const frame of frames.splice(0)) frame.remove();
    });

    it('gives the heading of the sheet of the chosen revision the focus and says which one is shown', async () => {
      const place = await choose('v1', reading);
      await vi.waitFor(() => expect(headingOf(place)).toHaveFocus());
      await vi.waitFor(() =>
        expect(announcements.polite).toEqual([
          expect.stringMatching(/^Showing the document as it was: .+\.$/),
        ]),
      );
    });

    it('says that the current state is shown when the choice goes back to it', async () => {
      // The current state is the empty choice; the picker of an earlier one offers it.
      const before = render(RevisionPicker, {
        target: sheetFrame(),
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading,
          onnavigate: vi.fn(),
        },
      });
      await fireEvent.change(screen.getByTestId('revision-select'), { target: { value: '' } });
      before.unmount();
      const place = sheetFrame();
      render(RevisionPicker, {
        target: place,
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading: null,
          onnavigate: vi.fn(),
        },
      });
      await vi.waitFor(() => expect(headingOf(place)).toHaveFocus());
      await vi.waitFor(() =>
        expect(announcements.polite).toEqual(['Showing the current state of the document.']),
      );
    });

    it('takes no focus when the sheet is drawn without a choice, and when another revision is drawn', async () => {
      const place = await choose('v1', null);
      await new Promise((resolve) => setTimeout(resolve, 80));
      expect(headingOf(place)).not.toHaveFocus();
      expect(announcements.polite).toEqual([]);
      const again = sheetFrame();
      render(RevisionPicker, {
        target: again,
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading,
          onnavigate: vi.fn(),
        },
      });
      await new Promise((resolve) => setTimeout(resolve, 80));
      expect(headingOf(again)).not.toHaveFocus();
    });

    it('leaves a choice made in one document to that document: the picker of another takes it not up', async () => {
      // In document X at v1 the person chooses the current state; its read fails, so no picker of X is drawn again.
      const before = render(RevisionPicker, {
        target: sheetFrame(),
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading,
          onnavigate: vi.fn(),
        },
      });
      await fireEvent.change(screen.getByTestId('revision-select'), { target: { value: '' } });
      before.unmount();
      // The person opens document Y, whose current state is drawn: the choice was not made there.
      const place = sheetFrame();
      render(RevisionPicker, {
        target: place,
        props: {
          category: 'test-note',
          document: 'Y',
          revisions,
          reading: null,
          onnavigate: vi.fn(),
        },
      });
      await new Promise((resolve) => setTimeout(resolve, 80));
      expect(headingOf(place)).not.toHaveFocus();
      expect(announcements.polite).toEqual([]);
      // The choice is dropped, not kept for later: a picker of X drawn after it takes nothing up either.
      const later = sheetFrame();
      render(RevisionPicker, {
        target: later,
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading: null,
          onnavigate: vi.fn(),
        },
      });
      await new Promise((resolve) => setTimeout(resolve, 80));
      expect(headingOf(later)).not.toHaveFocus();
      expect(announcements.polite).toEqual([]);
    });

    it.each([
      ['ends with the picker still standing (cancelled)', () => Promise.resolve()],
      ['fails', () => Promise.reject(new Error('navigation failed'))],
    ])(
      'drops a choice whose navigation %s: a later picker of the same revision takes it not up',
      async (_name, navigation) => {
        // The person chooses v1, but the navigation does not re-key the sheet: the picker that was chosen in stays.
        const stays = render(RevisionPicker, {
          target: sheetFrame(),
          props: {
            category: 'test-note',
            type: 'note',
            document: 'X',
            revisions,
            reading: null,
            onnavigate: vi.fn(navigation),
          },
        });
        await fireEvent.change(screen.getByTestId('revision-select'), { target: { value: 'v1' } });
        await new Promise((resolve) => setTimeout(resolve, 0));
        stays.unmount();
        // Later, v1 of X is drawn for another reason (an address opened by hand): nothing was chosen for it.
        const later = sheetFrame();
        render(RevisionPicker, {
          target: later,
          props: {
            category: 'test-note',
            type: 'note',
            document: 'X',
            revisions,
            reading,
            onnavigate: vi.fn(),
          },
        });
        await new Promise((resolve) => setTimeout(resolve, 80));
        expect(headingOf(later)).not.toHaveFocus();
        expect(announcements.polite).toEqual([]);
      },
    );

    it('keeps a choice whose navigation re-keyed the sheet, for the picker of the revision drawn after it', async () => {
      let arrive: () => void = () => {};
      const navigation = new Promise<void>((resolve) => (arrive = resolve));
      const before = render(RevisionPicker, {
        target: sheetFrame(),
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading: null,
          onnavigate: vi.fn(() => navigation),
        },
      });
      await fireEvent.change(screen.getByTestId('revision-select'), { target: { value: 'v1' } });
      // The navigation re-keys the sheet: the picker goes before the navigation has ended.
      before.unmount();
      arrive();
      await navigation;
      const place = sheetFrame();
      render(RevisionPicker, {
        target: place,
        props: {
          category: 'test-note',
          type: 'note',
          document: 'X',
          revisions,
          reading,
          onnavigate: vi.fn(),
        },
      });
      await vi.waitFor(() => expect(headingOf(place)).toHaveFocus());
    });
  });
});

describe('DiffRecord (UA-044)', () => {
  const groups: ReleaseGroup[] = [
    {
      key: 'data',
      title: 'Data',
      changes: [
        {
          key: 'summary',
          pointer: '/summary',
          label: 'Summary',
          before: 'Rotate every 60 days.',
          after: 'Rotate every 90 days.',
        },
        { key: 'title', pointer: '/title', label: 'Title', before: null, after: 'Key rotation' },
      ],
    },
  ];
  /** Draws one side of a change as its plain value. */
  const value = createRawSnippet<[ReleaseChange, 'before' | 'after']>((change, side) => ({
    render: () => `<span>${String(change()[side()])}</span>`,
  }));

  /** Draws the record and returns its removals and insertions. */
  function record() {
    render(DiffRecord, { groups, count: (count: number) => `${count} changes`, value });
    const changes = screen.getByTestId('release-record');
    return {
      removed: Array.from(changes.querySelectorAll('del')),
      added: Array.from(changes.querySelectorAll('ins')),
    };
  }

  it('starts each side of a change with its word, which only a screen reader reads', () => {
    const { removed, added } = record();
    // The strike and the mark are not read out: the words say which side a value is.
    expect(removed).toHaveLength(1);
    expect(removed[0]).toHaveTextContent('Before: Rotate every 60 days.');
    expect(within(removed[0]).getByText('Before:')).toHaveClass('sr-only');
    expect(added).toHaveLength(2);
    expect(added[0]).toHaveTextContent('After: Rotate every 90 days.');
    expect(within(added[0]).getByText('After:')).toHaveClass('sr-only');
    // A field that had no value before has no struck side, and its new value still says what it is.
    expect(added[1]).toHaveTextContent('After: Key rotation');
  });

  it('says the words in German', () => {
    messagesStore.set(mockMessages('de'));
    const { removed, added } = record();
    expect(removed[0]).toHaveTextContent('Vorher: Rotate every 60 days.');
    expect(added[0]).toHaveTextContent('Nachher: Rotate every 90 days.');
  });
});
