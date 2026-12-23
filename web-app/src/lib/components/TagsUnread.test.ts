import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { forgetDeclaredCatalogs } from '../catalogs/catalogs';
import { ANNOUNCE_DELAY_MS, announcements, clearAnnouncements } from '../shell/announcer.svelte';
import TagsUnreadInList from '../test/TagsUnreadInList.svelte';
import { failTagCatalogs, resetKit, useProfile } from '../views/documents/testkit';

/**
 * The notice of a list whose tag catalogs cannot be read (AUN-WEB-12), inside a list as the lenses draw one, against the
 * `workshop` profile of the scenario mock. What each of the five lists does with it is tested with the lists.
 */
beforeEach(() => {
  forgetDeclaredCatalogs();
  clearAnnouncements();
});
afterEach(() => {
  resetKit();
  forgetDeclaredCatalogs();
  clearAnnouncements();
});

const TEXTS = [
  'The tags cannot be read now',
  'The rows show their tags as references, and the list cannot be filtered by tags.',
];

/** The texts of the list the notice is drawn in. */
const LIST = { title: 'Documents', filters: 'Filter', row: 'Row' };

/** Waits longer than the pause of the announcer, so that a text that was accepted is written. */
const pause = () => new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 3));

describe('TagsUnread (AUN-WEB-12)', () => {
  it('draws and says nothing while the tag catalogs are read and once they are', async () => {
    await useProfile('workshop', 'en');
    render(TagsUnreadInList, LIST);
    expect(screen.queryByTestId('tags-unread')).toBeNull();
    expect(await screen.findByTestId('filters')).toBeInTheDocument();
    await pause();
    expect(screen.queryByTestId('tags-unread')).toBeNull();
    expect(announcements.polite).toEqual([]);
    expect(announcements.assertive).toEqual([]);
  });

  it('says quietly that the tags cannot be read and offers to read them again', async () => {
    await useProfile('workshop', 'en');
    failTagCatalogs();
    render(TagsUnreadInList, LIST);
    const notice = await screen.findByTestId('tags-unread');
    expect(notice).toHaveTextContent(TEXTS[0]);
    expect(notice).toHaveTextContent(TEXTS[1]);
    // Quiet: the tone of information, said politely, never as an interruption.
    expect(notice.querySelector('[data-testid="notice"]')).toHaveAttribute('data-tone', 'info');
    await vi.waitFor(() => expect(announcements.polite).toEqual(TEXTS));
    expect(announcements.assertive).toEqual([]);
    expect(screen.getByTestId('tags-unread-retry')).toHaveTextContent('Try again');
  });

  it('says it in German', async () => {
    await useProfile('workshop', 'de');
    failTagCatalogs();
    render(TagsUnreadInList, LIST);
    const notice = await screen.findByTestId('tags-unread');
    expect(notice).toHaveTextContent('Die Tags lassen sich jetzt nicht lesen');
    expect(notice).toHaveTextContent(
      'Die Zeilen zeigen ihre Tags als Verweise, und die Liste lässt sich nicht nach Tags filtern.',
    );
    expect(screen.getByTestId('tags-unread-retry')).toHaveTextContent('Erneut versuchen');
  });

  it('keeps the notice and its act while a retry runs, and says that it cannot be taken meanwhile', async () => {
    await useProfile('workshop', 'en');
    failTagCatalogs();
    render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const read = apiClient.listCatalogs.bind(apiClient);
    vi.spyOn(apiClient, 'listCatalogs').mockImplementationOnce(async () => {
      await gate;
      return read();
    });
    again.focus();
    await fireEvent.click(again);
    await vi.waitFor(() => expect(again).toHaveAttribute('aria-disabled', 'true'));
    expect(screen.getByTestId('tags-unread')).toBeInTheDocument();
    expect(document.activeElement).toBe(again);
    release();
    await vi.waitFor(() => expect(again).not.toHaveAttribute('aria-disabled'));
    expect(screen.getByTestId('tags-unread-retry')).toBe(again);
  });

  it('announces a retry that fails again, each time', async () => {
    await useProfile('workshop', 'en');
    failTagCatalogs();
    render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    for (const _ of [1, 2]) {
      await vi.waitFor(() => expect(announcements.polite).toEqual(TEXTS));
      clearAnnouncements();
      await fireEvent.click(again);
    }
    await vi.waitFor(() => expect(announcements.polite).toEqual(TEXTS));
    expect(screen.getByTestId('tags-unread-retry')).toBe(again);
  });

  it('moves the focus to the filters of the list once a retry has read the tags', async () => {
    await useProfile('workshop', 'en');
    const mend = failTagCatalogs();
    render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    again.focus();
    mend();
    await fireEvent.click(again);
    await vi.waitFor(() => expect(screen.queryByTestId('tags-unread')).toBeNull());
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId('filters').querySelector('summary')),
    );
  });

  it('moves the focus to the head of the list where no catalog tags documents, so no filter stands there', async () => {
    await useProfile('workshop', 'en');
    const mend = failTagCatalogs();
    render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    again.focus();
    mend();
    vi.spyOn(apiClient, 'listCatalogs').mockResolvedValueOnce({ catalogs: [] });
    await fireEvent.click(again);
    await vi.waitFor(() => expect(screen.queryByTestId('tags-unread')).toBeNull());
    expect(screen.queryByTestId('filters')).toBeNull();
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Documents' })),
    );
  });

  it.each(['fails again', 'is answered'])(
    'says nothing of a retry that %s after the list is gone',
    async (outcome) => {
      await useProfile('workshop', 'en');
      const mend = failTagCatalogs();
      const view = render(TagsUnreadInList, LIST);
      const again = await screen.findByTestId('tags-unread-retry');
      await vi.waitFor(() => expect(announcements.polite).toEqual(TEXTS));
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const read = apiClient.listCatalogs.bind(apiClient);
      vi.spyOn(apiClient, 'listCatalogs').mockImplementationOnce(async () => {
        await gate;
        return read();
      });
      if (outcome === 'is answered') mend();
      await fireEvent.click(again);
      // The person moves on while the read is under way: the list and its notice go.
      view.unmount();
      clearAnnouncements();
      release();
      await pause();
      expect(announcements.polite).toEqual([]);
      expect(announcements.assertive).toEqual([]);
    },
  );

  it('takes back the sentences of a failed retry when the notice goes before they are said', async () => {
    await useProfile('workshop', 'en');
    failTagCatalogs();
    const view = render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    await vi.waitFor(() => expect(announcements.polite).toEqual(TEXTS));
    clearAnnouncements();
    await fireEvent.click(again);
    expect(again).toHaveAttribute('aria-disabled', 'true');
    // The retry failed again and its sentences wait for the pause of the announcer: the notice is still there.
    await vi.waitFor(() => expect(again).not.toHaveAttribute('aria-disabled'), { interval: 1 });
    expect(announcements.polite).toEqual([]);
    await view.rerender({ ...LIST, noticed: false });
    await pause();
    expect(announcements.polite).toEqual([]);
  });

  it('takes back the sentences of two failed retries within one pause when the notice goes', async () => {
    await useProfile('workshop', 'en');
    failTagCatalogs();
    const view = render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    await vi.waitFor(() => expect(announcements.polite).toEqual(TEXTS));
    clearAnnouncements();
    // The pause of the announcer does not end by itself from here on: two retries fail within it.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      for (const retry of [1, 2]) {
        await fireEvent.click(again);
        await vi.waitFor(() => expect(again, `retry ${retry}`).not.toHaveAttribute('aria-disabled'), {
          interval: 0,
        });
      }
      await view.rerender({ ...LIST, noticed: false });
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS * 2);
      expect(announcements.polite).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('says nothing of a retry that fails again after the list took the notice away', async () => {
    await useProfile('workshop', 'en');
    failTagCatalogs();
    const view = render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    await vi.waitFor(() => expect(announcements.polite).toEqual(TEXTS));
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const read = apiClient.listCatalogs.bind(apiClient);
    vi.spyOn(apiClient, 'listCatalogs').mockImplementationOnce(async () => {
      await gate;
      return read();
    });
    await fireEvent.click(again);
    // The list stays and keeps its reader, but shows the notice no longer (a type without documents was chosen).
    await view.rerender({ ...LIST, noticed: false });
    expect(screen.queryByTestId('tags-unread')).toBeNull();
    clearAnnouncements();
    release();
    await pause();
    expect(announcements.polite).toEqual([]);
  });

  it('leaves the focus where the person moved it before the retry ended', async () => {
    await useProfile('workshop', 'en');
    const mend = failTagCatalogs();
    render(TagsUnreadInList, LIST);
    const again = await screen.findByTestId('tags-unread-retry');
    again.focus();
    mend();
    await fireEvent.click(again);
    const row = screen.getByTestId('row');
    row.focus();
    await vi.waitFor(() => expect(screen.queryByTestId('tags-unread')).toBeNull());
    await pause();
    expect(document.activeElement).toBe(row);
  });
});
