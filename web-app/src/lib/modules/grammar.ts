/**
 * The address grammars of the content elements (doc/concepts/configurable-content.adoc, The Module Registry and
 * Addresses): what stands below the first segment of an address `/<element>/<type>/<id>`. A module's grammar is a part of
 * its entry of the registry (`registry.ts`); a document category has the generic one of the documents view. They are
 * data, `grammars.json`, so that the end-to-end suite reads the same grammars, and they stand apart from the registry
 * because the parser of the addresses (`routes.ts`) reads them and the registry reads the parser.
 */
import grammars from './grammars.json';

/** One address of a content element: its route id, its pattern with the element as the first segment, its query names. */
export interface ElementAddress {
  /** The route id the views decide by. */
  route: string;
  /**
   * The path: every segment a word of the grammar or a `{name}` placeholder; `{type}` matches a type, every other one
   * after the first segment an id.
   */
  pattern: string;
  /** The query names the address admits, in the order they are written. */
  query?: readonly string[];
}

/**
 * The grammar of every module whose addresses have the one form, by the module's id, in the order the addresses are read:
 * an address with a word stands before the one with a placeholder at its place.
 */
export const MODULE_GRAMMARS: Readonly<Record<string, readonly ElementAddress[]>> =
  grammars.modules;

/**
 * The grammar of a document category below its id: the generic one of the documents view. A category has no entry of the
 * module registry, so every content element that is no module is read by it.
 */
export const CATEGORY_GRAMMAR: readonly ElementAddress[] = grammars.category;
