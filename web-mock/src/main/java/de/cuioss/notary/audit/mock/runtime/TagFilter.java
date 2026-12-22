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
package de.cuioss.notary.audit.mock.runtime;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The tag filter of the persons, the document lists and the search (doc/specification/rest-api.adoc, <em>The Tag
 * Filter</em>): {@code tagAll} keeps what carries every tag named, {@code tagAny} what carries at least one,
 * {@code tagNone} what carries none; the three are combined with "and", and an empty value counts as absent, as does
 * one that holds blanks only. One predicate for every handler that filters by tags, so the persons, the document list
 * and the search cannot drift apart.
 *
 * @param all  the values of {@code tagAll}, in the order sent and without the blanks at their ends, empty ones
 *             included so that a pointer names the position in the request
 * @param any  the values of {@code tagAny}, in the order sent
 * @param none the values of {@code tagNone}, in the order sent
 */
record TagFilter(List<String> all, List<String> any, List<String> none) {

    /** The query parameter that keeps what carries every tag named. */
    static final String ALL_PARAMETER = "tagAll";

    /** The query parameter that keeps what carries at least one tag named. */
    static final String ANY_PARAMETER = "tagAny";

    /** The query parameter that keeps what carries none of the tags named. */
    static final String NONE_PARAMETER = "tagNone";

    /**
     * Copies the lists.
     *
     * @param all  the references of {@code tagAll}
     * @param any  the references of {@code tagAny}
     * @param none the references of {@code tagNone}
     */
    TagFilter {
        all = List.copyOf(all);
        any = List.copyOf(any);
        none = List.copyOf(none);
    }

    /**
     * The filter a request names; every parameter may be repeated once per tag, each value is read without the
     * blanks at its ends, and an empty value counts as absent (it stays in the list for the position of the
     * pointers).
     *
     * @param request the request
     * @return the filter, empty when the request names no tag
     */
    static TagFilter of(MockRequest request) {
        return new TagFilter(valuesOf(request, ALL_PARAMETER), valuesOf(request, ANY_PARAMETER),
                valuesOf(request, NONE_PARAMETER));
    }

    private static List<String> valuesOf(MockRequest request, String parameter) {
        return request.queryParameterValues(parameter).stream().map(MockEngine::blanksTrimmed).toList();
    }

    private static List<String> nonEmpty(List<String> values) {
        return values.stream().filter(value -> !value.isEmpty()).toList();
    }

    /**
     * Whether the filter names no tag at all.
     *
     * @return {@code true} without any tag value
     */
    boolean isEmpty() {
        return nonEmpty(all).isEmpty() && nonEmpty(any).isEmpty() && nonEmpty(none).isEmpty();
    }

    /**
     * The JSON Pointers of the values that name no tag the list may be filtered by: a reference that is in no tag
     * catalog, or in one whose {@code appliesTo} does not name what the list holds. A retired tag is known; an empty
     * value counts as absent and is skipped, but it keeps its place in the index.
     *
     * @param known the tag references the list may be filtered by
     * @return the pointers ({@code /tagAll/0}, {@code /tagAny/1}), in the order of the parameters; empty when every
     *         value is known
     */
    List<String> unknownPointers(Set<String> known) {
        Map<String, List<String>> parameters = new LinkedHashMap<>();
        parameters.put(ALL_PARAMETER, all);
        parameters.put(ANY_PARAMETER, any);
        parameters.put(NONE_PARAMETER, none);
        List<String> pointers = new ArrayList<>();
        parameters.forEach((name, references) -> {
            for (int index = 0; index < references.size(); index++) {
                String reference = references.get(index);
                if (!reference.isEmpty() && !known.contains(reference)) {
                    pointers.add("/" + name + "/" + index);
                }
            }
        });
        return pointers;
    }

    /**
     * Whether a row or an entry that carries these tags passes the filter.
     *
     * @param tags the member {@code tags} of the row, a list of tag references; a missing member carries no tag
     * @return {@code true} when every tag of {@code tagAll}, at least one of {@code tagAny} (or no {@code tagAny})
     *         and none of {@code tagNone} is carried
     */
    boolean keeps(JsonNode tags) {
        Set<String> carried = new HashSet<>();
        tags.forEach(tag -> carried.add(tag.asText()));
        List<String> anyNamed = nonEmpty(any);
        return carried.containsAll(nonEmpty(all))
                && (anyNamed.isEmpty() || anyNamed.stream().anyMatch(carried::contains))
                && nonEmpty(none).stream().noneMatch(carried::contains);
    }
}
