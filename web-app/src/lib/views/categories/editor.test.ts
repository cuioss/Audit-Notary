import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { breadcrumb } from '../../stores/breadcrumb';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import CategoryEditorView from './CategoryEditorView.svelte';
import { LEA_BRANDT } from '../../test/personIds';

/**
 * The definition of a category and its editor (UC-KND-2, UC-KND-3) against the profiles of the mock (AUN-TEST-1): the
 * files as text with the problems of the check at their lines, the form and the output of the draft, the way on to the review.
 * The day is the mock's, 2026-11-26, and the clock is pinned.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

/** Opens the editor of a category. */
async function open(
  profile: string,
  category = 'test-note',
  query: Record<string, string> = {},
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang, answers);
  const onnavigate = vi.fn();
  render(CategoryEditorView, { params: { category }, query, onnavigate });
  await waitFor(() => expect(screen.getByTestId('definition-view')).toBeInTheDocument());
  return { ...kit, onnavigate };
}

/** Waits until the definition is shown. */
async function loaded(): Promise<void> {
  await screen.findByTestId('definition-sheet');
}

/** Types into the text of the shown file. */
async function type(text: string): Promise<void> {
  await fireEvent.input(screen.getByTestId('file-text'), { target: { value: text } });
}

describe('the definition of a custom category', () => {
  it('names the category, its document types and every file by what it is for', async () => {
    await open('category-admin');
    await loaded();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Test notes');
    expect(screen.getByText(/as files you can change/)).toBeInTheDocument();
    const row = screen.getByTestId('definition-kind-note');
    expect(row).toHaveTextContent('Note');
    expect(row).toHaveTextContent('test-notes');
    expect(row).toHaveTextContent('On');
    expect(row).toHaveTextContent('Nothing');
    expect(row).toHaveTextContent('9');
    const names = within(screen.getByTestId('file-list'))
      .getAllByRole('link')
      .map((link) => link.textContent?.trim());
    expect(names).toEqual([
      'Category',
      'Document types',
      'Fields of Note',
      'Steps of Note',
      'Output of Note',
      'Texts in English',
      'Texts in German',
    ]);
    // The first file is the one shown, and says so.
    expect(screen.getByTestId('file-category.yaml')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByLabelText('Category')).toHaveValue('id: test-note\nrequires: {}\n');
    // The path of a file is no label: the words say what the file is for.
    expect(screen.queryByText('category.yaml')).not.toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([{ label: 'Test notes', href: '/categories/test-note/edit' }]);
  });

  it.each([
    ['en', 'Memo and Minutes'],
    ['de', 'Memo und Minutes'],
  ] as const)(
    'names the document types a type needs as a list of the language, in %s',
    async (lang, text) => {
      await useProfile('category-admin', lang);
      // The definition the mock answers, with a document type that needs two others.
      const real = (globalThis as { fetch: typeof fetch }).fetch;
      vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
        const answer = await real(input, init);
        const read = !init?.method || init.method === 'GET';
        if (!read || !String(input).endsWith('/admin/categories/test-note')) return answer;
        const body = (await answer.json()) as { kinds: { id: string; requires: string[] }[] };
        body.kinds = body.kinds.map((kind) =>
          kind.id === 'note' ? { ...kind, requires: ['memo', 'minutes'] } : kind,
        );
        return new Response(JSON.stringify(body), { status: answer.status });
      });
      try {
        render(CategoryEditorView, {
          params: { category: 'test-note' },
          query: {},
          onnavigate: vi.fn(),
        });
        await loaded();
        expect(screen.getByTestId('definition-kind-note')).toHaveTextContent(text);
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it('shows the file the address names, as a link of the list that survives a reload', async () => {
    await open('category-admin', 'test-note', { file: 'note/schema.json' });
    await loaded();
    expect(screen.getByTestId('file-note/schema.json')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('file-note/schema.json')).toHaveAttribute(
      'href',
      '/categories/test-note/edit?file=note%2Fschema.json',
    );
    expect(screen.getByTestId('file-category.yaml')).toHaveAttribute(
      'href',
      '/categories/test-note/edit',
    );
    expect((screen.getByLabelText('Fields of Note') as HTMLTextAreaElement).value).toContain(
      '"priority"',
    );
  });

  it('shows the first file for a path the category does not have', async () => {
    await open('category-admin', 'test-note', { file: 'nope/schema.json' });
    await loaded();
    expect(screen.getByTestId('file-category.yaml')).toHaveAttribute('aria-current', 'page');
  });

  it('shows the facts of the category, the check not yet made and the activations', async () => {
    await open('category-admin');
    await loaded();
    const facts = screen.getByTestId('definition-sheet');
    expect(facts).toHaveTextContent('Custom');
    expect(facts).toHaveTextContent('Activated by Alex Example');
    expect(screen.getByTestId('definition-check')).toHaveTextContent('Not checked in this visit');
    const history = screen.getByTestId('definition-history');
    expect(history).toHaveTextContent('Activated version 2');
    expect(history).toHaveTextContent('Activated version 1');
    expect(screen.getByTestId('definition-save')).toHaveTextContent(
      /Kept for you, .*Others do not see it/,
    );
  });

  it('says that a category that is off waits for the configuration administrator', async () => {
    await open('category-admin', 'meeting-minutes');
    await loaded();
    expect(screen.getByText('A configuration administrator switches it on.')).toBeInTheDocument();
    expect(screen.getByTestId('definition-save')).toHaveTextContent('Nothing changed');
  });

  it('is read in German with the words of the domain only', async () => {
    await open('category-admin', 'test-note', { file: 'note/schema.json' }, 'de');
    await loaded();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Testnotizen');
    expect(screen.getByTestId('definition-keep')).toHaveTextContent('Aufbewahren und prüfen');
    expect(screen.getByTestId('definition-review')).toHaveTextContent('Prüfen und aktivieren');
    expect(screen.getByTestId('definition-copy')).toHaveTextContent('Diese Kategorie kopieren');
    expect(screen.getByLabelText('Felder von Notiz')).toBeInTheDocument();
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/\b(schema|YAML|JSON|MFA|step-up)\b/i);
  });
});

