import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryList } from '../../documents/categories';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import DocumentsView from '../documents/DocumentsView.svelte';
import DefinitionsSection from './DefinitionsSection.svelte';

/**
 * The section *Definitions* of the lens Documents and the act that starts a category (UC-KND-2, UC-KND-3), against the
 * profiles `category-admin`, `config-admin` and `workshop` of the mock (AUN-TEST-1). The day is the mock's, 2026-11-26.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => {
  resetKit();
  categoryList.set(null);
});

/** Opens the lens with a profile. */
async function openLens(
  profile: string,
  route = 'categories',
  params: Record<string, string> = {},
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang, answers);
  const onnavigate = vi.fn();
  render(DocumentsView, { route, params, onnavigate });
  return { ...kit, onnavigate };
}

describe('the definitions of the lens Documents', () => {
  it('lists every category in the order of the server: delivered or custom, on or off, with its counts', async () => {
    await openLens('category-admin');
    const list = await screen.findByTestId('definition-list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(7);
    const samm = screen.getByTestId('definition-samm');
    expect(samm).toHaveAttribute('href', '/categories/samm/edit');
    expect(samm).toHaveTextContent('Delivered');
    expect(samm).toHaveTextContent('On');
    expect(samm).toHaveTextContent('2 document types');
    expect(samm).toHaveTextContent('10 documents');
    const note = screen.getByTestId('definition-test-note');
    expect(note).toHaveTextContent('Custom');
    expect(note).toHaveTextContent('One document type');
    expect(note).toHaveTextContent('9 documents');
    // The draft of the caller is told on its row, and only there.
    expect(note).toHaveTextContent('Your draft is kept');
    expect(samm).not.toHaveTextContent('Your draft');
    const minutes = screen.getByTestId('definition-meeting-minutes');
    expect(minutes).toHaveTextContent('Off');
    expect(minutes).toHaveTextContent('2 documents');
    expect(screen.getByTestId('definition-supplier-assessment')).toHaveTextContent('No documents');
    expect(screen.getByRole('heading', { name: 'Definitions' })).toBeInTheDocument();
  });

  it('keeps the documents of the category above it and stays when the lens has only one category', async () => {
    const { onnavigate } = await openLens('category-admin');
    await screen.findByTestId('definition-list');
    expect(screen.getByTestId('category-list')).toBeInTheDocument();
    // The one generic category is not opened for an administrator: the definitions stay in the first column.
    await vi.advanceTimersByTimeAsync(50);
    expect(onnavigate).not.toHaveBeenCalled();
  });

  it('is read in German with the words of the domain only', async () => {
    await openLens('category-admin', 'categories', {}, 'de');
    const samm = await screen.findByTestId('definition-samm');
    expect(samm).toHaveTextContent('Mitgeliefert');
    expect(samm).toHaveTextContent('2 Dokumenttypen');
    expect(screen.getByTestId('definition-meeting-minutes')).toHaveTextContent('Aus');
    expect(screen.getByRole('heading', { name: 'Definitionen' })).toBeInTheDocument();
    expect(screen.getByTestId('definition-new')).toHaveTextContent('Neue Kategorie');
  });

  it('is the place of a configuration administrator too, who has no category to open', async () => {
    await openLens('config-admin');
    const list = await screen.findByTestId('definition-list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByText('No document categories')).toBeInTheDocument();
    // A draft is the caller's own: this person has none.
    expect(screen.getByTestId('definition-test-note')).not.toHaveTextContent('Your draft');
  });

  it('is not offered to a person without a right on categories', async () => {
    const { requests } = await openLens('workshop');
    await screen.findByTestId('category-list');
    expect(screen.queryByTestId('definitions')).not.toBeInTheDocument();
    expect(requests.some((request) => request.includes('/admin/'))).toBe(false);
  });

  it('keeps the definitions when a category is opened', async () => {
    await openLens('category-admin', 'categories.category', { category: 'test-note' });
    await screen.findByTestId('definition-list');
    expect(screen.getByTestId('category-test-note')).toHaveAttribute('aria-current', 'page');
  });
});

describe('the section when the list cannot be read', () => {
  it('tells a refusal in words and offers no new category', async () => {
    await useProfile('category-admin', 'en', {
      'GET /api/v1/admin/categories': new Response('{"outcome":"FORBIDDEN"}', { status: 403 }),
    });
    render(DefinitionsSection, { onnavigate: vi.fn() });
    expect(await screen.findByTestId('definitions-forbidden')).toHaveTextContent(
      'You may not see the definitions',
    );
    expect(screen.queryByTestId('definition-new')).not.toBeInTheDocument();
  });

  it('says that the Git server cannot be reached, and reads again on the retry', async () => {
    const kit = await useProfile('category-admin', 'en', {
      'GET /api/v1/admin/categories': new Response('{"outcome":"GIT_UNAVAILABLE"}', {
        status: 503,
      }),
    });
    render(DefinitionsSection, { onnavigate: vi.fn() });
    const failure = await screen.findByTestId('definitions-failure');
    expect(failure).toHaveTextContent('Git server');
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/admin/categories'),
    ).toHaveLength(1);
    await fireEvent.click(within(failure).getByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(
        kit.requests.filter((request) => request === 'GET /api/v1/admin/categories'),
      ).toHaveLength(2),
    );
  });

  it('reads the list again when a category was activated or a configuration applied', async () => {
    const kit = await openLens('category-admin');
    await screen.findByTestId('definition-list');
    const before = kit.requests.filter(
      (request) => request === 'GET /api/v1/admin/categories',
    ).length;
    kit.emit('category-activated', { category: 'test-note', commit: 'e3a9c52' });
    await waitFor(() =>
      expect(
        kit.requests.filter((request) => request === 'GET /api/v1/admin/categories'),
      ).toHaveLength(before + 1),
    );
    kit.emit('document-saved', {});
    kit.emit('configuration-applied', { commit: 'x' });
    await waitFor(() =>
      expect(
        kit.requests.filter((request) => request === 'GET /api/v1/admin/categories'),
      ).toHaveLength(before + 2),
    );
  });
});

describe('the new category', () => {
  /** Opens the dialog of the section. */
  async function openDialog(profile = 'category-admin', lang: 'en' | 'de' = 'en') {
    const kit = await useProfile(profile, lang);
    const onnavigate = vi.fn();
    render(DefinitionsSection, { onnavigate });
    await screen.findByTestId('definition-list');
    await fireEvent.click(screen.getByTestId('definition-new'));
    return { ...kit, onnavigate, form: await screen.findByTestId('new-category-form') };
  }

  it('creates a blank category: the id alone, then the editor of the draft', async () => {
    const { bodies, onnavigate, form } = await openDialog();
    expect(within(form).getByText(/only you see/)).toBeInTheDocument();
    expect(screen.getByTestId('new-category-submit')).toHaveTextContent('Create category');
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'access-review' },
    });
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    await waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/categories/access-review/edit'));
    expect(bodies.find((entry) => entry.request === 'POST /api/v1/admin/categories')?.body).toEqual(
      {
        id: 'access-review',
      },
    );
  });

  it('copies a category the person chooses, and says what the copy does with the document types', async () => {
    const { bodies, onnavigate } = await openDialog();
    const choice = screen.getByLabelText('Copy of');
    await fireEvent.change(choice, { target: { value: 'test-note' } });
    expect(screen.getByText(/Every document type of the copy gets the new id/)).toBeInTheDocument();
    expect(screen.getByTestId('new-category-submit')).toHaveTextContent('Create the copy');
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'access-review' },
    });
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    await waitFor(() => expect(onnavigate).toHaveBeenCalled());
    expect(bodies.find((entry) => entry.request === 'POST /api/v1/admin/categories')?.body).toEqual(
      {
        id: 'access-review',
        copyOf: 'test-note',
      },
    );
  });

  it('asks for an id of the right form before it sends anything', async () => {
    const { requests } = await openDialog();
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    expect(screen.getByText('Enter an id for the new category.')).toBeInTheDocument();
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'No Good' },
    });
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    expect(
      screen.getByText(/Use lower-case letters, digits and hyphens, starting with/),
    ).toBeInTheDocument();
    expect(requests.some((request) => request.startsWith('POST'))).toBe(false);
  });

  it('tells an id that is taken at the field, and a form the server refused in the words of the id', async () => {
    const kit = await useProfile('category-admin#category-id-taken');
    const onnavigate = vi.fn();
    render(DefinitionsSection, { onnavigate });
    await screen.findByTestId('definition-list');
    await fireEvent.click(screen.getByTestId('definition-new'));
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'samm' },
    });
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    expect(await screen.findByText(/A category with this id exists already/)).toBeInTheDocument();
    expect(onnavigate).not.toHaveBeenCalled();
    kit.scenario.goto('category-create-invalid');
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    expect(
      await screen.findByText(/Use lower-case letters, digits and hyphens, starting with/),
    ).toBeInTheDocument();
  });

  it('tells a category to copy that is gone, and any other refusal, above the form', async () => {
    const kit = await openDialog();
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'x1' },
    });
    const missing = new Response('{"outcome":"NOT_FOUND"}', { status: 404 });
    vi.stubGlobal('fetch', async () => missing.clone());
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    expect(await screen.findByText(/The category to copy no longer exists/)).toBeInTheDocument();
    vi.stubGlobal('fetch', async () => new Response('{"outcome":"FORBIDDEN"}', { status: 403 }));
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    await waitFor(() => expect(screen.getAllByTestId('notice').length).toBeGreaterThan(0));
    expect(kit.onnavigate).not.toHaveBeenCalled();
  });

  it('creates the category on the save key exactly as its create act does', async () => {
    const { bodies, onnavigate, form } = await openDialog();
    const submit = screen.getByTestId('new-category-submit');
    await waitFor(() => expect(submit).toHaveAttribute('aria-keyshortcuts', 'Meta+S Control+S'));
    const field = screen.getByLabelText('Id of the new category');
    // An id of the wrong form: the key runs the act, and the act refuses it as a click does.
    await fireEvent.input(field, { target: { value: 'No Good' } });
    expect(await fireEvent.keyDown(field, { key: 's', ctrlKey: true })).toBe(false);
    expect(
      screen.getByText(/Use lower-case letters, digits and hyphens, starting with/),
    ).toBeInTheDocument();
    expect(onnavigate).not.toHaveBeenCalled();

    await fireEvent.input(field, { target: { value: 'access-review' } });
    await fireEvent.keyDown(field, { key: 's', metaKey: true });
    await waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/categories/access-review/edit'));
    expect(bodies.filter((entry) => entry.request === 'POST /api/v1/admin/categories')).toEqual([
      expect.objectContaining({ body: { id: 'access-review' } }),
    ]);
    // The key saved without asking: the dialog closed and no discard question was drawn.
    await waitFor(() => expect(form.closest('dialog')).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
  });

  it('keeps the native submit of Return', async () => {
    const { bodies, onnavigate, form } = await openDialog();
    const field = screen.getByLabelText('Id of the new category');
    await fireEvent.input(field, { target: { value: 'access-review' } });
    // The dialog leaves Return to the browser, whose implicit submission sends the form (HTML, 4.10.21.2 Implicit
    // submission); jsdom does not perform it, so the submit that follows stands for it.
    expect(await fireEvent.keyDown(field, { key: 'Enter' })).toBe(true);
    await fireEvent.submit(form);
    await waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/categories/access-review/edit'));
    expect(bodies.find((entry) => entry.request === 'POST /api/v1/admin/categories')?.body).toEqual(
      { id: 'access-review' },
    );
  });

  it('asks before Escape closes it with a typed id, while an empty one closes at once', async () => {
    const { form } = await openDialog();
    const empty = form.closest('dialog') as HTMLDialogElement;
    // Empty: Escape stays the browser's own close request, and Cancel closes without asking.
    expect(
      await fireEvent.keyDown(screen.getByLabelText('Id of the new category'), { key: 'Escape' }),
    ).toBe(true);
    await fireEvent.click(screen.getByTestId('new-category-cancel'));
    await waitFor(() => expect(empty).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();

    await fireEvent.click(screen.getByTestId('definition-new'));
    const field = screen.getByLabelText('Id of the new category');
    const dialog = field.closest('dialog') as HTMLDialogElement;
    await fireEvent.input(field, { target: { value: 'access-review' } });
    expect(await fireEvent.keyDown(field, { key: 'Escape' })).toBe(false);
    const keep = await within(dialog).findByTestId('dialog-discard-keep');
    await waitFor(() => expect(keep).toHaveFocus());
    await fireEvent.click(keep);
    await waitFor(() => expect(keep.closest('dialog')).not.toHaveAttribute('open'));
    expect(dialog).toHaveAttribute('open');
    expect(field).toHaveValue('access-review');
  });

  it('ignores the answer of a create that was discarded while it was still pending', async () => {
    const { onnavigate } = await openDialog();
    const real = globalThis.fetch;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let answered: () => void = () => {};
    const sent = new Promise<void>((resolve) => {
      answered = resolve;
    });
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method !== 'POST') return real(input, init);
      await gate;
      const response = await real(input, init);
      answered();
      return response;
    });
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'access-review' },
    });
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    // The request is out: the person gives up and discards what was typed.
    await fireEvent.click(screen.getByTestId('new-category-cancel'));
    await fireEvent.click(await screen.findByTestId('dialog-discard-confirm'));
    await waitFor(() =>
      expect(screen.getByTestId('new-category-form').closest('dialog')).not.toHaveAttribute('open'),
    );
    release();
    await sent;
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onnavigate).not.toHaveBeenCalled();
    // The dialog is the person's again: empty, and its create act can be taken.
    await fireEvent.click(screen.getByTestId('definition-new'));
    expect(screen.getByLabelText('Id of the new category')).toHaveValue('');
    expect(screen.getByTestId('new-category-submit')).not.toHaveAttribute('aria-disabled');
  });

  /**
   * Holds the answer of the create request back until `release` is called.
   * @param refusal the answer to send instead of the server's own, or `undefined` for the real one
   * @returns `release`, which lets the answer through, and `answered`, which settles once it was handed out
   */
  function holdTheCreate(refusal?: Response) {
    const real = globalThis.fetch;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let handedOut: () => void = () => {};
    const answered = new Promise<void>((resolve) => {
      handedOut = resolve;
    });
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method !== 'POST') return real(input, init);
      await gate;
      const response = refusal ?? (await real(input, init));
      handedOut();
      return response;
    });
    return { release, answered };
  }

  /**
   * Holds back the close of the dialog, as the queued `close` event of the native element is: what the person did
   * before it is done, the dialog is still open. `finish` lets the close through.
   * @param dialog the dialog element
   * @returns `finish`, which closes the element as it does
   */
  function holdTheClose(dialog: HTMLDialogElement) {
    const close = dialog.close.bind(dialog);
    let requested = false;
    dialog.close = () => {
      requested = true;
    };
    return {
      finish() {
        dialog.close = close;
        if (requested) close();
      },
    };
  }

  it.each([
    ['the answer of the server', undefined],
    ['a refusal', new Response('{"outcome":"FORBIDDEN"}', { status: 403 })],
  ])(
    'ignores %s that arrives after Discard changes but before the dialog has closed',
    async (_, refusal) => {
      const { onnavigate } = await openDialog();
      const dialog = screen.getByTestId('new-category-form').closest('dialog') as HTMLDialogElement;
      const { release, answered } = holdTheCreate(refusal?.clone());
      await fireEvent.input(screen.getByLabelText('Id of the new category'), {
        target: { value: 'access-review' },
      });
      await fireEvent.click(screen.getByTestId('new-category-submit'));
      const closing = holdTheClose(dialog);
      await fireEvent.click(screen.getByTestId('new-category-cancel'));
      await fireEvent.click(await screen.findByTestId('dialog-discard-confirm'));
      // "Discard changes" is chosen and the close event of the dialog has not run: the answer arrives in between.
      expect(dialog).toHaveAttribute('open');
      release();
      await answered;
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(onnavigate).not.toHaveBeenCalled();
      expect(screen.queryByTestId('notice')).toBeNull();
      expect(screen.queryByText(/A category with this id exists already/)).toBeNull();
      // The close goes through; the dialog is the person's again, empty and free to create.
      closing.finish();
      await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
      expect(onnavigate).not.toHaveBeenCalled();
      await fireEvent.click(screen.getByTestId('definition-new'));
      expect(screen.getByLabelText('Id of the new category')).toHaveValue('');
      expect(screen.getByTestId('new-category-submit')).not.toHaveAttribute('aria-disabled');
    },
  );

  it('still navigates when the answer arrives while the question is open and the person keeps on editing', async () => {
    const { onnavigate } = await openDialog();
    const { release, answered } = holdTheCreate();
    await fireEvent.input(screen.getByLabelText('Id of the new category'), {
      target: { value: 'access-review' },
    });
    await fireEvent.click(screen.getByTestId('new-category-submit'));
    await fireEvent.click(screen.getByTestId('new-category-cancel'));
    await screen.findByTestId('dialog-discard-keep');
    release();
    await answered;
    // Nothing was discarded: the create the person waited for goes on to the editor of the draft.
    await waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/categories/access-review/edit'));
  });

  it('forgets what was typed when it is cancelled, and is read in German', async () => {
    await openDialog('category-admin', 'de');
    expect(screen.getByLabelText('Kennung der neuen Kategorie')).toBeInTheDocument();
    await fireEvent.input(screen.getByLabelText('Kennung der neuen Kategorie'), {
      target: { value: 'abc' },
    });
    await fireEvent.click(screen.getByTestId('new-category-cancel'));
    // A typed id is kept nowhere else, so Cancel asks first; discarding closes the dialog.
    await fireEvent.click(await screen.findByTestId('dialog-discard-confirm'));
    await waitFor(() =>
      expect(screen.getByTestId('new-category-form').closest('dialog')).not.toHaveAttribute('open'),
    );
    await fireEvent.click(screen.getByTestId('definition-new'));
    expect(screen.getByLabelText('Kennung der neuen Kategorie')).toHaveValue('');
    expect(screen.getByTestId('new-category-submit')).toHaveTextContent('Kategorie anlegen');
  });
});
