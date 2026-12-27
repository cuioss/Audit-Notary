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

import java.util.regex.Pattern;

/**
 * Reads a scenario file or a data file that names an entry of a catalog as {@code <catalog>:<id>}: the loader and the
 * registry serve every such reference in the form of the library, {@code catalogs/<catalog>/<id>}
 * (https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-28), so a file
 * may hold either form and the mock answers with one. A link to a document ({@code isms-register:risk/R-042}) is no
 * reference to a catalog entry and stays as it is. The web app's {@code scenarioFetch.ts} reads the files by the same
 * rule.
 */
final class ColonReferences {

    /**
     * The name of a declared catalog, a colon and an id, where no name, id or path runs on before the catalog and
     * none after the id: a link to a document whose alias is the name of a catalog ({@code service:note/N-1}) is none.
     */
    private static final Pattern COLON_FORM = Pattern.compile("(?<![A-Za-z0-9_/-])(company|data-class|external"
            + "|external-party-type|incident-severity|notification-channel|response-action|role|root-cause-category"
            + "|service|skill|system|team|topic):([A-Za-z0-9_-]+)(?![A-Za-z0-9_/#-])");

    private ColonReferences() {
    }

    /**
     * Writes every reference to a catalog entry of a JSON text in the form of the library.
     *
     * @param text the JSON text of a scenario file or a data file
     * @return the text, each {@code <catalog>:<id>} as {@code catalogs/<catalog>/<id>}
     */
    static String inPathForm(String text) {
        return COLON_FORM.matcher(text).replaceAll("catalogs/$1/$2");
    }
}
