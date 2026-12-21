/**
 * What a view reads of the served options (AUN-WEB-4, Choices by Their Source): the labels of an element and the
 * workflow states of a category, read when the view is drawn and again when what they are read for changes.
 *
 * A read that fails leaves nothing: a value is then shown by its plain id (`valueLabel` of `choices.ts`). A view that has no
 * other source for the options of a choice says so where they would stand and offers `retry`, as every read of the app does.
 */
import { apiClient } from '../api/client';
import type { CategoryStates, LabelsAnswer } from '../api/types';

/** The answer of one served read; `current` is `null` while it is read, or when it could not be read. */
export class Served<T> {
  current = $state.raw<T | null>(null);
  /** Whether the last read failed; it is `false` again as soon as the read is made again. */
  failed = $state(false);
  /** Counts the requests to read again, so that `retry` runs the read of the effect once more. */
  #attempt = $state(0);

  /**
   * Must be built while a component is initialised: the read runs in an effect of that component.
   *
   * @param read reads the answer; what it reads reactively reads it again when it changes
   */
  constructor(read: () => Promise<T> | null) {
    $effect(() => {
      void this.#attempt;
      let live = true;
      this.current = null;
      this.failed = false;
      read()?.then(
        (answer) => {
          if (live) this.current = answer;
        },
        () => {
          if (live) this.failed = true;
        },
      );
      return () => {
        live = false;
      };
    });
  }

  /** Reads the answer again, after it failed. */
  retry(): void {
    this.#attempt += 1;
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
