/*
 * Copyright © 2026-present Oliver Wolff
 *
 * SPDX-License-Identifier: FSL-1.1-ALv2
 *
 * Licensed under the Functional Source License, Version 1.1, ALv2 Future License
 * (the "License"); you may not use this file except in compliance with the License.
 * The License is in the file LICENSE.md at the root of this repository and at
 * https://github.com/cuioss/Audit-Notary/blob/main/LICENSE.md.
 */
package de.cuioss.notary.audit.mock;

/**
 * The pseudonyms of the persons of the scenarios, in the form of the library: {@code p-} and 26 characters of Crockford
 * base32. The files of the scenarios write them in a short form, which the mock expands where it reads them
 * ({@code web-mock/README.adoc}, The Pseudonyms of the Persons).
 */
public final class PersonIds {

    /** Alex Example, the user of {@code workshop}. */
    public static final String ALEX_EXAMPLE = "p-01JZP0000000000000004C1A9E";

    /** Jordan Weber, the other person of the scenarios. */
    public static final String JORDAN_WEBER = "p-01JZP0000000000000002B7F10";

    /** Lea Brandt. */
    public static final String LEA_BRANDT = "p-01JZP00000000000000061C0D4";

    /** Mira Haas, not yet bound to a login. */
    public static final String MIRA_HAAS = "p-01JZP0000000000000007D52E8";

    /** Sam Okafor. */
    public static final String SAM_OKAFOR = "p-01JZP0000000000000009E33A1";

    /** Noor Haddad, who releases and administers the catalogs. */
    public static final String NOOR_HADDAD = "p-01JZP0000000000000007D2E58";

    /** Priya Raman, not yet bound to a login. */
    public static final String PRIYA_RAMAN = "p-01JZP000000000000000B3F1C7";

    /** Tomas Ferreira, not yet bound to a login. */
    public static final String TOMAS_FERREIRA = "p-01JZP000000000000000E08A52";

    /** Nadia Kovac, whom the prefill of the directory creates. */
    public static final String NADIA_KOVAC = "p-01JZP0000000000000005C2D19";

    /** Omar Haddad, whom the prefill of the directory creates. */
    public static final String OMAR_HADDAD = "p-01JZP000000000000000A7E341";

    /** Robin Newcomer, the first candidate of a first login. */
    public static final String ROBIN_NEWCOMER = "p-01JZP0000000000000003D7A15";

    /** Rowan Newman, the second candidate of a first login. */
    public static final String ROWAN_NEWMAN = "p-01JZP0000000000000008E2B40";

    /** The entry a first login creates when it binds no candidate. */
    public static final String NEW_ENTRY = "p-01JZP0000000000000009B7E21";

    /** A pseudonym that is no candidate of the first login. */
    public static final String NO_CANDIDATE = "p-01JZP0000000000000000B0B0B";

    /** Sam Firstuser, the user of {@code new-installation}. */
    public static final String SAM_FIRSTUSER = "p-01JZP0000000000000000A11CE";

    /** Kim Reader, the user of {@code read-only}. */
    public static final String KIM_READER = "p-01JZP00000000000000071D0C3";

    /** A former person, whose entry was erased. */
    public static final String FORMER_PERSON = "p-01JZP0000000000000000F8A42";

    /** A pseudonym the directory answers with {@code 404 NOT_FOUND}. */
    public static final String UNKNOWN_PERSON = "p-01JZP0000000000000003B9D00";

    private PersonIds() {
    }
}
