import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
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

import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import { findAlert } from '../../test/notices';
import DocumentsView from './DocumentsView.svelte';
import { REPOSITORY, resetKit, useProfile, type Kit } from './testkit';

/**
 * A new document of the generic lens against the `workshop` and `read-only` profiles (AUN-TEST-1): the form with its value
 * held in the page, the first save, its refusals, the question before the page is left, the choice of a document type.
 */
const ADDRESS = '/test-note/note/01JZ9A3J5M7P9R1T3W5Y7B9D1F';

beforeEach(() => {
  navigation.callback = null;
  navigation.goto.mockClear();
});

afterEach(resetKit);

/**
 * Opens the new-document address: the one that names the document type (`/test-note/<type>/new`), or without a type the
 * one of the category (`/test-note/new`), which shows the form of the category's only type or asks which one.
 */
async function open(
  profile = 'workshop',
  type: string | null = null,
  answers: Record<string, unknown> = {},
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, 'en', answers);
  const onnavigate = vi.fn();
  render(DocumentsView, {
    route: type === null ? 'categories.choose' : 'categories.new',
    params: type === null ? { category: 'test-note' } : { category: 'test-note', type },
    onnavigate,
  });
  return { ...kit, onnavigate };
}

const title = () => screen.getByLabelText(/^Title/);

describe('the form of a new document', () => {
  it('shows the empty form of the only document type, and nothing to save yet', async () => {
    await open();
    expect(await screen.findByTestId('new-document-sheet')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New Note');
    expect(screen.getByText('Nothing is stored before the first save.')).toBeInTheDocument();
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'Not saved yet. Nothing is kept until the first save.',
    );
    expect(screen.getByTestId('save-everyone')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Fill in the form first.')).toBeInTheDocument();
  });

  it('shows the same form at the address that names the only document type', async () => {
    await open('workshop', 'note');
    expect(await screen.findByTestId('new-document-form')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New Note');
    expect(screen.queryByTestId('new-document-choice')).toBeNull();
  });

  it('shows the not-found view for a document type the category does not have', async () => {
    await open('workshop', 'memo');
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('holds what is typed in the page and writes nothing before the first save', async () => {
    const kit = await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    expect(screen.getByTestId('save-state')).toHaveTextContent('Your text stays on this page');
    expect(
      kit.requests.filter((request) => request.startsWith('PUT') || request.startsWith('POST')),
    ).toEqual([]);
  });

  it('creates the document with the first save and moves to its address in place of this one', async () => {
    const kit = await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(kit.onnavigate).toHaveBeenCalledWith(ADDRESS, { replace: true }));
    expect(kit.bodies).toContainEqual({
      request: `POST /api/v1/documents/${REPOSITORY}`,
      body: { kind: 'note', parts: { data: { fields: { '/title': 'Phishing drill notes' } } } },
    });
  });

  it('does not ask before it leaves for the document it created', async () => {
    const kit = await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(kit.onnavigate).toHaveBeenCalled());
    const leaving = { cancel: vi.fn(), willUnload: false, to: { url: new URL('http://x/y') } };
    navigation.callback!(leaving);
    expect(leaving.cancel).not.toHaveBeenCalled();
  });

  it('does not navigate when the form is gone before the creation returns', async () => {
    let answer: (value: { address: string }) => void = () => {};
    const kit = await open();
    vi.spyOn(apiClient, 'createDocument').mockImplementation(
      () => new Promise((resolve) => (answer = resolve as typeof answer)),
    );
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(apiClient.createDocument).toHaveBeenCalled());
    cleanup();
    answer({ address: ADDRESS });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(kit.onnavigate).not.toHaveBeenCalled();
  });

  it('does not leave for the provider when the form is gone before the server asks for step-up', async () => {
    let refuse: (error: ApiError) => void = () => {};
    await open();
    vi.spyOn(apiClient, 'createDocument').mockReturnValueOnce(
      new Promise((_, reject) => (refuse = reject)),
    );
    const leave = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(apiClient.createDocument).toHaveBeenCalled());
    cleanup();
    refuse(new ApiError('STEP_UP_REQUIRED', 403, [], { stepUp: '/api/v1/auth/login?step-up=mfa' }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(leave).not.toHaveBeenCalled();
  });

  it('shows the errors of the server at the fields and keeps the text on the page', async () => {
    await open('workshop#note-invalid');
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await findAlert()).toHaveTextContent(
      'Some entries are not valid. Correct the marked fields.',
    );
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'Some entries need a correction. Your text stays on this page.',
    );
    expect(title()).toHaveValue('Phishing drill notes');
    expect(
      screen.getByText('This reference leads nowhere. Check it or choose another.'),
    ).toBeInTheDocument();
  });

  it('takes the focus to a field the refused first save marks (UA-016)', async () => {
    await open('workshop#note-invalid');
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    const save = screen.getByTestId('save-everyone');
    save.focus();
    await fireEvent.click(save);
    await findAlert();
    await vi.waitFor(() => {
      const focused = document.activeElement as HTMLElement;
      expect(screen.getByTestId('new-document-form')).toContainElement(focused);
      expect(focused).toHaveAttribute('aria-invalid', 'true');
    });
  });

  it.each([
    [
      'note-rejected',
      'The Git server refused the change. Your work is kept; ask an administrator.',
    ],
    [
      'note-git-unavailable',
      'The Git server cannot be reached. Your work is kept; save again later.',
    ],
  ])('says in words that nothing was created in %s, and keeps the text', async (state, text) => {
    const kit = await open(`workshop#${state}`);
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await findAlert()).toHaveTextContent(text);
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'Not saved. Your text stays on this page.',
    );
    expect(title()).toHaveValue('Phishing drill notes');
    expect(kit.onnavigate).not.toHaveBeenCalled();
  });

  it('offers a person without the right edit nothing to create, and says why', async () => {
    await open('read-only');
    expect(
      await screen.findByText('Creating a document needs the edit right.'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('save-everyone')).toBeNull();
    // The way back leads to the list, and says so: it is no way back to a current state of a document (UA-062).
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute(
      'href',
      '/test-note',
    );
    expect(screen.queryByText('Back to the current state')).toBeNull();
  });

  it('keeps the form as it is drawn while the create runs: out of reach, not turned into a read (UA-093)', async () => {
    const kit = await open();
    let answer: (value: { address: string }) => void = () => {};
    vi.spyOn(apiClient, 'createDocument').mockImplementation(
      () => new Promise((resolve) => (answer = resolve as typeof answer)),
    );
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    const controls = () =>
      screen.getByTestId('new-document-form').querySelectorAll('input, select, textarea').length;
    const before = controls();
    const field = title();
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(apiClient.createDocument).toHaveBeenCalled());
    const form = screen.getByTestId('new-document-form');
    // The same fields, still fields with the typed text, inside a frame the person cannot reach while it runs.
    expect(controls()).toBe(before);
    expect(title()).toBe(field);
    expect(field).toHaveValue('Phishing drill notes');
    // `inert` is set as the element's property (jsdom does not reflect it as an attribute; a browser does).
    const frame = form.parentElement as HTMLElement & { inert?: boolean };
    expect(frame.inert || frame.hasAttribute('inert')).toBe(true);
    answer({ address: ADDRESS });
    await vi.waitFor(() => expect(kit.onnavigate).toHaveBeenCalledWith(ADDRESS, { replace: true }));
  });
});