describe('the draft', () => {
  it('is kept after a second of rest and says so, then reads as kept', async () => {
    const { requests, bodies } = await open('category-admin');
    await loaded();
    await type('id: test-note\nrequires: {}\n# typed\n');
    expect(screen.getByTestId('definition-save')).toHaveTextContent('Changed. Keeping it for you');
    expect(requests).not.toContain('PUT /api/v1/admin/categories/test-note/draft');
    await vi.advanceTimersByTimeAsync(1000);
    await waitFor(() => expect(requests).toContain('PUT /api/v1/admin/categories/test-note/draft'));
    const sent = bodies.find(
      (entry) => entry.request === 'PUT /api/v1/admin/categories/test-note/draft',
    )!.body as { files: { path: string; content: string }[] };
    expect(sent.files).toHaveLength(7);
    expect(sent.files[0]).toEqual({
      path: 'category.yaml',
      content: 'id: test-note\nrequires: {}\n# typed\n',
    });
    await waitFor(() =>
      expect(screen.getByTestId('definition-save')).toHaveTextContent(
        /Kept for you, .*Others do not see it/,
      ),
    );
    expect(screen.getByTestId('definition-check')).toHaveTextContent('No problems.');
  });

  it('keeps and checks on the act, also what was only read, and shows the problems at their files and lines', async () => {
    await open('category-admin#category-draft-problems', 'test-note', { file: 'kinds.yaml' });
    await loaded();
    await fireEvent.click(screen.getByTestId('definition-keep'));
    const list = await screen.findByTestId('file-problems');
    expect(list).toHaveTextContent('Line 3, column 17');
    expect(list).toHaveTextContent('test-note-archive');
    expect(screen.getByTestId('problem-0')).toHaveAttribute('data-severity', 'error');
    // Every file with an error is marked in the list, with how many; a note does not mark it.
    expect(screen.getByTestId('file-kinds.yaml')).toHaveTextContent('One to fix');
    expect(screen.getByTestId('file-note/schema.json')).toHaveTextContent('One to fix');
    expect(screen.getByTestId('file-messages_de.properties')).toHaveTextContent('One to fix');
    expect(screen.getByTestId('file-messages_en.properties')).not.toHaveTextContent('to fix');
    expect(screen.getByTestId('check-errors')).toHaveTextContent('5 problems to fix');
    expect(screen.getByTestId('check-warnings')).toHaveTextContent('One note');
  });

  it('puts the cursor where a problem is', async () => {
    await open('category-admin#category-draft-problems', 'test-note', { file: 'kinds.yaml' });
    await loaded();
    await fireEvent.click(screen.getByTestId('definition-keep'));
    await screen.findByTestId('file-problems');
    const area = screen.getByTestId('file-text') as HTMLTextAreaElement;
    await fireEvent.click(screen.getByTestId('problem-show-0'));
    expect(area.selectionStart).toBeGreaterThanOrEqual(0);
    expect(document.activeElement).toBe(area);
    // The line of the problem is the one selected.
    const selected = area.value.slice(area.selectionStart, area.selectionEnd);
    expect(area.value.split('\n')[2].endsWith(selected)).toBe(true);
  });

  it('shows a problem of a file as a whole without a place, a note with its own mark', async () => {
    await open('category-admin#category-draft-problems', 'test-note', {
      file: 'messages_de.properties',
    });
    await loaded();
    await fireEvent.click(screen.getByTestId('definition-keep'));
    const list = await screen.findByTestId('file-problems');
    expect(list).toHaveTextContent('is missing in German');
    expect(within(list).queryByTestId('problem-show-0')).not.toBeInTheDocument();
  });

  it('tells why a keep failed, and keeps what was typed', async () => {
    await open('category-admin', 'test-note', {}, 'en', {
      'PUT /api/v1/admin/categories/test-note/draft': new Response(
        '{"outcome":"GIT_UNAVAILABLE"}',
        {
          status: 503,
        },
      ),
    });
    await loaded();
    await type('changed');
    await vi.advanceTimersByTimeAsync(1000);
    await waitFor(() =>
      expect(screen.getByTestId('definition-save')).toHaveAttribute('data-state', 'failed'),
    );
    expect(screen.getByLabelText('Category')).toHaveValue('changed');
  });
});

