import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { Definition } from '../api/types';
import { DefinitionEditor, KEEP_DELAY_MS } from './editor.svelte';

/**
 * The state of the editor of a category (UC-KND-3): the draft is kept with every check, after a second of rest and when
 * asked, as the whole working set, one request at a time. The day is the mock's, 2026-11-26.
 */
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => vi.useRealTimers());

const DEFINITION: Definition = {
  id: 'test-note',
  origin: 'custom',
  enabled: true,
  kinds: [],
  active: {
    commit: '6d1e8b3',
    at: '2026-10-08T09:40:00Z',
    by: { pseudonym: 'p', name: 'Alex Example' },
  },
  draft: { at: '2026-11-25T17:20:00Z', base: '6d1e8b3' },
  history: [],
  files: [
    { path: 'category.yaml', type: 'category', content: 'id: test-note\n' },
    { path: 'note/schema.json', type: 'schema', kind: 'note', content: '{}' },
  ],
};

/** A client whose draft request the test answers. */
function clientWith(keep: ApiClient['keepDefinitionDraft']): ApiClient {
  const client = new ApiClient(() => {});
  vi.spyOn(client, 'keepDefinitionDraft').mockImplementation(keep);
  return client;
}

const KEPT = (at = '2026-11-26T10:12:00Z', problems: never[] = []) =>
  Promise.resolve({ outcome: 'DRAFT_SAVED' as const, at, problems });

