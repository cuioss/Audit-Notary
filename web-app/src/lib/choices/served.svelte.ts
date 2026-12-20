/**
 * What a view reads of the served options (AUN-WEB-4, Choices by Their Source): the labels of an element and the
 * workflow states of a category, read when the view is drawn and again when what they are read for changes.
 *
 * A read that fails leaves nothing: a value is then shown by its plain id (`valueLabel` of `choices.ts`) and a choice offers the
 * values the schema declares, so a missing label never hides a value or blocks an edit.
 */
import { apiClient } from '../api/client';
import type { CategoryStates, LabelsAnswer } from '../api/types';

/** The answer of one served read; `current` is `null` while it is read, or when it could not be read. */
export class Served<T> {
  current = $state.raw<T | null>(null);

  /**
   * Must be built while a component is initialised: the read runs in an effect of that component.
   *
   * @param read reads the answer; what it reads reactively reads it again when it changes
   */
  constructor(read: () => Promise<T> | null) {
    $effect(() => {
      let live = true;
      this.current = null;
      read()?.then(
        (answer) => {
          if (live) this.current = answer;
        },
        () => {},
      );
      return () => {
        live = false;
      };
    });
  }
}

/**
 * @param element a module (`threat-models`, `isms`, `samm`, `incident-reports`) or `directory`, or a getter of it
 * @returns the served labels of the element's kept `enum`s
 */
export function servedLabels(element: string | (() => string | null)): Served<LabelsAnswer> {
  return new Served(() => {
    const id = typeof element === 'function' ? element() : element;
    return id === null ? null : apiClient.getLabels(id);
  });
}

/**
 * @param category a category, or a getter of it
 * @returns the served workflow states of the category's document types
 */
export function servedStates(category: string | (() => string | null)): Served<CategoryStates> {
  return new Served(() => {
    const id = typeof category === 'function' ? category() : category;
    return id === null ? null : apiClient.getCategoryStates(id);
  });
}
