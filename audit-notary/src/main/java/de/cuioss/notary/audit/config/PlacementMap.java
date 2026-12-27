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
package de.cuioss.notary.audit.config;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * The placement map of {@code audit-notary.yaml} → {@code placement} (AUN-CONF-1, Placement): where every content
 * element, the configuration area, the organisation catalogs and the person entries lie. Which entry is in force at an
 * instant is the Git library's to say, so a map with {@link RepositoryRules#NONE} names no place.
 */
public final class PlacementMap {

    /** The key of the configuration area. */
    public static final String CONFIGURATION = "configuration";
    /** The key of the organisation catalogs. */
    public static final String CATALOGS = "catalogs";
    /** The key of the person entries. */
    public static final String PERSONS = "persons";

    private final Map<String, List<Place>> entries;
    private final RepositoryRules rules;

    /**
     * @param entries the entries by their key, the id of an element or {@code <element>/<document type>}; each with the
     *                entry it starts with first and every further one by its day
     * @param rules   the rules of the Git library, which says which entry is in force at an instant
     */
    public PlacementMap(Map<String, List<Place>> entries, RepositoryRules rules) {
        this.entries = entries.entrySet().stream()
                .collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, entry -> List.copyOf(entry.getValue())));
        this.rules = rules;
    }

    /**
     * @return the entries by their key, each with the entry it starts with first and every further one by its day
     */
    public Map<String, List<Place>> entries() {
        return entries;
    }

    /**
     * @param element the id of a content element, {@link #CONFIGURATION}, {@link #CATALOGS} or {@link #PERSONS}
     * @param at      the instant
     * @return the place that takes what is new at the instant; empty when the map has no entry for the element, or
     *         when the rules of the Git library name none
     */
    public Optional<Place> place(String element, Instant at) {
        return inForce(entries.getOrDefault(element, List.of()), at);
    }

    /**
     * @param element      the id of a content element
     * @param documentType the id of one of its document types
     * @param at           the instant
     * @return the place that takes the new documents of the type at the instant, from the entry of the document type
     *         when it has one of its own and from its element's otherwise; empty when the map has neither
     */
    public Optional<Place> place(String element, String documentType, Instant at) {
        var own = entries.get(element + "/" + documentType);
        return own == null ? place(element, at) : inForce(own, at);
    }

    private Optional<Place> inForce(List<Place> places, Instant at) {
        var index = rules.inForce(places.stream().map(Place::from).toList(), at);
        return index.isPresent() ? Optional.of(places.get(index.getAsInt())) : Optional.empty();
    }

    /**
     * One entry of the map.
     *
     * @param repository the alias of the repository
     * @param path       the path in the repository, empty for its root; empty also for {@link #PERSONS}, whose layout
     *                   is the Git library's
     * @param from       the day from which the entry is in force; {@code null} for the entry the element starts with
     */
    public record Place(String repository, String path, @Nullable LocalDate from) {
    }
}
