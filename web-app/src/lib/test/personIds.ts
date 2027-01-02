/**
 * The pseudonyms of the persons of the scenarios of the mock, in the form of the library: `p-` and 26 characters of
 * Crockford base32. The files of the scenarios write them in a short form, which the mock and the readers of its files
 * expand (web-mock/README.adoc, "The Pseudonyms of the Persons").
 */

/** Alex Example, the user of `workshop`. */
export const ALEX_EXAMPLE = 'p-01JZP0000000000000004C1A9E';

/** Jordan Weber, the other person of the scenarios. */
export const JORDAN_WEBER = 'p-01JZP0000000000000002B7F10';

/** Lea Brandt. */
export const LEA_BRANDT = 'p-01JZP00000000000000061C0D4';

/** Mira Haas, not yet bound to a login. */
export const MIRA_HAAS = 'p-01JZP0000000000000007D52E8';

/** Sam Okafor. */
export const SAM_OKAFOR = 'p-01JZP0000000000000009E33A1';

/** Noor Haddad, who releases and administers the catalogs. */
export const NOOR_HADDAD = 'p-01JZP0000000000000007D2E58';

/** Nadia Kovac, whom the prefill of the directory creates. */
export const NADIA_KOVAC = 'p-01JZP0000000000000005C2D19';

/** Omar Haddad, whom the prefill of the directory creates. */
export const OMAR_HADDAD = 'p-01JZP000000000000000A7E341';

/** Robin Newcomer, the first candidate of a first login. */
export const ROBIN_NEWCOMER = 'p-01JZP0000000000000003D7A15';

/** Rowan Newman, the second candidate of a first login. */
export const ROWAN_NEWMAN = 'p-01JZP0000000000000008E2B40';

/** The entry a first login creates when it binds no candidate. */
export const NEW_ENTRY = 'p-01JZP0000000000000009B7E21';

/** A former person, whose entry was erased. */
export const FORMER_PERSON = 'p-01JZP0000000000000000F8A42';

/** A pseudonym the directory answers with `404 NOT_FOUND`. */
export const UNKNOWN_PERSON = 'p-01JZP0000000000000003B9D00';
