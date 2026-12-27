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

import java.util.Arrays;
import java.util.Optional;
import java.util.TreeSet;
import java.util.stream.Collectors;

/**
 * The built-in handlers of the engine a route may name instead of a static body. This enum is the single definition:
 * the scenario loader admits exactly its names and the engine dispatches over it exhaustively, so the two cannot drift.
 */
public enum Handler {

    /** {@code POST /api/v1/render/asciidoc}: the deterministic preview of the form kit. */
    RENDER_ASCIIDOC("render-asciidoc", false),

    /**
     * {@code GET /api/v1/search}: the search of documents over the {@code data_file} of the route, restricted to the
     * repositories the scenario's rights grant {@code read} on; {@code q} and the tag filter narrow it, and with a tag
     * filter {@code q} may be absent.
     */
    SEARCH_DOCUMENTS("search-documents", true),

    /**
     * {@code GET /api/v1/documents/{repository}?kind=&state=&tagAll=&tagAny=&tagNone=}: the document list over the
     * {@code data_file} of the route, which holds the list body {@code {"repository", "documents": [...],
     * "truncated"}}. {@code kind} and {@code state} keep the rows of that kind and state, the tag filter the rows whose
     * {@code tags} pass it; without a query the answer is the file. A tag that is in no tag catalog, or in one whose
     * {@code appliesTo} does not name documents, answers {@code 422 VALIDATION} with {@code REFERENCE_NOT_FOUND} at
     * the pointer of the value ({@code /tagAll/0}).
     */
    DOCUMENT_LIST("document-list", true),

    /**
     * The entry requests of one catalog over the {@code data_file} of the route, which holds
     * {@code {"catalog", "entries": [...]}}: {@code GET} reads an entry, {@code PUT} saves it, {@code POST} of
     * {@code .../retirement} retires it. The route key is a template with the segment {@code {id}}.
     */
    CATALOG_ENTRY("catalog-entry", true),

    /**
     * {@code GET /api/v1/directory/persons?q=<text>&team=<id>}: the person list over the {@code data_file} of the
     * route, which holds {@code {"teams": [{"id", "parent"}], "persons": [...]}}. {@code q} keeps the persons whose
     * name or initials contain the text, {@code team} the persons with a membership in that team
     * or in a team below it; the answer is ordered by name, capped at 100 and says whether it was cut.
     */
    DIRECTORY_PERSONS("directory-persons", true),

    /**
     * {@code GET /api/v1/isms/risks/draft?origin=}: the draft of a risk from a gap of a SAMM assessment or a threat of a
     * threat model, built from the gap answers and the threat-model reads the scenario already holds. A route whose key
     * lists the query {@code origin} is more specific than the key without a query and so overrides the handler for that
     * one origin, but only a route of the same level: a route of the current state is matched before any route of the
     * scenario ({@code Scenario.match}), so a refusal of the scenario does not override the handler row of a state, and
     * the refusal and the handler row both belong to the state or both to the scenario.
     */
    RISK_DRAFT("risk-draft", false),

    /**
     * {@code GET /api/v1/rail}: the entries of the rail over the {@code data_file} of the route, which holds
     * {@code {"configuration": {"categories", "rail"}, "elements": [...]}}: the groups and the order of the configuration,
     * without the elements that are switched off or that the scenario's rights do not let the user read, and with the
     * fixed lenses at their places.
     */
    RAIL("rail", true);

    private final String id;
    private final boolean dataFile;

    Handler(String id, boolean dataFile) {
        this.id = id;
        this.dataFile = dataFile;
    }

    /**
     * Whether the handler reads a data file the route names with {@code data_file}.
     *
     * @return {@code true} when the route needs, and only then may carry, a {@code data_file}
     */
    public boolean usesDataFile() {
        return dataFile;
    }

    /**
     * The name a scenario file uses.
     *
     * @return the name of the handler in a scenario
     */
    public String id() {
        return id;
    }

    /**
     * Looks a handler up by its name in a scenario.
     *
     * @param name the name
     * @return the handler, or empty for an unknown name
     */
    public static Optional<Handler> byId(String name) {
        return Arrays.stream(values()).filter(handler -> handler.id.equals(name)).findFirst();
    }

    /**
     * The names a scenario may use, sorted, for the message of a refusal.
     *
     * @return the sorted names
     */
    public static String ids() {
        return Arrays.stream(values()).map(Handler::id).collect(Collectors.toCollection(TreeSet::new)).toString();
    }
}
