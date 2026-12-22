/**
 * What every field of one form shares: the value it edits, the errors it shows, and where its texts come from. The
 * form (`SchemaForm`) provides one; the row editor of a `DataTable` provides another over the draft of one row, so
 * that a row edited and cancelled changes nothing.
 */
import { getContext, setContext } from 'svelte';
import type { FieldError } from '../api/errors';
import type { FieldLabels } from '../choices/choices';
import type { JsonSchema } from './schema';

/** The context of the fields of one form or of one row. */
export interface FormContext {
  /** The category, for the label keys. */
  readonly category: string;
  /** The kind, for the label keys. */
  readonly kind: string;
  /** The schema of the file, which `$ref` points into. */
  readonly root: JsonSchema;
  /**
   * The texts of the form, when they are not the catalogue's: the editor of a category shows the form of a draft with the
   * texts of the draft. Absent, the form reads the catalogue.
   */
  readonly messages?: Record<string, string>;
  /**
   * The labels the server serves for the values of the form's kept `enum`s, by the path of a field (AUN-WEB-4, Choices by
   * Their Source). Absent where the server serves none for the form: a value then shows the text of the catalogue.
   */
  readonly labels?: FieldLabels;
  /** Whether the form shows its value and offers no control. */
  readonly readonly: boolean;
  /**
   * The id of the line with which the form names the time zone of its date-and-time fields, once and above its first
   * field; absent where the form holds no such field. A date-and-time field refers to it and does not repeat the sentence.
   */
  readonly zoneNote?: string;
  /** The level of the heading of a first-level section. */
  readonly headingLevel: number;
  /** Whether the form is one part that a heading above it already names: that part's own title is not drawn. */
  readonly untitled?: boolean;
  /** Whether a table has the whole width of the form and not only the measure of a line of text (the lists of a configuration). */
  readonly wide?: boolean;
  /**
   * Whether the titled sections at the top of the form fold behind their heading, each starting folded (the configuration).
   * Absent or `false`, every section is open.
   */
  readonly foldSections?: boolean;
  /**
   * Tells the form that a folded section stands at this place, so that the form can open it to show a field it takes the
   * focus to. Absent, nothing is told.
   *
   * @param place the pointer of the section
   * @param open the call that opens it
   * @returns the call that tells that the section is gone
   */
  registerFold?(place: string, open: () => void): () => void;
  /**
   * @returns what a folded section has to show at a pointer: its errors (place and code of each) and the mandatory fields
   * below it that are empty while the form says so, as one text that is empty when there is nothing and is the same text
   * for the same problems, so that a section opens itself when the text changes and not when the same problem is read again
   */
  problemsWithin?(pointer: string): string;
  /** @returns the value of the field at a pointer into this context's value */
  valueAt(pointer: string): unknown;
  /**
   * Replaces the value at a pointer; `undefined` removes the property.
   *
   * @param pointer the place
   * @param next the new value
   * @param touched the place whose errors go stale (default: the place itself); a table passes its own pointer when
   * rows move, since the indices of the errors below it no longer fit
   */
  change(pointer: string, next: unknown, touched?: string): void;
  /** @returns the codes of the errors that stand at exactly this pointer */
  errorsAt(pointer: string): string[];
  /**
   * @returns the values the text of an error needs (the other pointer of a pair, the document type that a switch left out),
   * for the error with this code at exactly this pointer; none for a code whose text needs nothing
   */
  detailAt?(pointer: string, code: string): Record<string, string> | undefined;
  /** @returns whether an error stands at this pointer or below it (a table row shows that it has one) */
  hasErrorWithin(pointer: string): boolean;
  /** @returns whether the mandatory field at the pointer is empty and the form has been asked to say so */
  isMissing(pointer: string): boolean;
  /** Whether the form has been asked to say which mandatory fields are empty. */
  readonly showMissing: boolean;
  /**
   * Tells the form that a row editor holds changes that are not applied yet (the guard of a page that is left asks about
   * them). Absent, nothing is told.
   *
   * @returns the call that tells that the changes are applied or given up
   */
  holdDraft?(): () => void;
  /**
   * Tells the form that the person has left the field at this place: its browser errors show from now on, and follow
   * every input after it. Absent, nothing is told.
   *
   * @param place the pointer of the field that was left
   */
  leave?(place: string): void;
  /** @returns the errors of the server that still stand, with pointers into this context's value; `null` before an answer */
  serverErrors(): FieldError[] | null;
}

const FORM = Symbol('form-context');

/**
 * @param context the context the fields below use
 */
export function provideForm(context: FormContext): void {
  setContext(FORM, context);
}

/**
 * @returns the context of the form or the row this field stands in
 * @throws Error outside a form
 */
export function useForm(): FormContext {
  const context = getContext<FormContext | undefined>(FORM);
  if (!context) throw new Error('a field of the form kit stands outside a SchemaForm');
  return context;
}
