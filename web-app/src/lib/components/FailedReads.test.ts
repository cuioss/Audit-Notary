import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import { currentLocale, messagesStore } from '../i18n';
import { ReadFailures } from '../reads/failures.svelte';
import { ANNOUNCE_DELAY_MS, announcements, clearAnnouncements } from '../shell/announcer.svelte';
import FailedReadsInPage from '../test/FailedReadsInPage.svelte';
import { mockMessages } from '../test/scenarioFetch';

/**
 * The notice of the failed reads of a lens (AUN-WEB-3): what it says for one failure and for several, and where the focus
 * goes when it goes. What each lens reads is walked through in `views/failedReads.test.ts`.
 */
type Load = 'scope' | 'model';

const SCOPE = 'The scope “payments” could not be read.';
const MODEL = 'The SAMM model 2.1 could not be read.';
const GIT = 'The Git server cannot be reached.';
const NETWORK = 'There is no connection to Audit Notary.';

const gitDown = () => new ApiError('GIT_UNAVAILABLE', 503);

/** Waits longer than the pause of the announcer, so that a text that was accepted is written. */
const pause = () => new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 3));

/** What the retry of each read does; a test sets it before it takes the act. */
let answer: Record<Load, () => unknown>;
let reads: ReadFailures<Load>;

const failScope = (error: unknown = gitDown()) =>
  reads.fail('scope', error, () => ({ scope: 'payments' }));
const failModel = (error: unknown = gitDown()) =>
  reads.fail('model', error, () => ({ version: '2.1' }));

beforeEach(() => {
  currentLocale.set('en');
  messagesStore.set(mockMessages('en'));
  clearAnnouncements();
  answer = { scope: () => failScope(), model: () => failModel() };
  reads = new ReadFailures<Load>({
    scope: { text: 'read.failed.samm.scope', again: async () => answer.scope() },
    model: { text: 'read.failed.samm.model', again: async () => answer.model() },
  });
});
afterEach(clearAnnouncements);

