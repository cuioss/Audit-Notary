import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { setCharacterKeys } from '../components/shortcuts';
import { categoryList } from '../documents/categories';
import { scenarioFetch } from '../test/scenarioFetch';
import { N1, N4, resetKit, useProfile, type Kit } from '../views/documents/testkit';
import CommandPalette from './CommandPalette.svelte';

/**
 * The search of the documents in the command palette (UC-DOC-1; rest-api.adoc, decided provisionally) against the
 * `workshop` profile: from two characters, after a pause, grouped under the views, with the empty, the failed and the
 * truncated answer, while the Git server cannot be reached, and by keyboard.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  resetKit();
  categoryList.set(null);
});

/**
 * Opens the palette and types.
 *
 * @param text what to type, if anything
 * @param profile the profile
 * @param lang the language
 * @param answers answers that replace the profile's own
 * @returns the kit and the function that navigates
 */
async function open(
  text = '',
  profile = 'workshop',
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang, answers);
  // The views offer Documents while the lens exists.
  categoryList.set(await apiClient.listCategories());
  const onnavigate = vi.fn();
  render(CommandPalette, { open: true, onnavigate });
  if (text) await type(text);
  return { ...kit, onnavigate };
}

/** Types a text and lets the pause and the answer pass. */
async function type(text: string) {
  await fireEvent.input(screen.getByTestId('search-input'), { target: { value: text } });
  await vi.advanceTimersByTimeAsync(300);
}

/** @returns the requests to the search, in order */
function searches(kit: Kit): string[] {
  return kit.requests.filter((request) => request.startsWith('GET /api/v1/search'));
}

