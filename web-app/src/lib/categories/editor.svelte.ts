/**
 * The state of the editor of a category (UC-KND-3): the files as text, the personal draft kept with every check, and the
 * problems of the last check.
 *
 * The draft is the caller's own and is kept by the same request that checks it (rest-api.adoc, The Draft and the Check;
 * decided provisionally, point 107): it is sent when the typing has paused for {@link KEEP_DELAY_MS} and when the person
 * asks, always as the whole working set. A draft with problems is kept; only the activation refuses one. The web app has no
 * act that discards a draft. Two keeps never run at once: a later one waits for the one under way, so the answer of an older
 * request never replaces the problems of a newer one.
 */
import { apiClient, type ApiClient } from '../api/client';
import { errorMessageKey, isApiError } from '../api/errors';
import type { Definition, DefinitionProblem } from '../api/types';
import { textsOf } from './model';

/** The pause after the last keystroke before the draft is kept, in milliseconds (decision 107: "a second of rest"). */
export const KEEP_DELAY_MS = 1000;

/** Where the person's work stands. */
export type KeepState = 'clean' | 'changed' | 'keeping' | 'kept' | 'failed';

/** The editor of one category. */
export class DefinitionEditor {
  /** The definition as it was read; `null` until it is. The answer is replaced whole, never changed in place. */
  definition = $state.raw<Definition | null>(null);
  /** The text of each file as it is typed, by path. */
  texts = $state<Record<string, string>>({});
  /** The problems of the last check; empty before the first check of this visit. */
  problems = $state<DefinitionProblem[]>([]);
  /** Whether the problems are those of a check made in this visit: a draft read from the server is not checked again. */
  checked = $state(false);
  /** The identity of the kept draft, `null` before one is kept. */
  keptAt = $state<string | null>(null);
  /** The catalogue key of the reason the last keep failed, `null` for none. */
  failure = $state<string | null>(null);
  /** Whether a keep is under way. */
  working = $state(false);
  /** What the server holds as the draft, by path: the text a keep has stored. */
  private stored = $state<Record<string, string>>({});
  /** The texts of the keep under way, `null` when none runs: the server may store them before the answer is here. */
  private sending = $state<Record<string, string> | null>(null);
  /**
   * Whether a file was typed in that the draft does not hold yet, or a keep under way carries texts that differ from the
   * typed ones: typing back to the stored text while that keep runs does not make the editor clean, because the server can
   * still store what the keep carries.
   */
  unkept = $derived.by(() => {
    const differs = (held: Record<string, string>) =>
      Object.keys(this.texts).some((path) => this.texts[path] !== held[path]);
    return differs(this.stored) || (this.sending !== null && differs(this.sending));
  });
  private timer: ReturnType<typeof setTimeout> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private gone = false;

  /**
   * @param id the category id
   * @param client the client
   * @param delay the pause before a keep, in milliseconds
   */
  constructor(
    readonly id: string,
    private readonly client: ApiClient = apiClient,
    private readonly delay: number = KEEP_DELAY_MS,
  ) {}

  /** @returns where the person's work stands */
  get phase(): KeepState {
    if (this.failure !== null) return 'failed';
    if (this.working) return 'keeping';
    if (this.unkept) return 'changed';
    return this.keptAt !== null ? 'kept' : 'clean';
  }

  /**
   * Takes over a definition that was read: its files are the text to edit and, as they stand, the stored draft.
   *
   * @param definition the definition
   */
  load(definition: Definition): void {
    this.definition = definition;
    this.texts = textsOf(definition.files);
    this.stored = { ...this.texts };
    this.keptAt = definition.draft?.at ?? null;
    this.problems = [];
    this.checked = false;
    this.failure = null;
  }

  /**
   * Takes over what the server says of the category without touching what the person typed: the active version and the
   * history moved, the files stay.
   *
   * @param definition the definition as read now
   */
  refresh(definition: Definition): void {
    if (!this.definition) return;
    this.definition = {
      ...this.definition,
      active: definition.active,
      history: definition.history,
    };
  }

  /**
   * Types into a file; the draft is kept after a pause.
   *
   * @param path the file
   * @param text its text
   */
  edit(path: string, text: string): void {
    if (this.texts[path] === text) return;
    this.texts = { ...this.texts, [path]: text };
    this.failure = null;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.keep();
    }, this.delay);
  }

  /**
   * Keeps the draft now, for the person who asked and for the review that must read what was typed.
   *
   * @param force whether to keep when nothing changed since the last keep (the person pressed *Keep* on a draft that was read)
   * @returns whether the draft is kept: nothing was wrong
   */
  keep(force = false): Promise<boolean> {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const run = this.queue.then(() => this.send(force));
    this.queue = run.catch(() => false);
    return run;
  }

  /** Sends the whole working set and takes over the problems of its check. */
  private async send(force: boolean): Promise<boolean> {
    if (this.gone || !this.definition) return false;
    if (!force && !this.unkept && this.failure === null) return true;
    const snapshot = { ...this.texts };
    this.sending = snapshot;
    this.working = true;
    this.failure = null;
    try {
      const files = this.definition.files.map((file) => ({
        path: file.path,
        content: snapshot[file.path] ?? file.content,
      }));
      const answer = await this.client.keepDefinitionDraft(this.id, files);
      if (this.gone) return false;
      this.stored = snapshot;
      this.keptAt = answer.at;
      this.problems = answer.problems;
      this.checked = true;
      return true;
    } catch (error) {
      if (this.gone) return false;
      const tooLarge =
        isApiError(error) && error.errors.some((entry) => entry.code === 'MAX_LENGTH');
      this.failure = tooLarge ? 'definition.keep.too-large' : errorMessageKey(error);
      return false;
    } finally {
      this.sending = null;
      this.working = false;
    }
  }

  /** Stops the pending keep: the page is gone. */
  dispose(): void {
    this.gone = true;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
