/**
 * The diff of a category's files as the person who activates it reads it (UC-KND-4, rest-api.adoc, The Review: the Diff of
 * the Files): one section per file, every change of it as the page of a release draws a change of a document.
 */
import type { DefinitionDiff } from '../api/types';
import { pointerTokens } from '../forms/schema';
import type { ReleaseGroup } from '../views/documents/ReleaseFlow.svelte';
import type { Translate } from '../documents/saveLabel';

/**
 * @param pointer the JSON Pointer of a change: a place in a file of JSON or YAML, a key of a `.properties` file, `""` for the
 * whole text of a file
 * @returns the place in words, empty for the whole file
 */
export function placeOf(pointer: string): string {
  return pointerTokens(pointer).join(' › ');
}

/**
 * @param diff the diff
 * @param nameOf the words of a file, by its path
 * @param t the translation function
 * @returns the sections of the record, one per file in the order of the diff
 */
export function definitionGroups(
  diff: DefinitionDiff,
  nameOf: (path: string) => string,
  t: Translate,
): ReleaseGroup[] {
  return diff.sections.map((section) => ({
    key: section.part,
    title:
      section.status === 'changed'
        ? nameOf(section.part)
        : t(`definition.diff.${section.status}`, { file: nameOf(section.part) }),
    changes: section.changes.map((change, index) => ({
      key: `${section.part}:${index}`,
      pointer: change.pointer,
      label: placeOf(change.pointer),
      before: change.before,
      after: change.after,
    })),
  }));
}

/**
 * @param value one side of a change
 * @returns it as text: a string as it is, any other value as compact JSON
 */
export function valueText(value: unknown): string {
  if (typeof value === 'string') return value;
  return JSON.stringify(value) ?? '';
}
