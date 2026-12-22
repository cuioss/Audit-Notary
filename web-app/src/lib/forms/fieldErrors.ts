/**
 * Which errors a form shows (AUN-WEB-4, Validation): the browser's own, until the server's verdict arrives; then the
 * server's, which win. The browser shows no error of a field before the person has left the field; from then on it
 * checks every input, so the error goes as soon as the value is right. A refused transition counts as leaving every
 * field. The server's error of a field goes when the field changes, and the browser's check of it shows again then.
 */
import type { FieldError } from '../api/errors';
import { hasMessage } from '../i18n';
import { pointerTokens, toPointer } from './schema';

/**
 * @param parent a pointer
 * @param child a pointer
 * @returns whether `child` is `parent` or lies below it
 */
export function isWithin(parent: string, child: string): boolean {
  return child === parent || child.startsWith(`${parent}/`);
}

/**
 * Whether a change at one place makes an error at another stale: the change is at the error's place, below it (the
 * error was about the whole list or row) or above it (the whole list or row was replaced).
 *
 * @param changed the pointer of the change
 * @param errorPointer the pointer of the error
 * @returns whether the error no longer stands
 */
export function isAffectedBy(changed: string, errorPointer: string): boolean {
  return isWithin(changed, errorPointer) || isWithin(errorPointer, changed);
}

/** Stands for every place of a form as left: a refused transition, or a row that is applied. */
export const EVERY_PLACE = 'every';

/** The places the person has left, or every place. */
export type LeftPlaces = readonly string[] | typeof EVERY_PLACE;

/**
 * @param left the places left
 * @param pointer the pointer of an error
 * @returns whether a left place is at, above or below the error's place
 */
function isLeft(left: LeftPlaces, pointer: string): boolean {
  return left === EVERY_PLACE || left.some((place) => isAffectedBy(place, pointer));
}

/**
 * The errors the form shows. A browser error shows only once the person has left its field (a left place at, above or
 * below its pointer), and from then on with every input, so it goes as soon as the value is right; the server's verdict
 * wins over it.
 *
 * @param server the errors of the last `422 VALIDATION`, minus the places changed since; `null` while there is none
 * @param browser the browser's check of the current value
 * @param touched the places changed since the server's answer
 * @param left the places the person has left, or {@link EVERY_PLACE}
 * @returns before an answer, the browser's errors at left places; after it, the server's, with the browser's again for a
 * left place that changed since (the browser errors the server did not repeat disappear when the answer arrives)
 */
export function effectiveErrors(
  server: FieldError[] | null,
  browser: FieldError[],
  touched: readonly string[],
  left: LeftPlaces,
): FieldError[] {
  const visible = browser.filter((error) => isLeft(left, error.pointer));
  if (server === null) return visible;
  const rechecked = visible.filter((error) =>
    touched.some((place) => isAffectedBy(place, error.pointer)),
  );
  return [...server, ...rechecked];
}

/**
 * The nearest pointer a field answers to: the pointer itself when it is one of the form's fields, else its closest
 * ancestor that is. An error at no field and at no ancestor of one (the root pointer `''`, a pointer into no known
 * property) is listed under the form; the error of a row that is no longer there stands at its table.
 *
 * @param pointer the pointer of an error
 * @param known the pointers of the form's fields
 * @returns the field's pointer, or `null` when it names none
 */
export function placeOf(pointer: string, known: ReadonlySet<string>): string | null {
  const tokens = pointerTokens(pointer);
  for (let length = tokens.length; length > 0; length -= 1) {
    const candidate = toPointer(tokens.slice(0, length));
    if (known.has(candidate)) return candidate;
  }
  return null;
}

/**
 * @param code the code of an error
 * @returns the catalogue key its text has: `form.error.<code in lower case, with hyphens>`
 */
export function errorKeyOf(code: string): string {
  return `form.error.${code.toLowerCase().replaceAll('_', '-')}`;
}

/**
 * @param code the code of a refusal at a tag field
 * @returns the catalogue key of its text at a tag field of a document: `form.tag.error.<code>` where the catalogue words
 * the refusal for the document (`TAG_NOT_APPLICABLE`, `TAG_RETIRED`; the texts of `form.error.*` name a person, which
 * the directory shows), otherwise the key of {@link errorKey}
 */
export function tagFieldErrorKey(code: string): string {
  const key = `form.tag.error.${code.toLowerCase().replaceAll('_', '-')}`;
  return hasMessage(key) ? key : errorKey(code);
}

/**
 * @param code the code of an error
 * @returns the catalogue key of its text, or `form.error.invalid` when the catalogue has none
 */
export function errorKey(code: string): string {
  const key = errorKeyOf(code);
  return hasMessage(key) ? key : 'form.error.invalid';
}