describe('FailedReads', () => {
  it('draws and says nothing while no read failed', async () => {
    render(FailedReadsInPage, { reads });
    await pause();
    expect(screen.queryByTestId('reads-failed')).toBeNull();
    expect(announcements.assertive).toEqual([]);
  });

  it('says one failure as its sentence and its reason, without a list', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    const notice = await screen.findByTestId('reads-failed');
    expect(notice).toHaveTextContent(`${SCOPE} ${GIT} Try again`);
    expect(screen.queryByRole('list')).toBeNull();
    await vi.waitFor(() => expect(announcements.assertive).toEqual([SCOPE, GIT]));
  });

  it('lists several failures in the order of the reads and says the reason they share once', async () => {
    render(FailedReadsInPage, { reads });
    failModel();
    failScope();
    await screen.findByTestId('read-failed-model');
    expect(screen.getAllByRole('listitem').map((item) => item.textContent?.trim())).toEqual([
      SCOPE,
      MODEL,
    ]);
    const notice = screen.getByTestId('reads-failed');
    expect(notice).toHaveTextContent('Some of this page could not be read');
    expect(notice.textContent?.split(GIT)).toHaveLength(2);
  });

  it('gives each failure its own reason where the reasons differ', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    failModel(new ApiError('NETWORK', 0));
    expect(await screen.findByTestId('read-failed-scope')).toHaveTextContent(`${SCOPE} ${GIT}`);
    expect(screen.getByTestId('read-failed-model')).toHaveTextContent(`${MODEL} ${NETWORK}`);
  });

  it('says a failure that joins another, and not the first one again', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    await vi.waitFor(() => expect(announcements.assertive).toEqual([SCOPE, GIT]));
    failModel();
    await vi.waitFor(() => expect(announcements.assertive).toEqual([MODEL, GIT]));
  });

  it('keeps silent when a read that nobody asked for again fails with the same words', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    await vi.waitFor(() => expect(announcements.assertive).toEqual([SCOPE, GIT]));
    clearAnnouncements();
    failScope();
    await pause();
    expect(announcements.assertive).toEqual([]);
  });

  it('says a retry that fails for another reason once', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    await vi.waitFor(() => expect(announcements.assertive).toEqual([SCOPE, GIT]));
    clearAnnouncements();
    const written = vi.fn();
    answer.scope = () => {
      written();
      failScope(new ApiError('NETWORK', 0));
    };
    await fireEvent.click(screen.getByTestId('reads-retry'));
    await vi.waitFor(() => expect(announcements.assertive).toEqual([SCOPE, NETWORK]));
    clearAnnouncements();
    await pause();
    expect(announcements.assertive).toEqual([]);
    expect(written).toHaveBeenCalledTimes(1);
  });

  it('repeats the reads that failed only', async () => {
    const model = vi.fn();
    answer.model = model;
    render(FailedReadsInPage, { reads });
    failScope();
    await fireEvent.click(await screen.findByTestId('reads-retry'));
    await vi.waitFor(() => expect(announcements.assertive).toEqual([SCOPE, GIT]));
    expect(model).not.toHaveBeenCalled();
  });

  it('moves the focus to the content once the last failure is gone', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    failModel();
    const again = await screen.findByTestId('reads-retry');
    again.focus();
    answer.scope = () => reads.succeed('scope');
    await fireEvent.click(again);
    await vi.waitFor(() => expect(screen.queryByTestId('read-failed-scope')).toBeNull());
    expect(again).toHaveFocus();
    answer.model = () => reads.succeed('model');
    await fireEvent.click(again);
    await vi.waitFor(() => expect(screen.getByTestId('content')).toHaveFocus());
    expect(screen.queryByTestId('reads-failed')).toBeNull();
  });

  it('moves the focus to the refusal that answered the retry', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    const again = await screen.findByTestId('reads-retry');
    again.focus();
    answer.scope = () => reads.refuse('scope');
    await fireEvent.click(again);
    await vi.waitFor(() => expect(screen.getByTestId('refusal')).toHaveFocus());
  });

  it('moves the focus to the content when a read nobody asked for again takes the failure away', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    (await screen.findByTestId('reads-retry')).focus();
    reads.succeed('scope');
    await vi.waitFor(() => expect(screen.getByTestId('content')).toHaveFocus());
  });

  it('counts a browser that gives a clicked button no focus as on the act', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    const again = await screen.findByTestId('reads-retry');
    expect(document.body).toHaveFocus();
    answer.scope = () => reads.succeed('scope');
    await fireEvent.click(again);
    await vi.waitFor(() => expect(screen.getByTestId('content')).toHaveFocus());
  });

  it('leaves the focus where the person moved it, and on the page while nobody took the act', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    await screen.findByTestId('reads-failed');
    reads.succeed('scope');
    await pause();
    expect(document.body).toHaveFocus();
    failScope();
    await screen.findByTestId('reads-failed');
    const elsewhere = screen.getByTestId('elsewhere');
    elsewhere.focus();
    answer.scope = () => reads.succeed('scope');
    await fireEvent.click(screen.getByTestId('reads-retry'));
    await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
    await pause();
    expect(elsewhere).toHaveFocus();
  });

  it('says nothing of an older retry, and nothing after the page is gone', async () => {
    const view = render(FailedReadsInPage, { reads });
    failScope();
    await vi.waitFor(() => expect(announcements.assertive).toEqual([SCOPE, GIT]));
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    answer.scope = () => gate;
    await fireEvent.click(screen.getByTestId('reads-retry'));
    view.unmount();
    clearAnnouncements();
    release();
    await pause();
    expect(announcements.assertive).toEqual([]);
  });

  it('takes back what still waits to be said when the page goes', async () => {
    const view = render(FailedReadsInPage, { reads });
    failScope();
    await screen.findByTestId('reads-failed');
    view.unmount();
    await pause();
    expect(announcements.assertive).toEqual([]);
  });

  it('names a failure in the language of the page', async () => {
    render(FailedReadsInPage, { reads });
    failScope();
    await screen.findByTestId('reads-failed');
    currentLocale.set('de');
    messagesStore.set(mockMessages('de'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('reads-failed')).toHaveTextContent(
        'Der Bereich „payments“ konnte nicht gelesen werden. Der Git-Server ist nicht erreichbar.',
      ),
    );
  });
});

describe('the reason of a failed read', () => {
  it.each([
    ['GIT_UNAVAILABLE', 503, GIT],
    ['TIMEOUT', 0, NETWORK],
    ['FORBIDDEN', 403, 'You do not have the right to read this.'],
    ['NOT_FOUND', 404, 'The server holds nothing under this name.'],
    ['UNEXPECTED', 500, 'The reason is not known.'],
  ] as const)('of %s is a sentence of its own', async (outcome, status, reason) => {
    render(FailedReadsInPage, { reads });
    failScope(new ApiError(outcome, status));
    expect(await screen.findByTestId('reads-failed')).toHaveTextContent(`${SCOPE} ${reason}`);
  });

  it('of an error that is no answer of the server is not known', async () => {
    render(FailedReadsInPage, { reads });
    failScope(new Error('down'));
    expect(await screen.findByTestId('reads-failed')).toHaveTextContent('The reason is not known.');
  });
});
