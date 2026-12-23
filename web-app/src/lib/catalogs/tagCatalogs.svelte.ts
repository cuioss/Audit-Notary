/**
 * The tag catalogs a view reads for the tags of its rows and for its tag filter (AUN-WEB-12): one read for every list
 * of documents, made when the view is drawn, and made again when the person asks after a failure.
 */
import { DOCUMENTS, loadTagCatalogs, type TagCatalog } from './tags';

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
   * @returns whether they are read now; `false` when the read failed again, or when the view is gone meanwhile
   */
  retry(): Promise<boolean>;
}

/**
 * Reads the tag catalogs that apply to a target. A failed read leaves no catalog: the tags of a row then stand as their
 * references and no filter is offered, and the view says so and offers `retry` (`TagsUnread`).
 *
 * Must be called while a component is initialised: the read runs in an effect of that component.
 *
 * @param target what is tagged, the documents by default
 * @returns the catalogs, read reactively
 */
export function readTagCatalogs(target: string = DOCUMENTS): ReadTagCatalogs {
  let catalogs = $state.raw<TagCatalog[] | null>(null);
  let failed = $state(false);
  let retrying = $state(false);
  /** Whether the view still stands: the answer of a read that ends later is not taken. */
  let live = true;
  /** The number of the latest read; the answer of an older one is dropped. */
  let latest = 0;

  /** @returns whether this read is the one that counts and it was answered */
  async function read(): Promise<boolean> {
    const mine = ++latest;
    try {
      const answer = await loadTagCatalogs(target);
      if (!live || mine !== latest) return false;
      catalogs = answer;
      failed = false;
      return true;
    } catch {
      if (live && mine === latest) failed = true;
      return false;
    }
  }

  $effect(() => {
    live = true;
    void read();
    return () => {
      live = false;
    };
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
      const answered = await read();
      if (live) retrying = false;
      return answered;
    },
  };
}
