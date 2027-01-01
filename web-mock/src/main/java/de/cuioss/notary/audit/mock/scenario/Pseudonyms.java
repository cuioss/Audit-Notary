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
package de.cuioss.notary.audit.mock.scenario;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * The short form in which the scenario and data files write the pseudonym of a person, and its expansion to the form of
 * the library, {@code p-} and 26 characters of Crockford base32
 * (https://github.com/cuioss/git-document-repository/blob/main/git-directory/src/main/java/de/cuioss/git/document/directory/Pseudonyms.java,
 * {@code FORM}).
 * <p>
 * The short form is {@code p-} and six hexadecimal digits in lower case. The expansion puts a fixed text between the
 * two and writes the digits in upper case, so two persons never share a pseudonym and the order of the pseudonyms is
 * the order of the short forms. A short form that is part of a longer name is left as it is: the data file
 * {@code directory-person-p-2b7f10-former.json} keeps its name.
 */
final class Pseudonyms {

    private static final Pattern SHORT_FORM = Pattern.compile("(?<![0-9A-Za-z-])p-([0-9a-f]{6})(?![0-9A-Za-z])");

    /** What stands before the six digits: the first 20 of the 26 characters. */
    private static final String PREFIX = "p-01JZP000000000000000";

    private Pseudonyms() {
    }

    /**
     * Expands every pseudonym of a text.
     *
     * @param text the text of a scenario or data file
     * @return the text with every short form in the form of the library
     */
    static String expand(String text) {
        return SHORT_FORM.matcher(text).replaceAll(found -> PREFIX + found.group(1).toUpperCase(Locale.ROOT));
    }
}
