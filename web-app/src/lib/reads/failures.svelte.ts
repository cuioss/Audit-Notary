/**
 * The reads of a lens that failed (AUN-WEB-3). A lens reads several things for one address, and each of them can fail for
 * itself: every failure is kept under the name of its read, so that one that succeeds takes its own failure away and no
 * other, and one *Try again* repeats exactly the reads that failed. `FailedReads` draws them.
 */
import { getContext, setContext } from 'svelte';
import { readFailureReasonKey } from '../api/errors';

/** The values of a sentence: the name or the id of what could not be read. */
export type ReadValues = Record<string, string | number>;

/** What a lens states of one of its reads. */
export interface ReadOf {
  /** The catalogue key of the sentence that says what could not be read. */
  text: string;
  /** Asks for it again, for the address now open; the promise ends when the read ended, whatever its outcome. */
  again: () => Promise<unknown>;
}

/** A read that failed, as the page says it. */
export interface FailedRead<L extends string> {
  /** The name of the read in its lens. */
  load: L;
  /** The catalogue key of the sentence that says what could not be read. */
  text: string;
  /** The values of the sentence, read as it is drawn: a name follows the language of the page. */
  values: () => ReadValues;
  /** The catalogue key of the reason. */
  reason: string;
}

/** Where a read reports how it ended; a piece that reads for a lens is handed this, never the whole. */
export interface ReadReports<L extends string> {
  /** Says that a read failed. */
  fail(load: L, error: unknown, values?: () => ReadValues): void;
  /** Says that a read succeeded, or that its failure belongs to an address that was left. */
  succeed(load: L): void;
  /** Says that the server refused a read for want of a right: the page says so in the place of the content. */
  refuse(load: L): void;
}

const NO_VALUES = (): ReadValues => ({});

/** The failed reads of one lens. */
export class ReadFailures<L extends string> implements ReadReports<L> {
  readonly #reads: Record<L, ReadOf>;
  #failed = $state.raw<Partial<Record<L, FailedRead<L>>>>({});
  /** The failed reads that a refusal answered since the last retry began; nothing is drawn from them. */
  readonly #refused = new Set<L>();

  /** The reads that failed, in the order in which the lens states its reads. */
  readonly list: FailedRead<L>[] = $derived.by(() => {
    const failed = this.#failed;
    return (Object.keys(this.#reads) as L[]).flatMap((load) => failed[load] ?? []);
  });

  /**
   * @param reads the reads of the lens by name; their order is the order of the sentences
   */
  constructor(reads: Record<L, ReadOf>) {
    this.#reads = reads;
  }

  /**
   * @param load the name of a read
   * @returns whether it failed and did not succeed since
   */
  has(load: L): boolean {
    return this.#failed[load] !== undefined;
  }

  /**
   * Says that a read failed. The failures of the other reads stay.
   *
   * @param load the name of the read
   * @param error what it failed with
   * @param values the name or the id of what could not be read, for the sentence
   */
  fail(load: L, error: unknown, values: () => ReadValues = NO_VALUES): void {
    const read: FailedRead<L> = {
      load,
      text: this.#reads[load].text,
      values,
      reason: readFailureReasonKey(error),
    };
    this.#refused.delete(load);
    this.#failed = { ...this.#failed, [load]: read };
  }

  /**
   * Takes the failure of a read away: it succeeded, or the address that needed it was left.
   *
   * @param load the name of the read
   */
  succeed(load: L): void {
    this.#refused.delete(load);
    if (!this.has(load)) return;
    const rest = { ...this.#failed };
    delete rest[load];
    this.#failed = rest;
  }

  /**
   * Says that the server refused a read for want of a right. The refusal stands in the page where the content would, so
   * the failure of the read before does not stand beside it; that the refusal answered it decides where the focus goes.
   *
   * @param load the name of the read
   */
  refuse(load: L): void {
    if (!this.has(load)) return;
    this.succeed(load);
    this.#refused.add(load);
  }

  /**
   * @returns the failed reads that a refusal answered, in the order of the reads; they are given once
   */
  takeRefused(): L[] {
    const refused = (Object.keys(this.#reads) as L[]).filter((load) => this.#refused.has(load));
    this.#refused.clear();
    return refused;
  }

  /**
   * Repeats every read that failed; one that succeeded is left as it is. How each of them ends is reported as for any
   * read: one that fails again is another {@link FailedRead}, one a newer read overtook reports nothing.
   */
  async retry(): Promise<void> {
    this.#refused.clear();
    await Promise.all(this.list.map(({ load }) => this.#reads[load].again()));
  }
}

const CONTEXT = Symbol('the failed reads of the lens');

/**
 * Hands the failed reads of a lens to the columns and sheets it draws ({@link stillReading}); called while the lens is set
 * up.
 *
 * @param reads the failed reads of the lens
 */
export function provideReads(reads: Pick<ReadFailures<string>, 'has'>): void {
  setContext(CONTEXT, reads);
}

/**
 * Whether what a column or a sheet waits for is still being read. A place whose read failed shows nothing instead of
 * *Loading…*: the notice above the columns says what could not be read. Called while the component is set up.
 *
 * @param loads the names, in the lens, of the reads the place waits for
 * @returns `false` once one of them failed; always `true` outside a lens that provides its failed reads. A place that
 *   waits for several names those whose answer it holds (`scope && 'scope'`): when a later read of one of them fails, the
 *   place still waits for the others
 */
export function stillReading<L extends string>(...loads: L[]): (...held: unknown[]) => boolean {
  const reads = getContext<Pick<ReadFailures<string>, 'has'> | undefined>(CONTEXT);
  return (...held) => !loads.some((load) => !held.includes(load) && reads?.has(load));
}
