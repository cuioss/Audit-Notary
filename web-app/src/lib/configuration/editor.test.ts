import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '../api/client';
import type { ConfigurationRead, ConfigurationSaved, JsonObject } from '../api/types';
import type { StepUpHandler } from '../stepup/stepUp';
import { ConfigurationEditor } from './editor.svelte';

/** @returns the configuration as read, standing on a commit */
function readAt(commit: string, value: JsonObject): ConfigurationRead {
  return {
    state: 'CURRENT',
    runningVersion: '1.0.0',
    applied: null,
    head: { commit, at: '2026-11-24T17:40:00Z', by: null, applicationVersion: '1.0.0' },
    value,
    schema: {},
    repositories: [],
  } as unknown as ConfigurationRead;
}

/** @returns a promise and the calls that settle it */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** @returns a step-up handler that sends the request at once, as an installation without the confirmation does */
function sends(): StepUpHandler {
  return {
    run: async (request: (password?: string) => Promise<unknown>) => ({
      status: 'done',
      value: await request(),
    }),
  } as unknown as StepUpHandler;
}

const word = () => ({ pointer: '', code: 'X' });

describe('the editor of the configuration', () => {
  it('takes the answer of the latest read, whichever answer comes back last', async () => {
    const older = deferred<ConfigurationRead>();
    const newer = deferred<ConfigurationRead>();
    const getConfiguration = vi
      .fn()
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise);
    const editor = new ConfigurationEditor(word, { getConfiguration } as unknown as ApiClient);
    const first = editor.reread();
    const second = editor.reread();
    newer.resolve(readAt('b', { n: 2 }));
    await second;
    older.resolve(readAt('a', { n: 1 }));
    await expect(first).resolves.toBeNull();
    // The older state, which came last, did not take the place of the newer one.
    expect(editor.head).toBe('b');
    expect(editor.value).toEqual({ n: 2 });
  });

  it('saves on top of its own last save where the read after it fails', async () => {
    const saves: Array<string | null> = [];
    const saved: ConfigurationSaved = {
      outcome: 'SAVED',
      commit: 'h1',
      at: '2026-11-25T10:00:00Z',
      applicationVersion: '1.0.0',
    };
    const getConfiguration = vi
      .fn()
      .mockResolvedValueOnce(readAt('h0', { n: 0 }))
      .mockRejectedValue(new Error('offline'));
    const saveConfiguration = vi.fn(async (head: string | null) => {
      saves.push(head);
      return saved;
    });
    const editor = new ConfigurationEditor(word, {
      getConfiguration,
      saveConfiguration,
    } as unknown as ApiClient);
    await editor.open();
    editor.value = { n: 1 };
    expect(await editor.save(sends())).toBe(true);
    expect(editor.head).toBe('h1');
    editor.value = { n: 2 };
    expect(await editor.save(sends())).toBe(true);
    // The second save names the commit of the first: nobody else changed anything, so it is not overtaken.
    expect(saves).toEqual(['h0', 'h1']);
  });

  it('holds the answer of the server itself, not a deep copy of it', async () => {
    const answer = readAt('h0', { n: 0 });
    const saved: ConfigurationSaved = {
      outcome: 'SAVED',
      commit: 'h1',
      at: '2026-11-25T10:00:00Z',
      applicationVersion: '1.0.0',
    };
    const editor = new ConfigurationEditor(word, {
      getConfiguration: vi.fn().mockResolvedValue(answer),
      saveConfiguration: vi.fn().mockResolvedValue(saved),
    } as unknown as ApiClient);
    await editor.open();
    // A whole answer is raw state: the editor holds the object the client returned, no proxy that wraps it.
    expect(editor.read).toBe(answer);

    editor.value = { n: 1 };
    expect(await editor.save(sends())).toBe(true);
    expect(editor.saved).toBe(saved);
  });

  it('does not follow an in-place change of the held baseline, which is replaced whole', async () => {
    const editor = new ConfigurationEditor(word, {
      getConfiguration: vi.fn().mockResolvedValue(readAt('h0', { n: 0 })),
    } as unknown as ApiClient);
    await editor.open();
    editor.value.n = 1;
    expect(editor.dirty).toBe(true);

    // Nobody changes an answer in place; a change made so anyway is not seen, only a replacement is.
    editor.baseline.n = 1;
    expect(editor.dirty).toBe(true);
    editor.baseline = { n: 1 };
    expect(editor.dirty).toBe(false);
  });

  it('tells it is dirty from an edit in place and from an answer that replaces the baseline', async () => {
    const getConfiguration = vi.fn().mockResolvedValue(readAt('h0', { n: 0 }));
    const editor = new ConfigurationEditor(word, { getConfiguration } as unknown as ApiClient);
    await editor.open();
    expect(editor.dirty).toBe(false);

    // The form edits the value in place.
    editor.value.n = 1;
    expect(editor.dirty).toBe(true);
    expect(editor.unkept).toBe(true);

    // The baseline is raw state: a new answer replaces it whole, and dirty follows the replacement.
    editor.baseline = { n: 1 };
    expect(editor.dirty).toBe(false);
    editor.baseline = { n: 2 };
    expect(editor.dirty).toBe(true);
  });
});