describe('the editor of a category', () => {
  it('tells what is kept nowhere from the typed texts and follows a definition that replaces the read one', () => {
    const editor = new DefinitionEditor(
      'test-note',
      clientWith(() => KEPT()),
    );
    editor.load(DEFINITION);
    expect(editor.unkept).toBe(false);
    editor.edit('note/schema.json', '{"type": "object"}');
    expect(editor.unkept).toBe(true);

    // The definition is raw state: a refresh replaces it whole, and the typed texts stay unkept.
    const moved = {
      commit: '7a2f9c4',
      at: '2026-11-26T09:00:00Z',
      by: { pseudonym: 'p', name: 'Alex Example' },
    };
    editor.refresh({ ...DEFINITION, active: moved });
    expect(editor.definition?.active).toEqual(moved);
    expect(editor.unkept).toBe(true);

    // A definition read again takes the place of the typed texts: nothing is kept nowhere any more.
    editor.load({
      ...DEFINITION,
      files: DEFINITION.files.map((file) =>
        file.path === 'note/schema.json' ? { ...file, content: '{"type": "object"}' } : file,
      ),
    });
    expect(editor.unkept).toBe(false);
    editor.dispose();
  });

  it('holds the definition it was given itself, and a refresh puts a new one in its place', () => {
    const editor = new DefinitionEditor(
      'test-note',
      clientWith(() => KEPT()),
    );
    const read = structuredClone(DEFINITION);
    editor.load(read);
    // Raw state: the editor holds the answer the client returned, no proxy that wraps it.
    expect(editor.definition).toBe(read);

    const moved = {
      commit: '7a2f9c4',
      at: '2026-11-26T09:00:00Z',
      by: { pseudonym: 'p', name: 'Alex Example' },
    };
    editor.refresh({ ...DEFINITION, active: moved });
    // The held answer is replaced whole, never changed in place: the one read first still says what it said.
    expect(editor.definition).not.toBe(read);
    expect(editor.definition?.active).toEqual(moved);
    expect(read.active).toEqual(DEFINITION.active);
    editor.dispose();
  });

  it('starts from the draft the server holds, kept and not checked in this visit', () => {
    const editor = new DefinitionEditor(
      'test-note',
      clientWith(() => KEPT()),
    );
    expect(editor.phase).toBe('clean');
    editor.load(DEFINITION);
    expect(editor.phase).toBe('kept');
    expect(editor.keptAt).toBe('2026-11-25T17:20:00Z');
    expect(editor.checked).toBe(false);
    expect(editor.unkept).toBe(false);
    editor.load({ ...DEFINITION, draft: null });
    expect(editor.phase).toBe('clean');
  });

  it('keeps the draft after a second of rest, as the whole working set, and takes over the problems', async () => {
    const sent: unknown[] = [];
    const problem = {
      file: 'note/schema.json',
      line: 3,
      column: 2,
      severity: 'error' as const,
      code: 'SYNTAX',
    };
    const client = clientWith((_id, files) => {
      sent.push(files);
      return Promise.resolve({
        outcome: 'DRAFT_SAVED' as const,
        at: '2026-11-26T10:12:00Z',
        problems: [problem],
      });
    });
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('note/schema.json', '{ "a": 1 }');
    expect(editor.phase).toBe('changed');
    expect(editor.unkept).toBe(true);
    await vi.advanceTimersByTimeAsync(KEEP_DELAY_MS - 1);
    expect(sent).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(sent).toEqual([
      [
        { path: 'category.yaml', content: 'id: test-note\n' },
        { path: 'note/schema.json', content: '{ "a": 1 }' },
      ],
    ]);
    expect(editor.phase).toBe('kept');
    expect(editor.keptAt).toBe('2026-11-26T10:12:00Z');
    expect(editor.problems).toEqual([problem]);
    expect(editor.checked).toBe(true);
  });

  it('waits for the rest again with every keystroke, and ignores a change that changes nothing', async () => {
    const client = clientWith(() => KEPT());
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('note/schema.json', 'a');
    await vi.advanceTimersByTimeAsync(800);
    editor.edit('note/schema.json', 'ab');
    await vi.advanceTimersByTimeAsync(800);
    expect(client.keepDefinitionDraft).not.toHaveBeenCalled();
    editor.edit('note/schema.json', 'ab');
    await vi.advanceTimersByTimeAsync(300);
    expect(client.keepDefinitionDraft).toHaveBeenCalledTimes(1);
  });

  it('keeps at once when asked, also a draft that was only read, and says nothing sent for nothing', async () => {
    const client = clientWith(() => KEPT());
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    expect(await editor.keep()).toBe(true);
    expect(client.keepDefinitionDraft).not.toHaveBeenCalled();
    expect(await editor.keep(true)).toBe(true);
    expect(client.keepDefinitionDraft).toHaveBeenCalledTimes(1);
    expect(editor.checked).toBe(true);
  });

  it('never runs two keeps at once: what is typed meanwhile is kept by a second request, in order', async () => {
    const releases: (() => void)[] = [];
    const sent: string[] = [];
    const client = clientWith((_id, files) => {
      sent.push(files[1].content);
      return new Promise((resolve) =>
        releases.push(() =>
          resolve({ outcome: 'DRAFT_SAVED', at: `at-${sent.length}`, problems: [] }),
        ),
      );
    });
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('note/schema.json', 'first');
    const first = editor.keep();
    await vi.advanceTimersByTimeAsync(0);
    expect(editor.phase).toBe('keeping');
    editor.edit('note/schema.json', 'second');
    const second = editor.keep();
    await vi.advanceTimersByTimeAsync(0);
    // The second waits for the first.
    expect(sent).toEqual(['first']);
    releases[0]();
    await first;
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual(['first', 'second']);
    releases[1]();
    expect(await second).toBe(true);
    expect(editor.keptAt).toBe('at-2');
    expect(editor.unkept).toBe(false);
  });

  it('stays unkept while a keep carries text that differs from the typed one, even after typing back to the stored text', async () => {
    let release: () => void = () => {};
    const client = clientWith(
      () =>
        new Promise(
          (resolve) =>
            (release = () => resolve({ outcome: 'DRAFT_SAVED', at: 'at-1', problems: [] })),
        ),
    );
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('category.yaml', 'B');
    const keeping = editor.keep();
    await vi.advanceTimersByTimeAsync(0);
    // Back to the stored text while the keep of "B" is under way: the server can still store "B", so the person who
    // leaves now is told that something is unkept.
    editor.edit('category.yaml', DEFINITION.files[0].content);
    expect(editor.texts['category.yaml']).toBe(DEFINITION.files[0].content);
    expect(editor.unkept).toBe(true);
    expect(editor.phase).toBe('keeping');
    release();
    await keeping;
    // The answer holds "B", the typed text is the old one: still unkept until the next keep stores it.
    expect(editor.unkept).toBe(true);
    expect(editor.phase).toBe('changed');
  });

  it('is clean again once the confirmed keep holds what is typed', async () => {
    const client = clientWith(() => KEPT());
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('category.yaml', 'B');
    expect(await editor.keep()).toBe(true);
    expect(editor.unkept).toBe(false);
    expect(editor.phase).toBe('kept');
  });

  it('says why a keep failed and tries again on the next one', async () => {
    let answer: () => Promise<never> = () => Promise.reject(new ApiError('NETWORK', 0));
    const client = clientWith(() => answer());
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('category.yaml', 'x');
    expect(await editor.keep()).toBe(false);
    expect(editor.phase).toBe('failed');
    expect(editor.failure).toBe('error.network');
    expect(editor.unkept).toBe(true);
    answer = KEPT as unknown as () => Promise<never>;
    expect(await editor.keep()).toBe(true);
    expect(editor.phase).toBe('kept');
    expect(editor.failure).toBeNull();
  });

  it('tells a file that is too large in words of its own', async () => {
    const client = clientWith(() =>
      Promise.reject(
        new ApiError('VALIDATION', 422, [{ pointer: '/files/1/content', code: 'MAX_LENGTH' }]),
      ),
    );
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('category.yaml', 'x');
    expect(await editor.keep()).toBe(false);
    expect(editor.failure).toBe('definition.keep.too-large');
  });

  it('takes over the active version and the history without touching what was typed', () => {
    const editor = new DefinitionEditor(
      'test-note',
      clientWith(() => KEPT()),
    );
    editor.refresh(DEFINITION);
    expect(editor.definition).toBeNull();
    editor.load(DEFINITION);
    editor.edit('category.yaml', 'typed');
    const active = { commit: '4c8d0e1', at: 't', by: { pseudonym: 'q', name: 'Lea Brandt' } };
    editor.refresh({
      ...DEFINITION,
      active,
      history: [{ commit: '4c8d0e1', at: 't', by: active.by, summary: 'Activated version 3' }],
    });
    expect(editor.definition?.active).toEqual(active);
    expect(editor.definition?.history).toHaveLength(1);
    expect(editor.texts['category.yaml']).toBe('typed');
  });

  it('stops when the page is gone: no pending keep is sent and no answer is taken over', async () => {
    let release: () => void = () => {};
    const client = clientWith(
      () =>
        new Promise(
          (resolve) => (release = () => resolve({ outcome: 'DRAFT_SAVED', at: 'x', problems: [] })),
        ),
    );
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('category.yaml', 'x');
    editor.dispose();
    await vi.advanceTimersByTimeAsync(KEEP_DELAY_MS * 2);
    expect(client.keepDefinitionDraft).not.toHaveBeenCalled();
    expect(await editor.keep()).toBe(false);
    release();
  });

  it('drops the answer of a keep that was under way when the page went', async () => {
    let release: () => void = () => {};
    const client = clientWith(
      () =>
        new Promise(
          (resolve) => (release = () => resolve({ outcome: 'DRAFT_SAVED', at: 'x', problems: [] })),
        ),
    );
    const editor = new DefinitionEditor('test-note', client);
    editor.load(DEFINITION);
    editor.edit('category.yaml', 'x');
    const keeping = editor.keep();
    await vi.advanceTimersByTimeAsync(0);
    editor.dispose();
    release();
    expect(await keeping).toBe(false);
    expect(editor.checked).toBe(false);
  });
});
