/**
 * The tag catalogs a view reads for the tags of its rows and for its tag filter (AUN-WEB-12): one read for every list
 * of documents, made when the view is drawn.
 */
import { Served } from '../choices/served.svelte';
import { DOCUMENTS, loadTagCatalogs, type TagCatalog } from './tags';

/** The tag catalogs of a view: `null` while they are read, and empty when the read failed or nothing is tagged. */
export interface ReadTagCatalogs {
  /** The catalogs with their entries, in declared order. */
  readonly current: TagCatalog[] | null;
}

/**
 * Reads the tag catalogs that apply to a target. A failed read leaves no catalog: the tags of a row then stand as their
 * references and no filter is offered, until the view is drawn again.
 *
 * Must be called while a component is initialised: the read runs in an effect of that component.
 *
 * @param target what is tagged, the documents by default
 * @returns the catalogs, read reactively
 */
export function readTagCatalogs(target: string = DOCUMENTS): ReadTagCatalogs {
  const served = new Served(() => loadTagCatalogs(target));
  return {
    get current() {
      return served.current ?? (served.failed ? [] : null);
    },
  };
}
