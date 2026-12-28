/**
 * The address grammars of the modules (doc/concepts/configurable-content.adoc, The Module Registry and Addresses): what
 * stands below a module's segment in an address `/<element>/<type>/<id>`. The grammar is a part of the module's entry of
 * the registry (`registry.ts`); it stands in a file of its own because the parser of the addresses (`routes.ts`) reads
 * it, and the registry reads the parser.
 */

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
export const MODULE_GRAMMARS: Readonly<Record<string, readonly ElementAddress[]>> = {};
