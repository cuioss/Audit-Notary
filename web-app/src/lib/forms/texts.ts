/**
 * The texts of a generated form (AUN-WEB-4, Labels and Texts): no text comes from the schema. A property `/a/b` of the
 * kind `<kind>` of the category `<category>` has the label `category.<category>.<kind>.field.a.b`, an optional help
 * under `….help` and the text of an `enum` value under `….option.<value>`. A property without a key shows its name, so
 * that a missing text is visible. The value of an `enum` the configuration keeps shows the label the server serves for
 * it ({@link optionText}); a value the server serves no label for shows the text of its key, and without a key the
 * value itself. A list that is shown as a table has the words of its add act under `….add` ("Add recipient"); a table
 * without them shows the pattern with its label.
 */
import { servedLabel, type FieldLabels } from '../choices/choices';
import { messageKey } from './schema';

/**
 * @param messages the catalogue
 * @param key a key
 * @returns the text, or `null` when the catalogue has none
 */
function lookup(messages: Record<string, string>, key: string): string | null {
  return Object.hasOwn(messages, key) ? messages[key] : null;
}

/**
 * @param messages the catalogue
 * @param category the category id
 * @param kind the kind id
 * @param path the property names from the root
 * @param name the property's name, shown when the catalogue has no label
 * @returns the label of the field or the heading of the section
 */
export function labelOf(
  messages: Record<string, string>,
  category: string,
  kind: string,
  path: string[],
  name: string,
): string {
  return lookup(messages, messageKey(category, kind, path)) ?? name;
}

/**
 * @param messages the catalogue
 * @param category the category id
 * @param kind the kind id
 * @param path the property names from the root
 * @returns the help under the field, or `null`
 */
export function helpOf(
  messages: Record<string, string>,
  category: string,
  kind: string,
  path: string[],
): string | null {
  return lookup(messages, messageKey(category, kind, path, 'help'));
}

/**
 * @param messages the catalogue
 * @param category the category id
 * @param kind the kind id
 * @param path the property names from the root
 * @param member the `enum` member
 * @returns the text of the option, or the value itself
 */
export function optionOf(
  messages: Record<string, string>,
  category: string,
  kind: string,
  path: string[],
  member: string | number | boolean,
): string {
  return (
    lookup(messages, messageKey(category, kind, path, `option.${String(member)}`)) ?? String(member)
  );
}

/** Where the text of a member of an `enum` comes from. */
export interface OptionSource {
  /** The catalogue. */
  messages: Record<string, string>;
  /** The category id. */
  category: string;
  /** The kind id. */
  kind: string;
  /** The served labels of the form's fields; absent where the server serves none for the form. */
  labels?: FieldLabels;
  /** The user's language. */
  locale: string;
}

/**
 * The text of a member of an `enum` by its source (AUN-WEB-4, Choices by Their Source): the label the server serves for
 * the value, in the user's language; else the text of the catalogue ({@link optionOf}); else the value itself.
 *
 * @param source where the texts come from
 * @param path the property names from the root
 * @param member the `enum` member
 * @returns the text of the option
 */
export function optionText(
  source: OptionSource,
  path: string[],
  member: string | number | boolean,
): string {
  return (
    servedLabel(member, source.labels?.(path) ?? [], source.locale) ??
    optionOf(source.messages, source.category, source.kind, path, member)
  );
}

/**
 * @param messages the catalogue
 * @param category the category id
 * @param kind the kind id
 * @param path the property names from the root to the list
 * @returns the words of the act that adds a row to the table of the list, which name the thing it adds, or `null` when
 * the catalogue has none
 */
export function addLabelOf(
  messages: Record<string, string>,
  category: string,
  kind: string,
  path: string[],
): string | null {
  return lookup(messages, messageKey(category, kind, path, 'add'));
}
