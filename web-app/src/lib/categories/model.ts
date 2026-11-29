/**
 * What the pages of the category administration know (UC-KND-2 to UC-KND-4; rest-api.adoc, Category and Configuration
 * Requests): who may see them, their addresses, the words of a file and of a document type, and which file the editor shows.
 */
import type { Definition, DefinitionFile, JsonSchema, Session } from '../api/types';
import { isObject } from '../forms/schema';
import { formatAddress } from '../routes';

/** The reserved alias the two rights of this section are listed under (rest-api.adoc, The Rights and Where the Requests Live). */
export const CONFIGURATION_ALIAS = 'configuration';

/** The form of the id of a category, as the server checks it (rest-api.adoc, A New Category and a Copy). */
export const CATEGORY_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * @param session the session
 * @returns whether the user holds a right of this section: a category administrator, or a configuration administrator, who
 * is permitted what a category administrator is (AUN-CONF-5)
 */
export function canAdminister(session: Session | null): boolean {
  return (
    session?.rights.some(
      (right) =>
        right.repository === CONFIGURATION_ALIAS &&
        (right.actions.includes('administer-categories') ||
          right.actions.includes('administer-configuration')),
    ) ?? false
  );
}

/**
 * @param category the category id
 * @param file the path of the file shown; the first file without it
 * @returns the address of the definition and the editor
 */
export function editAddress(category: string, file?: string | null): string {
  return formatAddress({
    route: 'categories.edit',
    params: { category },
    ...(file ? { query: { file } } : {}),
  });
}

/**
 * @param category the category id
 * @returns the address of the review of the activation
 */
export function activateAddress(category: string): string {
  return formatAddress({ route: 'categories.activate', params: { category } });
}

/**
 * Chooses the file the editor shows: the one the address names, else the first.
 *
 * @param files the files of the definition, in the order of the layout
 * @param wanted the `file` of the address
 * @returns the file, `null` for a definition without files
 */
export function currentFile<T extends { path: string }>(
  files: readonly T[],
  wanted: string | undefined,
): T | null {
  return files.find((file) => file.path === wanted) ?? files[0] ?? null;
}

/**
 * Chooses the document type the previews show: the type of the current file, else the first one the category has.
 *
 * @param definition the definition
 * @param file the current file
 * @returns the id of the document type, `null` for a category without one
 */
export function previewKind(definition: Definition, file: DefinitionFile | null): string | null {
  return file?.kind ?? definition.kinds[0]?.id ?? null;
}

/**
 * @param path the path of a file below the category's directory
 * @returns the name of a recipe, `recipes/stride.yaml` is `stride`
 */
export function recipeName(path: string): string {
  const name = path.split('/').at(-1) ?? path;
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

/** The words of a file of a definition: the catalogue key and what it needs. */
export interface FileWords {
  /** The catalogue key. */
  key: string;
  /** The values of the key: the document type, the recipe, the language. */
  params: Record<string, string>;
}

/**
 * The words of a file are those of what it is for, never its format: "Fields of Note", not `note/schema.json`.
 *
 * @param file the file
 * @param kindName the name of a document type
 * @param languageName the name of a language
 * @returns the key and its values
 */
export function fileWords(
  file: DefinitionFile,
  kindName: (kind: string) => string,
  languageName: (language: string) => string,
): FileWords {
  const kind = file.kind ? kindName(file.kind) : '';
  switch (file.type) {
    case 'schema':
    case 'workflow':
    case 'template':
      return { key: `definition.file.${file.type}`, params: { kind } };
    case 'recipe':
      return { key: 'definition.file.recipe', params: { name: recipeName(file.path) } };
    case 'messages':
      return {
        key: 'definition.file.messages',
        params: { language: languageName(file.language ?? '') },
      };
    default:
      return { key: `definition.file.${file.type}`, params: {} };
  }
}

/**
 * @param files the files of the definition
 * @returns the text of each file by its path
 */
export function textsOf(files: readonly DefinitionFile[]): Record<string, string> {
  return Object.fromEntries(files.map((file) => [file.path, file.content]));
}

/**
 * @param definition the definition
 * @returns whether the user may change it: a custom category; a delivered one is read and copied, never changed
 */
export function isChangeable(definition: Definition): boolean {
  return definition.origin === 'custom';
}

/**
 * @param summary the summary of an activation, "Activated version 2"
 * @returns its version, `null` when the summary names none
 */
export function versionOfSummary(summary: string): number | null {
  const found = /(\d+)\s*$/.exec(summary);
  return found ? Number(found[1]) : null;
}

/**
 * Reads the text of a `schema.json` for the form that the editor shows from it.
 *
 * @param text the typed text of the file
 * @returns the schema; `null` while the text does not read, or holds no properties to build a form from
 */
export function parseSchema(text: string | undefined): JsonSchema | null {
  if (text === undefined) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isObject(parsed) || !isObject(parsed.properties)) return null;
    return parsed as JsonSchema;
  } catch {
    return null;
  }
}
