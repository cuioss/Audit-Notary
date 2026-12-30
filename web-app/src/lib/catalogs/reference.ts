/**
 * The one reader and the one writer of a reference in the web app. A reference is a typed link of the library
 * (https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-28): a path of
 * segments separated by `/`, either `catalogs/<catalog>/<id>`, an entry of a catalog, or
 * `<element>/<type>/<id>[/<type>/<id>]...`, a document or a thing inside one. A tag is the text of a link to a catalog
 * entry (GDR-STORE-23 of the same page). Every piece that cuts a reference into its parts, puts one together or asks
 * whether a text is one does it here, so the form is stated once.
 */

/** The first segment of a link to a catalog entry, which no content element may be. */
export const CATALOGS = 'catalogs';

/** The form of an element, a type, a catalog and the type of a further pair: lower-case letters, digits and hyphens. */
const NAME = /^[a-z0-9-]+$/;

/** The form of an id: letters, digits, underscores and hyphens. */
const ID = /^[A-Za-z0-9_-]+$/;

/** The parts of a link to a catalog entry. */
export interface CatalogReference {
  catalog: string;
  id: string;
}

/**
 * @param text a text
 * @returns the catalog and the id it names when it is a link to a catalog entry, `catalogs/<catalog>/<id>`, else `null`
 */
export function parseCatalogReference(text: string): CatalogReference | null {
  const segments = text.split('/');
  if (segments.length !== 3 || segments[0] !== CATALOGS) return null;
  const [, catalog, id] = segments;
  return NAME.test(catalog) && ID.test(id) ? { catalog, id } : null;
}

/**
 * @param catalog the id of a catalog
 * @param id the id of an entry
 * @returns the link to the entry, `catalogs/<catalog>/<id>`
 */
export function catalogReference(catalog: string, id: string): string {
  return `${CATALOGS}/${catalog}/${id}`;
}

/**
 * @param text a text
 * @returns the id of the entry it names when it is a link to a catalog entry, else the text itself
 */
export function referenceId(text: string): string {
  return parseCatalogReference(text)?.id ?? text;
}

/**
 * @param text a text
 * @returns whether it is a link to a document or to a thing inside one: `<element>/<type>/<id>` and any number of
 * further pairs `/<type>/<id>`, the element not `catalogs`
 */
function isDocumentLink(text: string): boolean {
  const segments = text.split('/');
  if (segments.length < 3 || segments.length % 2 === 0 || segments[0] === CATALOGS) return false;
  return segments.every((segment, index) =>
    index < 2 || index % 2 === 1 ? NAME.test(segment) : ID.test(segment),
  );
}

/**
 * @param text a text
 * @returns whether the library reads it as a typed link, as its `TypedLink.parse` does
 */
export function isTypedLink(text: string): boolean {
  return parseCatalogReference(text) !== null || isDocumentLink(text);
}

/**
 * @param text a text
 * @returns whether it is a tag: a link to a catalog entry
 */
export function isTagReference(text: string): boolean {
  return parseCatalogReference(text) !== null;
}