describe('leaving the page', () => {
  it('asks before a move inside the app, stays or leaves as the person chooses', async () => {
    await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    const leaving = {
      cancel: vi.fn(),
      willUnload: false,
      to: { url: new URL('http://x/categories') },
    };
    navigation.callback!(leaving);
    expect(leaving.cancel).toHaveBeenCalled();
    expect(await screen.findByText('Leave this page?')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('leave-stay'));
    expect(navigation.goto).not.toHaveBeenCalled();

    navigation.callback!({ ...leaving, cancel: vi.fn() });
    await fireEvent.click(await screen.findByTestId('leave-confirm'));
    expect(navigation.goto).toHaveBeenCalledWith('/categories');
  });

  it('asks with the one shared leave question, not with a copy of its own (UA-030)', async () => {
    await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Phishing drill notes' } });
    navigation.callback!({
      cancel: vi.fn(),
      willUnload: false,
      to: { url: new URL('http://x/categories') },
    });
    expect(await screen.findByText('Leave this page?')).toBeInTheDocument();
    // The question is drawn once, by the mounted LeaveGuard: its acts stand in the guard's row of acts, the way out
    // first, then the danger act.
    expect(screen.getAllByTestId('leave-confirm')).toHaveLength(1);
    const acts = screen.getByTestId('leave-stay').closest('.leave__acts');
    expect(acts).not.toBeNull();
    expect(acts).toContainElement(screen.getByTestId('leave-confirm'));
    expect(
      screen.getByText('What you typed is not saved anywhere yet. If you leave, it is lost.'),
    ).toBeInTheDocument();
  });

  it('does not ask while the form is empty', async () => {
    await open();
    await screen.findByTestId('new-document-sheet');
    const leaving = {
      cancel: vi.fn(),
      willUnload: false,
      to: { url: new URL('http://x/categories') },
    };
    navigation.callback!(leaving);
    expect(leaving.cancel).not.toHaveBeenCalled();
  });
});

describe('several document types', () => {
  const TWO = {
    'GET /api/v1/categories': {
      categories: [
        {
          id: 'test-note',
          generic: true,
          kinds: [
            { id: 'note', repository: REPOSITORY },
            { id: 'memo', repository: REPOSITORY },
          ],
        },
      ],
    },
  };

  it('asks which one, with a link for each', async () => {
    await open('workshop', null, TWO);
    expect(await screen.findByTestId('new-document-choice')).toBeInTheDocument();
    expect(screen.getByText('Which document type?')).toBeInTheDocument();
    expect(screen.getByTestId('choose-note')).toHaveAttribute('href', '/test-note/note/new');
    expect(screen.getByTestId('choose-memo')).toHaveTextContent('Memo');
  });

  it('opens the form of the one the address names', async () => {
    await open('workshop', 'note', TWO);
    expect(await screen.findByTestId('new-document-form')).toBeInTheDocument();
  });

  it('shows the not-found view for a type whose schema the server does not serve', async () => {
    await open('workshop', 'memo', TWO);
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });
});