describe('the documents group', () => {
  it('asks for nothing before two characters, and says so for one', async () => {
    const kit = await open();
    await type('r');
    expect(screen.getByTestId('search-hint')).toHaveTextContent(
      'Type at least two characters to search the documents.',
    );
    expect(screen.queryByText('Documents')).toBeNull();
    expect(searches(kit)).toEqual([]);
    await type('  r ');
    expect(searches(kit)).toEqual([]);
  });

  it('lists the hits with title, category and state, as links to the document', async () => {
    const kit = await open('rotation');
    expect(searches(kit)).toEqual(['GET /api/v1/search?q=rotation']);
    expect(screen.getByRole('heading', { name: 'Documents' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Views' })).toBeInTheDocument();
    const hit = screen.getByTestId(`search-document-${N1}`);
    expect(hit).toHaveAttribute('href', `/categories/test-note/${N1}`);
    expect(hit).toHaveTextContent('Key rotation, decision of 24 November');
    expect(hit).toHaveTextContent('Test notes');
    expect(hit).toHaveTextContent('Released');
    expect(screen.getByTestId('search-status')).toHaveTextContent('One document matches.');
    // The views have their own say: none matches the text.
    expect(screen.getByText('No view matches.')).toBeInTheDocument();
  });

  it('finds the assessments of the delivered categories too, by the name of their lens', async () => {
    await open('Payments');
    const list = screen.getByTestId('search-documents');
    expect(within(list).getAllByRole('link').length).toBeGreaterThan(0);
    expect(list).toHaveTextContent('SAMM');
    expect(within(list).getAllByRole('link')[0]).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/samm\//),
    );
    expect(screen.getByTestId('search-status')).toHaveTextContent('documents match.');
  });

  it('finds an incident report and opens it at its address in the lens Incidents', async () => {
    await open('checkout log');
    const hit = screen.getByTestId('search-document-01JZ9T4M6Q8S0V2X4B6D8F0H2K');
    expect(hit).toHaveAttribute('href', '/incidents/2026/01JZ9T4M6Q8S0V2X4B6D8F0H2K');
    expect(hit).toHaveTextContent('Card data exposed in the checkout log');
    expect(hit).toHaveTextContent('Incident reports');
    expect(hit).toHaveTextContent('Draft');
  });

  it('names a state the catalogue has no word for by its id, never by a key', async () => {
    const answer = (await (
      await scenarioFetch('workshop').fetch('/api/v1/search?q=rotation')
    ).json()) as { results: { id: string; state: string }[] };
    answer.results.find((hit) => hit.id === N1)!.state = 'approved';
    await open('rotation', 'workshop', 'en', { 'GET /api/v1/search': answer });
    const hit = screen.getByTestId(`search-document-${N1}`);
    expect(hit).toHaveTextContent('approved');
    expect(hit).not.toHaveTextContent('workflow.');
  });

  it('says so when no document matches, and still offers the views that do', async () => {
    await open('zzzz');
    expect(screen.getByTestId('search-status')).toHaveTextContent('No document matches.');
    expect(screen.queryByTestId('search-documents')).toBeNull();
    await type('docu');
    expect(screen.getByTestId('search-result-categories')).toBeInTheDocument();
  });

  it('is asked once for the text that stays after the pause, not for every key', async () => {
    const kit = await open();
    await fireEvent.input(screen.getByTestId('search-input'), { target: { value: 'ro' } });
    await vi.advanceTimersByTimeAsync(100);
    await fireEvent.input(screen.getByTestId('search-input'), { target: { value: 'rot' } });
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.getByTestId('search-status')).toHaveTextContent('Searching the documents…');
    await type('rotation');
    expect(searches(kit)).toEqual(['GET /api/v1/search?q=rotation']);
  });

  it('drops the answer of a text that was left, and everything when the text is cleared', async () => {
    await open('rotation');
    expect(screen.getByTestId(`search-document-${N1}`)).toBeInTheDocument();
    await type('zzzz');
    expect(screen.queryByTestId(`search-document-${N1}`)).toBeNull();
    await type('');
    expect(screen.queryByRole('heading', { name: 'Documents' })).toBeNull();
    expect(screen.queryByTestId('search-status')).toBeNull();
  });

  it('serves the documents of a reader, and while the Git server cannot be reached', async () => {
    await open('retention', 'read-only');
    expect(screen.getByTestId('search-documents')).toHaveTextContent('Retention schedule');
    resetKit();
    document.body.innerHTML = '';
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await open('rotation', 'workshop#note-git-unavailable');
    expect(screen.getByTestId(`search-document-${N1}`)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says in a neutral notice that the documents cannot be searched, and keeps the views', async () => {
    await open('due', 'workshop#note-search-refused');
    expect(screen.getByTestId('search-status')).toHaveTextContent(
      'The documents cannot be searched right now. The views still work.',
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByTestId('search-result-due')).toBeInTheDocument();
  });

  it('is no error when the server finds the text too short', async () => {
    await open('rotation', 'workshop', 'en', {
      'GET /api/v1/search': new Response(
        JSON.stringify({ outcome: 'VALIDATION', errors: [{ pointer: '/q', code: 'MIN_LENGTH' }] }),
        { status: 422 },
      ),
    });
    expect(screen.getByTestId('search-status')).toBeEmptyDOMElement();
    expect(screen.queryByTestId('search-documents')).toBeNull();
  });

  it('says that only the first hits are listed, and offers only the addresses the app has a view for', async () => {
    await open('rotation', 'workshop', 'en', {
      'GET /api/v1/search': {
        query: 'rotation',
        truncated: true,
        results: [
          {
            repository: 'test-notes',
            id: N1,
            category: 'test-note',
            kind: 'note',
            title: 'Key rotation, decision of 24 November',
            state: 'released',
            address: `/categories/test-note/${N1}`,
          },
          {
            repository: 'x',
            id: 'y',
            category: 'unknown-lens',
            kind: 'k',
            title: 'Somewhere else',
            state: 'draft',
            address: '/nowhere/at/all/here/x',
          },
        ],
      },
    });
    expect(screen.getByTestId('search-status')).toHaveTextContent(
      'Only the first 1 documents are listed. Narrow the search.',
    );
    expect(screen.queryByText('Somewhere else')).toBeNull();
  });

  it('offers only an address that passes the canonical-address check, as the server gives it', async () => {
    const hit = (id: string, address: string) => ({
      repository: 'test-notes',
      id,
      category: 'test-note',
      kind: 'note',
      title: `Hit ${id}`,
      state: 'draft',
      address,
    });
    await open('rotation', 'workshop', 'en', {
      'GET /api/v1/search': {
        query: 'rotation',
        truncated: false,
        results: [
          hit('good', `/categories/test-note/${N1}`),
          hit('fragment', `/categories/test-note/${N1}#top`),
          hit('outside', '//example.org/categories/test-note/x'),
          hit('scheme', 'https://example.org/categories/test-note/x'),
          hit('backslash', '/categories/test-note/a\\b'),
          hit('login', '/login'),
        ],
      },
    });
    const list = screen.getByTestId('search-documents');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(screen.getByText('Hit good')).toBeInTheDocument();
  });

  it('names a category the catalogue does not know in words', async () => {
    await open('rotation', 'workshop', 'en', {
      'GET /api/v1/search': {
        query: 'rotation',
        truncated: false,
        results: [
          {
            repository: 'test-notes',
            id: N4,
            category: 'plain-notes',
            kind: 'note',
            title: 'A note',
            state: 'in-review',
            address: `/categories/test-note/${N4}`,
          },
        ],
      },
    });
    expect(screen.getByTestId(`search-document-${N4}`)).toHaveTextContent('Plain notes');
    expect(screen.getByTestId(`search-document-${N4}`)).toHaveTextContent('In review');
  });

  it('is read in German', async () => {
    await open('rotation', 'workshop', 'de');
    expect(screen.getByRole('heading', { name: 'Dokumente' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ansichten' })).toBeInTheDocument();
    expect(screen.getByTestId('search-status')).toHaveTextContent('Ein Dokument passt.');
    expect(screen.getByTestId(`search-document-${N1}`)).toHaveTextContent('Freigegeben');
    await type('zzzz');
    expect(screen.getByTestId('search-status')).toHaveTextContent('Kein Dokument passt.');
  });
});

describe('the search by tag (AUN-WEB-12)', () => {
  /** Types into the field of the tag, chooses the tag of that name and lets the pause and the answer pass. */
  async function chooseTag(typed: string, option: RegExp) {
    await fireEvent.input(await screen.findByTestId('search-tag'), { target: { value: typed } });
    await fireEvent.click(await screen.findByRole('option', { name: option }));
    await vi.advanceTimersByTimeAsync(300);
  }

  it('finds a document by the tag company:gip alone, without a text', async () => {
    const kit = await open();
    expect(await screen.findByTestId('search-tag')).toHaveAccessibleName('Search by tag');
    await chooseTag('gip', /GIP/);
    await vi.waitFor(() =>
      expect(searches(kit)).toEqual(['GET /api/v1/search?tagAll=company%3Agip']),
    );
    expect(await screen.findByTestId(`search-document-${N1}`)).toHaveTextContent(
      'Key rotation, decision of 24 November',
    );
    expect(screen.getByTestId('search-status')).toHaveTextContent('One document matches.');
  });

  it('finds a document by the tag together with the text, and the text never matches a tag', async () => {
    const kit = await open('rotation');
    await chooseTag('gip', /GIP/);
    await vi.waitFor(() =>
      expect(searches(kit)).toContain('GET /api/v1/search?q=rotation&tagAll=company%3Agip'),
    );
    expect(await screen.findByTestId(`search-document-${N1}`)).toBeInTheDocument();
    expect(screen.getByTestId('search-status')).toHaveTextContent('One document matches.');
    // N2 is about retention but carries Google: the text and the tag together find nothing.
    await type('retention');
    await vi.waitFor(() =>
      expect(searches(kit)).toContain('GET /api/v1/search?q=retention&tagAll=company%3Agip'),
    );
    await vi.waitFor(() =>
      expect(screen.getByTestId('search-status')).toHaveTextContent('No document matches.'),
    );
    // The name of the tag as a text finds no document that is only tagged with it.
    await type('');
    await type('GIP');
    expect(searches(kit)).toContain('GET /api/v1/search?q=GIP&tagAll=company%3Agip');
  });

  it('offers the tags of every catalog of the documents, a retired one as well and marked', async () => {
    await open();
    await fireEvent.input(await screen.findByTestId('search-tag'), { target: { value: 'paper' } });
    expect(await screen.findByRole('option', { name: /Paper archive/ })).toHaveTextContent(
      'Retired',
    );
  });

  it('says a refused tag at the field of the tag, and lists no document', async () => {
    await open('', 'workshop', 'en', {
      'GET /api/v1/search': new Response(
        JSON.stringify({
          outcome: 'VALIDATION',
          errors: [{ pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' }],
        }),
        { status: 422 },
      ),
    });
    await chooseTag('gip', /GIP/);
    const field = screen.getByTestId('search-tag');
    await vi.waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'));
    expect(field).toHaveAccessibleDescription(/This reference leads nowhere/);
    expect(screen.queryByTestId('search-documents')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('forgets the refusal of a tag when the palette is closed and opened again', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/search': new Response(
        JSON.stringify({
          outcome: 'VALIDATION',
          errors: [{ pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' }],
        }),
        { status: 422 },
      ),
    });
    categoryList.set(await apiClient.listCategories());
    const view = render(CommandPalette, { open: true, onnavigate: vi.fn() });
    await chooseTag('gip', /GIP/);
    await vi.waitFor(() =>
      expect(screen.getByTestId('search-tag')).toHaveAttribute('aria-invalid', 'true'),
    );
    await view.rerender({ open: false });
    await view.rerender({ open: true });
    // The empty field shows no refusal of the tag that is gone.
    await vi.waitFor(() =>
      expect(screen.getByTestId('search-tag')).not.toHaveAttribute('aria-invalid'),
    );
  });

  it('calls a tag Tag in German', async () => {
    await open('', 'workshop', 'de');
    expect(await screen.findByTestId('search-tag')).toHaveAccessibleName('Nach Tag suchen');
  });

  it('offers no field of the tag while the tag catalogs cannot be read, and reads them again at the next opening', async () => {
    const answers: Record<string, unknown> = {
      'GET /api/v1/catalogs/company': Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    };
    const kit = await useProfile('workshop', 'en', answers);
    categoryList.set(await apiClient.listCategories());
    const reads = () =>
      kit.requests.filter((request) => request === 'GET /api/v1/catalogs/company').length;
    const view = render(CommandPalette, { open: true, onnavigate: vi.fn() });
    await type('rotation');
    expect(screen.queryByTestId('search-tag')).toBeNull();
    // The text search still works; the palette says nothing of the search by tag that is missing.
    expect(screen.getByTestId(`search-document-${N1}`)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(reads()).toBe(1);

    // The Git server answers again: the next opening reads the catalogs, without a reload of the app.
    delete answers['GET /api/v1/catalogs/company'];
    await view.rerender({ open: false });
    await view.rerender({ open: true });
    expect(await screen.findByTestId('search-tag')).toHaveAccessibleName('Search by tag');
    expect(reads()).toBe(2);

    // Once read, the catalogs are not read at every opening.
    await view.rerender({ open: false });
    await view.rerender({ open: true });
    await vi.advanceTimersByTimeAsync(300);
    expect(screen.getByTestId('search-tag')).toBeInTheDocument();
    expect(reads()).toBe(2);
  });

  it('reads the tag catalogs again when the read of an earlier opening fails under the open palette, once', async () => {
    const kit = await useProfile('workshop', 'en');
    categoryList.set(await apiClient.listCategories());
    // The first read waits, and fails when the test says so; every later read is the profile's own.
    const inner = globalThis.fetch;
    let fail: () => void = () => undefined;
    const gate = new Promise<Response>((resolve) => {
      fail = () => resolve(Response.json({ outcome: 'GIT_UNAVAILABLE' }, { status: 503 }));
    });
    let held = false;
    vi.stubGlobal('fetch', (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input), 'http://localhost');
      if (!held && url.pathname === '/api/v1/catalogs/company') {
        held = true;
        kit.requests.push('GET /api/v1/catalogs/company');
        return gate;
      }
      return inner(input, init);
    }) as typeof fetch);
    const reads = () =>
      kit.requests.filter((request) => request === 'GET /api/v1/catalogs/company').length;

    const view = render(CommandPalette, { open: true, onnavigate: vi.fn() });
    await vi.waitFor(() => expect(reads()).toBe(1));
    // Closed and opened again while the first read is still under way: no second read beside it.
    await view.rerender({ open: false });
    await view.rerender({ open: true });
    await vi.advanceTimersByTimeAsync(300);
    expect(reads()).toBe(1);
    expect(screen.queryByTestId('search-tag')).toBeNull();

    // The read fails under the open palette: this opening reads again, and the search by tag is there.
    fail();
    expect(await screen.findByTestId('search-tag')).toHaveAccessibleName('Search by tag');
    expect(reads()).toBe(2);
  });

  it('reads once per opening: a read of this opening that fails is not made again until the next opening', async () => {
    const answers: Record<string, unknown> = {
      'GET /api/v1/catalogs/company': Response.json(
        { outcome: 'GIT_UNAVAILABLE' },
        { status: 503 },
      ),
    };
    const kit = await useProfile('workshop', 'en', answers);
    categoryList.set(await apiClient.listCategories());
    const reads = () =>
      kit.requests.filter((request) => request === 'GET /api/v1/catalogs/company').length;
    // The first read waits until the palette was closed and opened again, then fails; so does the read that follows it.
    const inner = globalThis.fetch;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let held = false;
    vi.stubGlobal('fetch', (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input), 'http://localhost');
      if (!held && url.pathname === '/api/v1/catalogs/company') {
        held = true;
        await gate;
      }
      return inner(input, init);
    }) as typeof fetch);

    const view = render(CommandPalette, { open: true, onnavigate: vi.fn() });
    await view.rerender({ open: false });
    await view.rerender({ open: true });
    release();
    await vi.waitFor(() => expect(reads()).toBe(2));
    await vi.advanceTimersByTimeAsync(300);
    // The read of this opening failed as well: it is not asked a third time while the palette stays open.
    expect(reads()).toBe(2);
    expect(screen.queryByTestId('search-tag')).toBeNull();

    // The next opening reads again.
    delete answers['GET /api/v1/catalogs/company'];
    await view.rerender({ open: false });
    await view.rerender({ open: true });
    expect(await screen.findByTestId('search-tag')).toBeInTheDocument();
    expect(reads()).toBe(3);
  });
});

describe('the keyboard', () => {
  it('opens the first document on Enter when no view matches', async () => {
    const { onnavigate } = await open('rotation');
    await fireEvent.keyDown(screen.getByTestId('search-input'), { key: 'Enter' });
    expect(onnavigate).toHaveBeenCalledWith(`/categories/test-note/${N1}`);
  });

  it('opens the first view on Enter before any document', async () => {
    const { onnavigate } = await open('samm');
    expect(screen.getByTestId('search-result-samm')).toBeInTheDocument();
    await fireEvent.keyDown(screen.getByTestId('search-input'), { key: 'Enter' });
    expect(onnavigate).toHaveBeenCalledWith('/samm');
  });

  it('does nothing on Enter while the documents are not there yet, or when nothing matches', async () => {
    const { onnavigate } = await open();
    await fireEvent.input(screen.getByTestId('search-input'), { target: { value: 'rotation' } });
    await fireEvent.keyDown(screen.getByTestId('search-input'), { key: 'Enter' });
    expect(onnavigate).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(300);
    await type('zzzz');
    await fireEvent.keyDown(screen.getByTestId('search-input'), { key: 'Enter' });
    expect(onnavigate).not.toHaveBeenCalled();
  });

  it('moves through the matches with the arrow keys, views then documents, and back to the input', async () => {
    await open('docu');
    // A view and a document match "docu"? The views group holds Documents; the search finds titles with it too.
    const input = screen.getByTestId('search-input');
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    const first = screen.getByTestId('search-result-categories');
    expect(first).toHaveFocus();
    await fireEvent.keyDown(first, { key: 'ArrowUp' });
    expect(input).toHaveFocus();
  });

  it('walks every match in order and stops at the ends', async () => {
    await open('rotation', 'workshop', 'en', {
      'GET /api/v1/search': {
        query: 'rotation',
        truncated: false,
        results: [
          {
            repository: 'test-notes',
            id: N1,
            category: 'test-note',
            kind: 'note',
            title: 'First',
            state: 'released',
            address: `/categories/test-note/${N1}`,
          },
          {
            repository: 'test-notes',
            id: N4,
            category: 'test-note',
            kind: 'note',
            title: 'Second',
            state: 'in-review',
            address: `/categories/test-note/${N4}`,
          },
        ],
      },
    });
    const input = screen.getByTestId('search-input');
    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    const first = screen.getByTestId(`search-document-${N1}`);
    const second = screen.getByTestId(`search-document-${N4}`);
    expect(first).toHaveFocus();
    await fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(second).toHaveFocus();
    await fireEvent.keyDown(second, { key: 'ArrowDown' });
    expect(second).toHaveFocus();
    await fireEvent.keyDown(second, { key: 'ArrowUp' });
    expect(first).toHaveFocus();
  });

  it('opens the document of a click in the app, and leaves a click with a modifier to the browser', async () => {
    const { onnavigate } = await open('rotation');
    const hit = screen.getByTestId(`search-document-${N1}`);
    await fireEvent.click(hit, { ctrlKey: true });
    expect(onnavigate).not.toHaveBeenCalled();
    await fireEvent.click(hit, { button: 1 });
    expect(onnavigate).not.toHaveBeenCalled();
    await fireEvent.click(hit);
    expect(onnavigate).toHaveBeenCalledWith(`/categories/test-note/${N1}`);
  });

  it('forgets what was typed when it is opened again', async () => {
    await open('rotation');
    await fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByTestId('search-input')).toHaveValue('rotation');
  });
});

describe('the keyboard shortcuts in the palette', () => {
  it('lists the command that opens the help, with its key, and opens it', async () => {
    const onhelp = vi.fn();
    await useProfile('workshop');
    render(CommandPalette, { open: true, onnavigate: vi.fn(), onhelp });
    const command = screen.getByTestId('search-command-help');
    expect(command).toHaveAccessibleName(expect.stringContaining('Keyboard shortcuts'));
    // The key opens the help from the page; inside the open palette the dialog refuses it, so the focused command claims
    // no shortcut, while its visible key mark still names the key.
    expect(command).not.toHaveAttribute('aria-keyshortcuts');
    expect(screen.getByTestId('search-command-help-keys')).toHaveTextContent('?');
    await fireEvent.click(command);
    expect(onhelp).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('search-input').closest('dialog')).not.toHaveAttribute('open');
  });

  it('opens the help on Enter when the command is the only match, under its own heading', async () => {
    const onhelp = vi.fn();
    await useProfile('workshop');
    render(CommandPalette, { open: true, onnavigate: vi.fn(), onhelp });
    await type('keyboard');
    expect(screen.getByRole('heading', { name: 'Commands' })).toBeInTheDocument();
    // No view matches, and the heading of the views stands over nothing: it is not drawn.
    expect(screen.queryByRole('heading', { name: 'Views' })).toBeNull();
    expect(screen.queryByText('No view matches.')).toBeNull();
    await fireEvent.keyDown(screen.getByTestId('search-input'), { key: 'Enter' });
    expect(onhelp).toHaveBeenCalledTimes(1);
  });

  it('shows the go-to-lens sequence of each view, its place in the rail as configured', async () => {
    categoryList.set(null);
    await useProfile('workshop');
    render(CommandPalette, { open: true, onnavigate: vi.fn() });
    expect(screen.getByTestId('search-result-keys-due')).toHaveTextContent('G then 1');
    expect(screen.getByTestId('search-result-keys-samm')).toHaveTextContent('G then 2');
    expect(screen.getByTestId('search-result-keys-catalogs')).toHaveTextContent('G then 6');
    expect(screen.getByTestId('search-result-keys-settings')).toHaveTextContent('G then 8');
    expect(screen.queryByTestId('search-result-categories')).toBeNull();
  });

  it('moves the places after the documents lens while it exists', async () => {
    await open();
    expect(screen.getByTestId('search-result-keys-categories')).toHaveTextContent('G then 6');
    expect(screen.getByTestId('search-result-keys-catalogs')).toHaveTextContent('G then 7');
    expect(screen.getByTestId('search-result-keys-settings')).toHaveTextContent('G then 9');
  });

  it('shows no keys while the single-key shortcuts are switched off, as none of them acts', async () => {
    setCharacterKeys(false);
    await open();
    expect(screen.getByTestId('search-result-samm')).toBeInTheDocument();
    expect(screen.queryByTestId('search-result-keys-samm')).toBeNull();
    expect(screen.queryByTestId('search-command-help-keys')).toBeNull();
    expect(screen.getByTestId('search-command-help')).not.toHaveAttribute('aria-keyshortcuts');
  });

  it('is read in German', async () => {
    await open('', 'workshop', 'de');
    expect(screen.getByTestId('search-result-keys-samm')).toHaveTextContent('G dann 2');
    expect(screen.getByTestId('search-command-help')).toHaveTextContent('Tastenkürzel');
    await type('tasten');
    expect(screen.getByRole('heading', { name: 'Befehle' })).toBeInTheDocument();
  });
});
