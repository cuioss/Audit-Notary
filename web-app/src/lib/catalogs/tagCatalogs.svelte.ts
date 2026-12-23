/**
 * The tag catalogs a view reads for the tags of its rows and for its tag filter (AUN-WEB-12): one read for every list
 * of documents, made when the view is drawn or first needs them, and made again when the person asks after a failure.
 */
import { untrack } from 'svelte';
import { DOCUMENTS, loadTagCatalogs, type TagCatalog } from './tags';

/**
 * How a retry ended: the catalogs are `read`, the read `failed` again, or the view is `gone` (or a newer read took its
 * place), so that nothing is to be said or done for it.
 */
export type RetryOutcome = 'read' | 'failed' | 'gone';

/** The tag catalogs of a view, and what a view needs to say that they could not be read. */
export interface ReadTagCatalogs {
  /**
   * The catalogs with their entries, in declared order: `null` while they are read for the first time, and empty when
   * the read failed or nothing is tagged.
   */
  readonly current: TagCatalog[] | null;
  /** Whether the last read failed. It stays `true` while a retry is under way, so the notice of the failure stays. */
  readonly failed: boolean;
  /** Whether a retry is under way. */
  readonly retrying: boolean;
  /**
   * Reads the catalogs again after a failure.
   *
   * @returns how the read ended
   */
  retry(): Promise<RetryOutcome>;
}

/**
 * Reads the tag catalogs that apply to a target. A failed read leaves no catalog: the tags of a row then stand as their
 * references and no filter is offered, and the view says so and offers `retry` (`TagsUnread`).
 *
 * Must be called while a component is initialised: the read runs in an effect of that component.
 *
 * @param target what is tagged, the documents by default
 * @param wanted whether the view needs the catalogs now, read reactively; they are read once it says so. Always by
 * default: a list shows the tags of its rows from the start, while a view that shows tags only now and then waits
 * @returns the catalogs, read reactively
 */
export function readTagCatalogs(
  target: string = DOCUMENTS,
  wanted: () => boolean = () => true,
): ReadTagCatalogs {
  let catalogs = $state.raw<TagCatalog[] | null>(null);
  let failed = $state(false);
  let retrying = $state(false);
  /** Whether the view still stands: the answer of a read that ends later is not taken. */
  let live = true;
  /** The number of the latest read; the answer of an older one is dropped. */
  let latest = 0;

  /** @returns how this read ended; `gone` when the view went meanwhile or a newer read took its place */
  async function read(): Promise<RetryOutcome> {
    const mine = ++latest;
    try {
      const answer = await loadTagCatalogs(target);
      if (!live || mine !== latest) return 'gone';
      catalogs = answer;
      failed = false;
      return 'read';
    } catch {
      if (!live || mine !== latest) return 'gone';
      failed = true;
      return 'failed';
    }
  }

  /** Whether the first read was started: it is made once, when the view first wants the catalogs. */
  let started = false;

  $effect(() => {
    live = true;
    return () => {
      live = false;
    };
  });

  $effect(() => {
    if (started || !wanted()) return;
    started = true;
    untrack(() => void read());
  });

  return {
    get current() {
      return catalogs ?? (failed ? [] : null);
    },
    get failed() {
      return failed;
    },
    get retrying() {
      return retrying;
    },
    async retry() {
      retrying = true;
      const outcome = await read();
      if (live) retrying = false;
      return outcome;
    },
  };
}
