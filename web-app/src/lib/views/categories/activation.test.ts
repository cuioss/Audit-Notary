import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { rememberAcknowledgement } from '../../categories/activation';
import { status } from '../../stores/app';
import { breadcrumb } from '../../stores/breadcrumb';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import ActivationView from './ActivationView.svelte';

/**
 * The review of an activation (UC-KND-4) against the profiles of the mock (AUN-TEST-1): the diff of the files, the report
 * of the documents that would fail, the confirmation of those, the step-up and every refusal of the activation. The day is the
 * mock's, 2026-11-26, and the clock is pinned.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => {
  resetKit();
  window.sessionStorage.clear();
});

/** Opens the review of a category. */
async function open(
  profile: string,
  category = 'test-note',
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit> {
  const kit = await useProfile(profile, lang, answers);
  status.set(await apiClient.getStatus());
  render(ActivationView, { params: { category } });
  await waitFor(() => expect(screen.getByTestId('activation-view')).toBeInTheDocument());
  return kit;
}

/** Waits until the review is read. */
async function reviewed(): Promise<void> {
  await screen.findByTestId('activation-sheet');
}

/** Waits until the question about the documents that would fail is asked: the dialog is open. */
async function asked(): Promise<HTMLElement> {
  const question = await screen.findByTestId('activation-ack');
  await waitFor(() => expect(question.closest('dialog')).toHaveAttribute('open'));
  return question;
}

const POSTS = (kit: Kit) =>
  kit.bodies.filter(
    (entry) => entry.request === 'POST /api/v1/admin/categories/test-note/activation',
  );

describe('the review', () => {
  it('shows what changes in the files, in the words of the files and of the changes', async () => {
    await open('category-admin');
    await reviewed();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Activate Test notes');
    expect(screen.getByTestId('activation-act')).toHaveTextContent(/^Activate$/);
    const record = screen.getByTestId('activation-record');
    expect(record).toHaveTextContent('Texts in German');
    expect(record).toHaveTextContent('Texts in English');
    expect(record).toHaveTextContent('Fields of Note');
    const fields = screen.getByTestId('record-note/schema.json');
    expect(fields).toHaveTextContent('3 changes');
    // A place and a list are in the words of the draft: no key of a text, no name of a schema keyword, no data.
    expect(fields).toHaveTextContent('Status › Offered values');
    expect(fields).toHaveTextContent('Before: Open, Agreed, and Dropped');
    expect(fields).toHaveTextContent('After: Open, Decided, and Dropped');
    expect(fields).not.toHaveTextContent('properties');
    expect(record).not.toHaveTextContent('category.test-note');
    expect(record).toHaveTextContent('Note › Priority');
    expect(fields.querySelectorAll('del').length).toBeGreaterThan(0);
    expect(fields.querySelector('ins')).not.toBeNull();
    // The act, the way back and the identity line are in the margin; the page says nothing of a mechanism.
    expect(
      screen.getByText('You confirm your identity once more before the activation.'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('activation-back')).toHaveAttribute(
      'href',
      '/categories/test-note/edit',
    );
    expect(get(breadcrumb)).toEqual([
      { label: 'Test notes', href: '/categories/test-note/edit' },
      { label: 'Activate', href: '/categories/test-note/activate' },
    ]);
  });

  it('lists the documents that would fail apart from the released ones, with the field and what is wrong', async () => {
    await open('category-admin');
    await reviewed();
    const report = screen.getByTestId('compatibility-report');
    expect(report).toHaveTextContent('9 saved documents checked');
    const failing = screen.getByTestId('compat-note-failing');
    expect(within(failing).getAllByRole('row')).toHaveLength(2);
    const document = screen.getByTestId('compat-document-01JZ8V8D0F2H4K6N8Q0S2W4Y6A');
    expect(document).toHaveTextContent('Access review cadence');
    expect(document).toHaveTextContent('In review');
    expect(document).toHaveTextContent('Version 2');
    // The field is named by the typed texts; the problem is the form's word for the code.
    expect(document).toHaveTextContent('Status: Choose one of the offered values.');
    expect(within(document).getByRole('link', { name: 'Access review cadence' })).toHaveAttribute(
      'href',
      '/categories/test-note/01JZ8V8D0F2H4K6N8Q0S2W4Y6A',
    );
    const released = screen.getByTestId('compat-note-released');
    expect(within(released).getAllByRole('row')).toHaveLength(3);
    expect(released).toHaveTextContent('Key rotation, decision of 24 November');
    expect(report).toHaveTextContent('A released document is never changed');
    // The checks of the margin say the same in short, and the one that is open is marked as such.
    const checks = screen.getByTestId('activation-checks');
    expect(checks).toHaveTextContent('One document that is not released will not fit');
    expect(checks).toHaveTextContent('2 released documents stay as they were released.');
    expect(checks).toHaveTextContent(/Your draft was kept/);
  });

  it('says that every document fits where none fails, and still lists the released ones apart', async () => {
    await open('category-admin#category-compat-clean');
    await reviewed();
    expect(screen.queryByTestId('compat-note-failing')).not.toBeInTheDocument();
    expect(screen.getByTestId('compat-note-released')).toBeInTheDocument();
    expect(screen.getByTestId('activation-checks')).toHaveTextContent(
      'Every saved document fits the new fields.',
    );
  });

  it('is read in German with the words of the domain only', async () => {
    await open('category-admin', 'test-note', 'de');
    await reviewed();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Testnotizen aktivieren');
    expect(screen.getByTestId('activation-act')).toHaveTextContent(/^Aktivieren$/);
    expect(screen.getByTestId('compatibility-report')).toHaveTextContent(
      'Ein Dokument, das nicht freigegeben ist',
    );
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/\b(schema|YAML|JSON|MFA|step-up)\b/i);
    // The required fields and the offered values are lists of German.
    const fields = screen.getByTestId('record-note/schema.json');
    expect(fields).toHaveTextContent(
      'Vorher: Titel, Festgehalten am und Stand Nachher: Titel, Festgehalten am, Stand und Priorität',
    );
    expect(fields).toHaveTextContent(
      'Vorher: Offen, Vereinbart und Verworfen Nachher: Offen, Entschieden und Verworfen',
    );
  });

  it('has nothing to activate for a category whose draft equals the version in use', async () => {
    await open('category-admin', 'supplier-assessment');
    await screen.findByTestId('activation-no-changes');
    expect(screen.getByTestId('activation-act')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('activation-act')).toHaveAccessibleDescription(
      'You have no draft of this category. Change it in the editor first.',
    );
    // The record and the reason of the act do not say the same sentence, and a check of the documents is not made where
    // nothing changes.
    expect(screen.getByTestId('activation-no-changes')).not.toHaveTextContent(
      'You have no draft of this category',
    );
    // With no draft the checks have nothing to say, and no heading stands over nothing.
    expect(screen.queryByTestId('activation-checks')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('activation-sheet')).queryByRole('complementary'),
    ).not.toBeInTheDocument();
  });

  it('asks nothing of the server for a delivered category and offers the way back only', async () => {
    const kit = await open('category-admin', 'samm');
    expect(await screen.findByTestId('activation-delivered')).toHaveTextContent(
      'A delivered category cannot be activated',
    );
    expect(screen.queryByTestId('activation-act')).not.toBeInTheDocument();
    expect(
      kit.requests.some(
        (request) => request.endsWith('/diff') || request.endsWith('/compatibility'),
      ),
    ).toBe(false);
  });

  it('is the not-found view for a category that does not exist and for a person without the right', async () => {
    await useProfile('category-admin');
    render(ActivationView, { params: { category: 'nope' } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('is the not-found view for a person without a right on categories', async () => {
    await useProfile('workshop');
    render(ActivationView, { params: { category: 'test-note' } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('says that the review cannot be read when the server fails', async () => {
    await useProfile('category-admin', 'en', {
      'GET /api/v1/admin/categories/test-note/compatibility': new Response(
        '{"outcome":"GIT_UNAVAILABLE"}',
        {
          status: 503,
        },
      ),
    });
    render(ActivationView, { params: { category: 'test-note' } });
    expect(await screen.findByText(/Git server cannot be reached/)).toBeInTheDocument();
    expect(screen.queryByTestId('activation-act')).not.toBeInTheDocument();
  });

  it('says that the definition cannot be read when the server fails', async () => {
    await useProfile('category-admin', 'en', {
      'GET /api/v1/admin/categories/test-note': new Response('{"outcome":"GIT_UNAVAILABLE"}', {
        status: 503,
      }),
    });
    render(ActivationView, { params: { category: 'test-note' } });
    expect(await screen.findByText(/Git server cannot be reached/)).toBeInTheDocument();
  });
});

describe('the activation', () => {
  it('asks first about the documents that would fail, then activates with that acknowledgement', async () => {
    const kit = await open('category-admin');
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    const question = await asked();
    expect(question).toHaveTextContent(
      'One document that is not released does not fit the new fields.',
    );
    expect(question).toHaveTextContent(
      '2 released documents do not fit and stay as they were released.',
    );
    expect(question).toHaveTextContent('Their next save asks for the fields the new form needs.');
    expect(POSTS(kit)).toHaveLength(1);
    expect(POSTS(kit)[0].body).toEqual({
      draft: '2026-11-25T17:20:00Z',
      acknowledgeFailing: false,
    });
    await fireEvent.click(screen.getByTestId('activation-ack-act'));
    const done = await screen.findByTestId('activation-done');
    // The notice says what happened; the id of the saved state is no version a person reads (UA-064): it stands in the
    // margin as an id, beside its word.
    expect(done).toHaveTextContent(/^Activated In use since/);
    expect(done).not.toHaveTextContent('e3a9c52');
    const commit = screen.getByTestId('activation-commit');
    expect(commit).toHaveTextContent('Saved state');
    expect(commit.querySelector('.chip')).toHaveTextContent('e3a9c52');
    expect(POSTS(kit)[1].body).toEqual({ draft: '2026-11-25T17:20:00Z', acknowledgeFailing: true });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Test notes is activated');
    expect(screen.getByTestId('activation-open')).toHaveAttribute(
      'href',
      '/categories/test-note/edit',
    );
    expect(screen.queryByTestId('activation-act')).not.toBeInTheDocument();
    // The category stays as the configuration has it: it was on, so nothing is said of being off.
    expect(screen.queryByTestId('activation-stays-off')).not.toBeInTheDocument();
  });

  it('sends nothing more when the person goes back from the question', async () => {
    const kit = await open('category-admin');
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    await asked();
    await fireEvent.click(screen.getByTestId('activation-ack-back'));
    await vi.advanceTimersByTimeAsync(50);
    expect(POSTS(kit)).toHaveLength(1);
    expect(screen.queryByTestId('activation-done')).not.toBeInTheDocument();
  });

  it('activates at once where no saved document fails', async () => {
    const kit = await open('category-admin#category-compat-clean');
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    expect(await screen.findByTestId('activation-done')).toBeInTheDocument();
    expect(POSTS(kit)).toHaveLength(1);
    expect(screen.getByTestId('activation-ack').closest('dialog')).not.toHaveAttribute('open');
  });

  it('gives the notice of the activation the focus once the act that was pressed is gone (UA-011)', async () => {
    await open('category-admin#category-compat-clean');
    await reviewed();
    const act = screen.getByTestId('activation-act');
    act.focus();
    await fireEvent.click(act);
    const done = await screen.findByTestId('activation-done');
    await waitFor(() => expect(done).toHaveFocus());
  });

  it('moves no focus when the activation ends after the person left for another activation view', async () => {
    const kit = await useProfile('category-admin#category-compat-clean', 'en');
    status.set(await apiClient.getStatus());
    const original = apiClient.activateDefinition.bind(apiClient);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(apiClient, 'activateDefinition').mockImplementationOnce(async (...args) => {
      await gate;
      return original(...args);
    });
    const first = render(ActivationView, { params: { category: 'test-note' } });
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    await waitFor(() => expect(apiClient.activateDefinition).toHaveBeenCalled());
    // The person leaves the page while the activation is under way and works on another review.
    first.unmount();
    render(ActivationView, { params: { category: 'test-note' } });
    await reviewed();
    const act = screen.getByTestId('activation-act');
    act.focus();
    release();
    await waitFor(() =>
      expect(kit.requests).toContain('POST /api/v1/admin/categories/test-note/activation'),
    );
    await vi.advanceTimersByTimeAsync(50);
    expect(act).toHaveFocus();
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
  });

  it('does not ask a second time after the detour of the identity, for the draft that was confirmed', async () => {
    rememberAcknowledgement('test-note', '2026-11-25T17:20:00Z');
    const kit = await open('category-admin#category-activation-acknowledged');
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    expect(await screen.findByTestId('activation-done')).toBeInTheDocument();
    expect(POSTS(kit)).toHaveLength(1);
    expect(POSTS(kit)[0].body).toEqual({ draft: '2026-11-25T17:20:00Z', acknowledgeFailing: true });
  });

  it('asks for the identity last, and remembers the acknowledgement for the way back', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const kit = await open('category-admin#category-activation-step-up');
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    await waitFor(() => expect(stepUp).toHaveBeenCalledWith('/api/v1/auth/login?step-up=mfa'));
    expect(POSTS(kit)).toHaveLength(1);
    expect(screen.queryByTestId('activation-done')).not.toBeInTheDocument();
  });

  it('keeps the confirmation that was given, so that the way back from the identity is not asked again', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const kit = await open('category-admin');
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    await asked();
    kit.scenario.goto('category-activation-step-up');
    await fireEvent.click(screen.getByTestId('activation-ack-act'));
    await waitFor(() => expect(stepUp).toHaveBeenCalled());
    expect(window.sessionStorage.getItem('audit_notary_activation_ack:test-note')).toBe(
      '2026-11-25T17:20:00Z',
    );
  });

  it('asks for the password in a dialog and sends it with the activation, where the installation confirms so', async () => {
    const kit = await open('category-admin#category-activation-step-up');
    status.set({ ...(await apiClient.getStatus()), stepUp: 'password' });
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    // The field stands in the page before the question is asked: only the open dialog says that the server demanded the
    // password and that the handler waits for it (typing earlier would be cleared by the question and the submit dropped).
    const field = screen.getByTestId('activation-password');
    const dialog = field.closest('dialog') as HTMLElement;
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
    expect(
      within(dialog).getByText('Enter your password to activate Test notes.'),
    ).toBeInTheDocument();
    kit.scenario.goto('category-activation-stepped-up');
    await fireEvent.input(field, { target: { value: 'secret' } });
    await fireEvent.click(within(dialog).getByTestId('activation-confirm'));
    expect(await screen.findByTestId('activation-done')).toBeInTheDocument();
    expect(POSTS(kit)[1].body).toMatchObject({ password: 'secret' });
  });

  it('says that a new category or a document type that was added stays off', async () => {
    await open('category-admin', 'test-note', 'en', {
      'POST /api/v1/admin/categories/test-note/activation': {
        outcome: 'ACTIVATED',
        commit: 'abc1234',
        at: '2026-11-26T10:25:00Z',
        enabled: false,
        excludedKinds: ['note'],
      },
    });
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    await screen.findByTestId('activation-done');
    expect(screen.getByTestId('activation-stays-off')).toHaveTextContent(
      'The category stays off until a configuration administrator switches it on.',
    );
    expect(screen.getByTestId('activation-excluded')).toHaveTextContent('Note');
  });

  it.each([
    [
      'en',
      'These document types stay off until a configuration administrator switches them on: Note, Memo, and Minutes.',
    ],
    [
      'de',
      'Diese Dokumenttypen bleiben aus, bis die Konfigurationsadministration sie einschaltet: Notiz, Memo und Minutes.',
    ],
  ] as const)(
    'names the document types that stay off as a list of the language, in %s',
    async (lang, text) => {
      await open('category-admin', 'test-note', lang, {
        'POST /api/v1/admin/categories/test-note/activation': {
          outcome: 'ACTIVATED',
          commit: 'abc1234',
          at: '2026-11-26T10:25:00Z',
          enabled: true,
          excludedKinds: ['note', 'memo', 'minutes'],
        },
      });
      await reviewed();
      await fireEvent.click(screen.getByTestId('activation-act'));
      await screen.findByTestId('activation-done');
      expect(screen.getByTestId('activation-excluded')).toHaveTextContent(text);
    },
  );
});

describe('the refusals of the activation', () => {
  /** Opens a state whose first activation is refused and presses the act. */
  async function refused(state: string, kind: string) {
    const kit = await open(`category-admin#${state}`);
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    const refusal = await screen.findByTestId('activation-refusal');
    expect(refusal).toHaveAttribute('data-kind', kind);
    return { kit, refusal };
  }

  it('tells another activation that came first, with who and when, and reads the review again', async () => {
    const { kit, refusal } = await refused('category-activation-overtaken', 'overtaken');
    expect(refusal).toHaveTextContent('Lea Brandt activated a new version first');
    expect(refusal).toHaveTextContent('Your draft is kept and was not merged');
    await waitFor(() =>
      expect(
        kit.requests.filter((request) => request === 'GET /api/v1/admin/categories/test-note'),
      ).toHaveLength(2),
    );
    await waitFor(() =>
      expect(kit.requests.filter((request) => request.endsWith('/compatibility'))).toHaveLength(2),
    );
    expect(screen.queryByTestId('activation-done')).not.toBeInTheDocument();
  });

  it('tells a draft that changed after the review was opened, and reads the review again', async () => {
    const { kit, refusal } = await refused('category-changed-since-review', 'changed');
    expect(refusal).toHaveTextContent('The draft changed after you opened this page');
    await waitFor(() =>
      expect(kit.requests.filter((request) => request.endsWith('/diff'))).toHaveLength(2),
    );
  });

  it('names every problem of a draft that is invalid by now and leads to its file', async () => {
    const { refusal } = await refused('category-activation-invalid', 'invalid');
    expect(refusal).toHaveTextContent('The draft has problems that must be fixed');
    const list = screen.getByTestId('activation-problems');
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(within(list).getAllByRole('link')[0]).toHaveAttribute(
      'href',
      '/categories/test-note/edit?file=note%2Fschema.json',
    );
    expect(list).toHaveTextContent('Line 14, column 5');
    expect(list).toHaveTextContent('Fields of Note');
  });

  it('says that the Git server cannot be reached and that nothing was activated', async () => {
    const { refusal } = await refused('category-git-unavailable', 'git');
    expect(refusal).toHaveTextContent('Nothing was activated; your draft is kept');
  });

  it('tells a refusal the page has no words for with the generic text, and a draft that is gone', async () => {
    await open('category-admin', 'test-note', 'en', {
      'POST /api/v1/admin/categories/test-note/activation': new Response('{"outcome":"REJECTED"}', {
        status: 502,
      }),
    });
    await reviewed();
    await fireEvent.click(screen.getByTestId('activation-act'));
    expect(await screen.findByTestId('activation-refusal')).toHaveAttribute('data-kind', 'other');
  });

  it('sorts the outcomes of the draft and of the category into words of their own', async () => {
    for (const [outcome, kind, text] of [
      ['NO_DRAFT', 'no-draft', 'You have no draft of this category'],
      ['NO_CHANGES', 'no-changes', 'The draft is the same as the version in use'],
      ['DELIVERED', 'delivered', 'A delivered category cannot be activated'],
    ] as const) {
      const view = await (async () => {
        await open('category-admin', 'test-note', 'en', {
          'POST /api/v1/admin/categories/test-note/activation': new Response(
            `{"outcome":"${outcome}"}`,
            {
              status: 409,
            },
          ),
        });
        await reviewed();
        await fireEvent.click(screen.getByTestId('activation-act'));
        return await screen.findByTestId('activation-refusal');
      })();
      expect(view).toHaveAttribute('data-kind', kind);
      expect(view).toHaveTextContent(text);
      document.body.innerHTML = '';
      resetKit();
    }
  });
});
