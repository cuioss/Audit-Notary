/**
 * The one place that turns what the server serves into the options of a choice and the label of a value (AUN-WEB-4,
 * Choices by Their Source; doc/concepts/choices-and-catalogs.adoc): the `enum` of a schema with the served labels
 * (`GET /api/v1/labels/{element}`), the name of a catalog entry, and the workflow states of a document type
 * (`GET /api/v1/categories/{category}/states`).
 *
 * The web app holds no list of values: the set and the order come from the server, in its declared order, and a value
 * the server gives no label is shown by its plain id. The ids stay code where the logic compares them; only the lists
 * and the labels come from here. Nothing here touches the network or a component.
 */
import type {
  CatalogEntry,
  CategoryStates,
  JsonSchema,
  LabelsAnswer,
  ValueDescriptor,
} from '../api/types';
import { entryName, localText } from '../catalogs/catalogs';
import type { SelectOption } from '../components/Select.svelte';
import { pointerTokens } from '../forms/schema';

/**
 * @param schema a JSON Schema, or nothing
 * @param pointer the JSON Pointer of the subschema whose `enum` is read (`/properties/rating`)
 * @returns the string values of that `enum` in their declared order; none when the schema or the pointer holds no `enum`
 */
export function enumValues(schema: JsonSchema | null | undefined, pointer: string): string[] {
  let node: unknown = schema;
  for (const token of pointerTokens(pointer)) {
    if (node === null || typeof node !== 'object' || Array.isArray(node)) return [];
    node = (node as Record<string, unknown>)[token];
  }
  if (node === null || typeof node !== 'object' || Array.isArray(node)) return [];
  const values = (node as Record<string, unknown>).enum;
  return Array.isArray(values)
    ? values.filter((value): value is string => typeof value === 'string')
    : [];
}

/**
 * @param answer the labels of an element, or nothing while they are not read or could not be read
 * @param field the key of a field, `<document type>.<path of the field>` (`risk.rating`)
 * @returns the descriptors of the field's values in the served order; none for a field the answer does not hold
 */
export function labelsOf(answer: LabelsAnswer | null | undefined, field: string): ValueDescriptor[] {
  const list = answer?.labels?.[field];
  return Array.isArray(list) ? list.filter((entry) => typeof entry?.id === 'string') : [];
}

/**
 * The served descriptors of the values of the fields of one form, asked by the path of a field; none for a field the
 * server serves no labels for.
 */
export type FieldLabels = (path: readonly string[]) => readonly ValueDescriptor[];

/**
 * @param answer the labels of the element the form belongs to, or nothing while they are not read or could not be read
 * @param root what the keys of the form's fields start with: the document type, with the part of the document where the
 *     form shows one part (`risk`, `incident.triage`, `threat-model.model`), or the catalog for `directory` (`service`)
 * @returns the descriptors of the values of a field of the form, by its path
 */
export function fieldLabels(answer: LabelsAnswer | null | undefined, root: string): FieldLabels {
  return (path) => labelsOf(answer, [root, ...path].join('.'));
}

/**
 * @param value a value of a field
 * @param descriptors the served descriptors of the field's values
 * @param locale the user's language
 * @returns the served name of the value in the user's language, else in the other language; `null` for a value that is
 *     no text or that the server names no label for
 */
export function servedLabel(
  value: unknown,
  descriptors: readonly ValueDescriptor[],
  locale: string,
): string | null {
  if (typeof value !== 'string') return null;
  return localText(descriptorOf(value, descriptors)?.name, locale);
}

/**
 * The word of a workflow state: the served one, else the catalogue's own word for a state it knows, else the plain id.
 * A state the catalogue has no word for is never shown as its key.
 *
 * @param state the id of the state
 * @param descriptors the served states of the document type ({@link statesOf})
 * @param locale the user's language
 * @param messages the catalogue of the app
 * @returns the word of the state
 */
export function stateWord(
  state: string,
  descriptors: readonly ValueDescriptor[],
  locale: string,
  messages: Readonly<Record<string, string>>,
): string {
  const served = servedLabel(state, descriptors, locale);
  if (served !== null) return served;
  const key = `workflow.${state}`;
  return Object.hasOwn(messages, key) ? messages[key] : state;
}

/**
 * @param answer the states of a category, or nothing while they are not read or could not be read
 * @param kind a document type of the category
 * @returns the workflow states of the document type in the order of its workflow; none for a type the answer lacks
 */
export function statesOf(answer: CategoryStates | null | undefined, kind: string): ValueDescriptor[] {
  const found = answer?.kinds?.find((entry) => entry.id === kind);
  return Array.isArray(found?.states)
    ? found.states.filter((entry) => typeof entry?.id === 'string')
    : [];
}

/**
 * @param value a value
 * @param descriptors the descriptors of the field's values
 * @returns the descriptor of the value, or `null` for a value the descriptors do not name
 */
export function descriptorOf(
  value: string,
  descriptors: readonly ValueDescriptor[],
): ValueDescriptor | null {
  return descriptors.find((descriptor) => descriptor.id === value) ?? null;
}

/**
 * @param value a value
 * @param descriptors the descriptors of the field's values
 * @param locale the user's language
 * @returns the name of the value in the user's language, else in the other language, else the plain id
 */
export function valueLabel(
  value: string,
  descriptors: readonly ValueDescriptor[],
  locale: string,
): string {
  return localText(descriptorOf(value, descriptors)?.name, locale) ?? value;
}

/**
 * The options of a choice whose values are the `enum` of a schema: the set and the order are the schema's, the label
 * the served descriptor's.
 *
 * @param values the values of the `enum`, in their declared order ({@link enumValues})
 * @param descriptors the served descriptors of the field ({@link labelsOf})
 * @param locale the user's language
 * @returns one option per value, in the declared order
 */
export function enumOptions(
  values: readonly string[],
  descriptors: readonly ValueDescriptor[],
  locale: string,
): SelectOption[] {
  return values.map((value) => ({ value, label: valueLabel(value, descriptors, locale) }));
}

/**
 * The options of a choice whose values are served with their descriptors, such as the workflow states of a document
 * type ({@link statesOf}): the set, the order and the labels are the server's.
 *
 * @param descriptors the descriptors in the served order
 * @param locale the user's language
 * @returns one option per descriptor, in the served order
 */
export function descriptorOptions(
  descriptors: readonly ValueDescriptor[],
  locale: string,
): SelectOption[] {
  return descriptors.map((descriptor) => ({
    value: descriptor.id,
    label: localText(descriptor.name, locale) ?? descriptor.id,
  }));
}

/**
 * @param id an entry id
 * @param entries the entries of the catalog, retired ones included
 * @param locale the user's language
 * @returns the name of the entry in the user's language, else in the other language, else the plain id; a retired entry
 * is named as any other
 */
export function catalogLabel(id: string, entries: readonly CatalogEntry[], locale: string): string {
  const entry = entries.find((candidate) => candidate.id === id);
  return entry ? entryName(entry.name, locale, id) : id;
}

/**
 * @param value a value a select or a filter handed back
 * @param options the options it offered
 * @returns whether the value is one of the options
 */
export function isOffered(value: string, options: readonly (SelectOption | string)[]): boolean {
  return options.some((option) => (typeof option === 'string' ? option : option.value) === value);
}