describe('the form and the output of the draft', () => {
  it('builds the form from the typed fields with the typed texts, and keeps the sample out of every request', async () => {
    const { requests } = await open('category-admin', 'test-note', { file: 'note/schema.json' });
    await loaded();
    const form = await screen.findByTestId('definition-form-preview');
    // The form is folded: it is long, and the output it feeds is the next thing a person looks for. It is drawn all the same.
    const fold = screen.getByTestId('definition-form-fold');
    expect(fold).toHaveTextContent('Form of Note');
    expect(within(fold).getByRole('button', { name: 'Form of Note' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await fireEvent.click(within(fold).getByText('Form of Note'));
    // `priority` and the option `decided` are in the typed texts only.
    expect(within(form).getByLabelText(/Priority/)).toBeInTheDocument();
    const before = requests.length;
    await fireEvent.input(within(form).getByLabelText(/Title/), { target: { value: 'Sample' } });
    expect(requests.slice(before).filter((request) => request.startsWith('PUT'))).toEqual([]);
  });

  it('keeps the title of the folded form a section heading, which unfolds it (design question 18)', async () => {
    await open('category-admin', 'test-note', { file: 'note/schema.json' });
    await loaded();
    await screen.findByTestId('definition-form-preview');
    // The outline of the page keeps the form's section while it is folded: its title is a heading of level 2.
    const heading = screen.getByRole('heading', { level: 2, name: 'Form of Note' });
    const toggle = within(heading).getByRole('button', { name: 'Form of Note' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    // The section is named by the title the heading holds.
    expect(screen.getByRole('region', { name: 'Form of Note' })).toContainElement(heading);
  });

  it('follows the typed fields, and waits while they cannot be read', async () => {
    await open('category-admin', 'test-note', { file: 'note/schema.json' });
    await loaded();
    await screen.findByTestId('definition-form-preview');
    await type('{ not json');
    expect(await screen.findByTestId('definition-form-waiting')).toBeInTheDocument();
    expect(screen.queryByTestId('definition-form-preview')).not.toBeInTheDocument();
    await type('{"type":"object","properties":{"only":{"type":"string"}}}');
    const form = await screen.findByTestId('definition-form-preview');
    expect(within(form).getByLabelText('only')).toBeInTheDocument();
  });

  it('shows the output of the kept draft, keeping what was typed first', async () => {
    const { requests } = await open('category-admin', 'test-note', { file: 'note/template.adoc' });
    await loaded();
    await type('== {{title}}\n\nchanged\n');
    await fireEvent.click(screen.getByTestId('output-show'));
    const html = await screen.findByTestId('output-html');
    expect(html).toHaveTextContent('Key rotation');
    expect(html.querySelector('strong')).toHaveTextContent('agree');
    const put = requests.indexOf('PUT /api/v1/admin/categories/test-note/draft');
    const post = requests.indexOf('POST /api/v1/admin/categories/test-note/preview');
    expect(put).toBeGreaterThan(-1);
    expect(post).toBeGreaterThan(put);
    expect(screen.getByTestId('output-show')).toHaveTextContent('Show the output again');
  });

  it('sends the sample of the form with the document type', async () => {
    const { bodies } = await open('category-admin', 'test-note', { file: 'note/schema.json' });
    await loaded();
    const form = await screen.findByTestId('definition-form-preview');
    await fireEvent.input(within(form).getByLabelText(/Title/), {
      target: { value: 'Key rotation' },
    });
    await fireEvent.click(screen.getByTestId('output-show'));
    await screen.findByTestId('output-html');
    const sent = bodies.find(
      (entry) => entry.request === 'POST /api/v1/admin/categories/test-note/preview',
    )!.body as { kind: string; sample: { title?: string } };
    expect(sent.kind).toBe('note');
    expect(sent.sample.title).toBe('Key rotation');
  });

  it('tells a text that cannot be read with its place, and an output that cannot be had', async () => {
    const kit = await open('category-admin#category-preview-invalid', 'test-note', {
      file: 'note/template.adoc',
    });
    await loaded();
    await fireEvent.click(screen.getByTestId('output-show'));
    const invalid = await screen.findByTestId('output-invalid');
    expect(invalid).toHaveTextContent('Line 3, column 12');
    expect(invalid).toHaveTextContent('check where a placeholder is opened and closed');
    kit.scenario.goto('category-preview-unavailable');
    await fireEvent.click(screen.getByTestId('output-show'));
    expect(await screen.findByTestId('output-unavailable')).toHaveTextContent(
      'cannot be shown now',
    );
    // The editor goes on.
    expect(screen.getByTestId('file-text')).not.toBeDisabled();
  });

  it('says so when a document type has no output, or the sample is too large, or the request failed', async () => {
    await open('category-admin', 'test-note', { file: 'note/template.adoc' }, 'en', {
      'POST /api/v1/admin/categories/test-note/preview': { kind: 'note', html: null },
    });
    await loaded();
    await fireEvent.click(screen.getByTestId('output-show'));
    expect(await screen.findByTestId('output-none')).toBeInTheDocument();
  });

  it('tells a sample that is too large, and a request that failed', async () => {
    const kit = await open('category-admin', 'test-note', { file: 'note/template.adoc' }, 'en', {
      'POST /api/v1/admin/categories/test-note/preview': new Response(
        '{"outcome":"TOO_LARGE","limit":65536}',
        {
          status: 413,
        },
      ),
    });
    await loaded();
    await fireEvent.click(screen.getByTestId('output-show'));
    expect(await screen.findByTestId('output-too-large')).toBeInTheDocument();
    expect(kit.requests).toContain('POST /api/v1/admin/categories/test-note/preview');
  });

  it('shows no output where the draft cannot be kept', async () => {
    await open('category-admin', 'test-note', { file: 'note/template.adoc' }, 'en', {
      'PUT /api/v1/admin/categories/test-note/draft': new Response('{"outcome":"REJECTED"}', {
        status: 502,
      }),
    });
    await loaded();
    await fireEvent.click(screen.getByTestId('definition-keep'));
    await waitFor(() =>
      expect(screen.getByTestId('definition-save')).toHaveAttribute('data-state', 'failed'),
    );
    await fireEvent.click(screen.getByTestId('output-show'));
    expect(await screen.findByTestId('output-failed')).toBeInTheDocument();
  });

  it('follows the draft once the output was asked for', async () => {
    const { requests } = await open('category-admin', 'test-note', { file: 'note/template.adoc' });
    await loaded();
    await fireEvent.click(screen.getByTestId('output-show'));
    await screen.findByTestId('output-html');
    const posts = () =>
      requests.filter((request) => request.startsWith('POST') && request.endsWith('/preview'));
    const before = posts().length;
    await type('== {{title}}\n\nmore\n');
    await vi.advanceTimersByTimeAsync(1500);
    await waitFor(() => expect(posts().length).toBeGreaterThan(before));
  });
});

describe('the way on to the activation', () => {
  it('is a link to the review for a draft that is kept and has no error', async () => {
    await open('category-admin');
    await loaded();
    const review = screen.getByTestId('definition-review');
    expect(review).toHaveAttribute('href', '/categories/test-note/activate');
    expect(review).toHaveTextContent('Review and activate');
  });

  it('keeps what was typed first, then leads to the review', async () => {
    const { onnavigate, requests } = await open('category-admin');
    await loaded();
    await type('id: test-note\n# more\n');
    const act = screen.getByTestId('definition-review');
    expect(act).toHaveTextContent('Review and activate');
    await fireEvent.click(act);
    await waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/categories/test-note/activate'));
    expect(requests).toContain('PUT /api/v1/admin/categories/test-note/draft');
  });

  it('stays where it is when the check of what was kept marks an error', async () => {
    const { onnavigate, requests } = await open(
      'category-admin#category-draft-problems',
      'test-note',
      { file: 'kinds.yaml' },
    );
    await loaded();
    await type('# typed\n');
    // Before the check nothing is marked, so the act is offered; the check it makes then decides.
    const act = screen.getByTestId('definition-review');
    expect(act).not.toHaveAttribute('aria-disabled');
    await fireEvent.click(act);
    await screen.findByTestId('file-problems');
    expect(requests).toContain('PUT /api/v1/admin/categories/test-note/draft');
    expect(onnavigate).not.toHaveBeenCalled();
    expect(screen.getByTestId('definition-review')).toHaveAttribute('aria-disabled', 'true');
  });

  it('stays where it is when the draft cannot be kept', async () => {
    const { onnavigate } = await open('category-admin', 'test-note', {}, 'en', {
      'PUT /api/v1/admin/categories/test-note/draft': new Response('{"outcome":"REJECTED"}', {
        status: 502,
      }),
    });
    await loaded();
    await type('x');
    await fireEvent.click(screen.getByTestId('definition-review'));
    await waitFor(() =>
      expect(screen.getByTestId('definition-save')).toHaveAttribute('data-state', 'failed'),
    );
    expect(onnavigate).not.toHaveBeenCalled();
  });

  it('says why it is not offered while an error is marked, and when there is nothing to activate', async () => {
    await open('category-admin#category-draft-problems', 'test-note', { file: 'kinds.yaml' });
    await loaded();
    await fireEvent.click(screen.getByTestId('definition-keep'));
    await screen.findByTestId('file-problems');
    const review = screen.getByTestId('definition-review');
    expect(review).toHaveAttribute('aria-disabled', 'true');
    expect(review).toHaveAccessibleDescription(/Fix the 5 marked problems first/);
  });

  it('is disabled for a category that has no draft, with the reason', async () => {
    await open('category-admin', 'meeting-minutes');
    await loaded();
    expect(screen.getByTestId('definition-review')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Change a file first.')).toBeInTheDocument();
  });
});

describe('a delivered category', () => {
  it('is read as it is, without an act that changes it, and copied from the page', async () => {
    const { onnavigate } = await open('category-admin', 'samm');
    await loaded();
    expect(
      screen.getByText(/ships with the application: you can read it and copy it/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('definition-save')).toHaveTextContent('Read only');
    expect(screen.getByTestId('file-text')).toHaveAttribute('readonly');
    expect(screen.queryByTestId('definition-keep')).not.toBeInTheDocument();
    expect(screen.queryByTestId('definition-review')).not.toBeInTheDocument();
    expect(screen.queryByTestId('output-preview')).not.toBeInTheDocument();
    expect(screen.queryByTestId('definition-history')).not.toBeInTheDocument();
    // The form of the first document type is still generated.
    expect(await screen.findByTestId('definition-form-preview')).toBeInTheDocument();
    expect(screen.getByTestId('definition-kind-assessment')).toHaveTextContent('Scope');
    await fireEvent.click(screen.getByTestId('definition-copy'));
    expect(screen.getByRole('heading', { name: 'Copy SAMM' })).toBeInTheDocument();
    expect(screen.queryByTestId('new-category-copy')).not.toBeInTheDocument();
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'access-review' },
    });
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    await waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/categories/access-review/edit'));
  });
});

describe('an address that is no definition', () => {
  it('is the not-found view for a category that does not exist', async () => {
    await useProfile('category-admin');
    render(CategoryEditorView, { params: { category: 'nope' }, onnavigate: vi.fn() });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('is the not-found view for a person without a right on categories', async () => {
    await useProfile('workshop');
    render(CategoryEditorView, { params: { category: 'test-note' }, onnavigate: vi.fn() });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('says that the definition cannot be read when the server fails', async () => {
    await useProfile('category-admin', 'en', {
      'GET /api/v1/admin/categories/test-note': new Response('{"outcome":"GIT_UNAVAILABLE"}', {
        status: 503,
      }),
    });
    render(CategoryEditorView, { params: { category: 'test-note' }, onnavigate: vi.fn() });
    expect(await screen.findByText(/Git server cannot be reached/)).toBeInTheDocument();
  });
});

describe('a new version that someone else activated', () => {
  it('is told with who and when, and the draft stays as it was typed', async () => {
    const kit = await open('category-admin');
    await loaded();
    await type('typed while someone else activated');
    const other = {
      commit: '4c8d0e1',
      at: '2026-11-26T09:50:00Z',
      by: { pseudonym: LEA_BRANDT, name: 'Lea Brandt' },
    };
    const definition = await (await fetch('/api/v1/admin/categories/test-note')).json();
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      if (
        String(input).endsWith('/admin/categories/test-note') &&
        (init?.method ?? 'GET') === 'GET'
      ) {
        return Response.json({ ...definition, active: other });
      }
      return new Response('{"outcome":"FORBIDDEN"}', { status: 403 });
    });
    kit.emit('category-activated', { category: 'test-note', commit: '4c8d0e1' });
    const notice = await screen.findByTestId('definition-activated-meanwhile');
    expect(notice).toHaveTextContent('Lea Brandt activated a new version');
    expect(screen.getByTestId('file-text')).toHaveValue('typed while someone else activated');
  });

  it('is not told for the activation of another category', async () => {
    const kit = await open('category-admin');
    await loaded();
    const before = kit.requests.length;
    kit.emit('category-activated', { category: 'samm', commit: 'x' });
    await vi.advanceTimersByTimeAsync(100);
    expect(kit.requests.length).toBe(before);
    expect(screen.queryByTestId('definition-activated-meanwhile')).not.toBeInTheDocument();
  });
});
