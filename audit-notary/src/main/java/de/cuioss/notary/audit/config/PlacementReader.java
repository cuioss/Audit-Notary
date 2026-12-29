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

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;
import java.util.SequencedSet;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;

/**
 * Reads and checks {@code placement} of {@code audit-notary.yaml} ({@code doc/specification/configuration.adoc},
 * Placement and Validation). The form of a path, the overlap of two paths and the days of a rollover are the Git
 * library's rules and are asked through {@link RepositoryRules}.
 *
 * @param root          the mapping of the file
 * @param rules         the rules of the Git library
 * @param aliases       the aliases of {@code repositories}; {@code null} when it is no list
 * @param elements      the ids of the content elements of {@code categories}, in its order; {@code null} when it is
 *                      no list
 * @param documentTypes the document types of a content element; empty when they could not be read
 * @param unresolved    the pointers of the values with a placeholder that has no value
 */
record PlacementReader(YamlNode root, RepositoryRules rules, @Nullable Set<String> aliases,
@Nullable SequencedSet<String> elements, Function<String, Optional<Set<String>>> documentTypes,
Set<String> unresolved) {

    private static final String REPOSITORY = "repository";
    private static final String PATH = "path";
    private static final String FROM = "from";
    /** What has an entry beside the content elements. */
    private static final List<String> FIXED = List.of(PlacementMap.CONFIGURATION, PlacementMap.CATALOGS,
            PlacementMap.PERSONS);
    /**
     * The directory of the person entries in their repository, which takes no path of its own
     * (https://github.com/cuioss/git-document-repository/blob/main/doc/concepts/data-protection.adoc#the-person-directory).
     */
    private static final String PERSONS_DIRECTORY = "persons";
    private static final Comparator<PlacementMap.Place> BY_DAY = Comparator.comparing(PlacementMap.Place::from,
            Comparator.nullsFirst(Comparator.naturalOrder()));

    /**
     * @return the map; an entry that could not be read is left out, and its violation reported
     */
    PlacementMap read() {
        var placement = root.child("placement");
        var entries = new LinkedHashMap<String, List<PlacementMap.Place>>();
        var asked = new ArrayList<RepositoryRules.Placement>();
        var withoutStart = new HashSet<String>();
        for (String key : placement.keys()) {
            var node = placement.child(key);
            if (isSubject(node, key)) {
                entries.put(key, places(node, key, asked, withoutStart).stream().sorted(BY_DAY).toList());
            }
        }
        if (placement.isMapping()) {
            // A content element with the id of a fixed entry is in both lists, and is named once.
            Stream.concat(FIXED.stream(), elements == null ? Stream.empty() : elements.stream()).distinct()
                    .filter(id -> !entries.containsKey(id)).forEach(id -> missing(placement.child(id), id));
        }
        // The person entries come first, so that the entry whose path holds their files is the one refused.
        asked.sort(Comparator.comparing(entry -> !PlacementMap.PERSONS.equals(entry.subject())));
        rules.placements(asked, withoutStart).forEach(finding -> root.sink()
                .accept(new Violation(root.file(), finding.pointer(), finding.code(), finding.rule())));
        return new PlacementMap(entries, rules);
    }

    /** Reports the entry that is missing, and the content element that would share it as well. */
    private void missing(YamlNode node, String id) {
        node.report(ViolationCode.ENTRY_MISSING, "placement must have an entry for " + id);
        reserved(node, id);
    }

    /** Reports a content element with the id of a fixed entry, at that entry, present or not. */
    private void reserved(YamlNode node, String key) {
        if (elements != null && FIXED.contains(key) && elements.contains(key)) {
            // One entry cannot place both, and two keys of one name are no YAML.
            node.report(ViolationCode.RESERVED_ID, "is the entry of " + key + ", which no content element can be");
        }
    }

    /** Whether the key names something the configuration places. */
    private boolean isSubject(YamlNode node, String key) {
        if (elements == null) {
            return true;
        }
        if (FIXED.contains(key)) {
            reserved(node, key);
            return true;
        }
        if (elements.contains(key)) {
            return true;
        }
        var separator = key.indexOf('/');
        var element = separator < 0 ? key : key.substring(0, separator);
        if (FIXED.contains(element) || !elements.contains(element)) {
            node.report(ViolationCode.UNKNOWN_CATEGORY, "names no content element of categories");
            return false;
        }
        var types = documentTypes.apply(element);
        if (types.isPresent() && !types.get().contains(key.substring(separator + 1))) {
            node.report(ViolationCode.UNKNOWN_KIND, "names no document type of " + element);
            return false;
        }
        return true;
    }

    private List<PlacementMap.Place> places(YamlNode node, String key, List<RepositoryRules.Placement> asked,
            Set<String> withoutStart) {
        var rollsOver = !PlacementMap.CATALOGS.equals(key);
        List<YamlNode> rows = List.of(node);
        if (node.isList()) {
            rows = node.entries();
            if (!rollsOver) {
                node.report(ViolationCode.NO_ROLLOVER, "must be one entry: the catalogs do not roll over");
            } else if (rows.isEmpty()) {
                node.report(ViolationCode.MIN_ITEMS, "must be an entry or a non-empty list of them");
            }
        }
        var places = new ArrayList<PlacementMap.Place>();
        for (YamlNode row : rows) {
            var entry = entry(row, key, rollsOver || node.isList());
            if (entry.isPresent()) {
                asked.add(entry.get());
                places.add(new PlacementMap.Place(entry.get().repository(),
                        PlacementMap.PERSONS.equals(key) ? "" : entry.get().path(), entry.get().from()));
            } else if (!row.child(FROM).isPresent()) {
                // The entry may be the one the key starts with, so the library is not to miss that one.
                withoutStart.add(key);
            }
        }
        return places;
    }

    /** One entry as the library is asked about it; {@code dated} is false where a day is refused as such. */
    private Optional<RepositoryRules.Placement> entry(YamlNode row, String key, boolean dated) {
        if (!row.isMapping()) {
            row.report(row.isPresent() ? ViolationCode.TYPE : ViolationCode.REQUIRED, "must be a mapping with a repository");
            return Optional.empty();
        }
        if (Stream.of(REPOSITORY, PATH, FROM).anyMatch(member -> unresolved.contains(row.child(member).pointer()))) {
            // Reported already, and without the value the entry is not the one the administrator means.
            return Optional.empty();
        }
        var persons = PlacementMap.PERSONS.equals(key);
        row.allowKeys(persons ? Set.of(REPOSITORY, FROM) : Set.of(REPOSITORY, PATH, FROM));
        var repository = repository(row.child(REPOSITORY));
        var pathNode = row.child(PATH);
        var path = persons ? Optional.of(PERSONS_DIRECTORY) : path(pathNode, key);
        var fromNode = row.child(FROM);
        if (!dated && fromNode.isPresent()) {
            fromNode.report(ViolationCode.NO_ROLLOVER, "must not be set: the catalogs do not roll over");
            return Optional.empty();
        }
        var from = day(fromNode);
        if (repository.isEmpty() || path.isEmpty() || fromNode.isPresent() && from.isEmpty()) {
            return Optional.empty();
        }
        var pathPointer = !persons && pathNode.isPresent() ? pathNode.pointer() : row.pointer();
        return Optional.of(new RepositoryRules.Placement(row.pointer(), pathPointer, key, repository.get(), path.get(),
                from.orElse(null)));
    }

    private Optional<String> repository(YamlNode node) {
        var repository = node.text();
        repository.filter(alias -> aliases != null && !aliases.contains(alias)).ifPresent(
                _ -> node.report(ViolationCode.REFERENCE_NOT_FOUND, "names no configured repository"));
        return repository;
    }

    /** The path as it is written, because its form is the library's to judge; the key of the entry when none is. */
    private static Optional<String> path(YamlNode node, String key) {
        if (!node.isPresent()) {
            return Optional.of(key);
        }
        if (node.value() instanceof String path) {
            return Optional.of(path);
        }
        node.report(ViolationCode.TYPE, "must be a string");
        return Optional.empty();
    }

    private static Optional<LocalDate> day(YamlNode node) {
        var text = node.optionalText();
        if (text.isEmpty()) {
            return Optional.empty();
        }
        try {
            return Optional.of(LocalDate.parse(text.get()));
        } catch (DateTimeParseException _) {
            node.report(ViolationCode.PATTERN, "must be a day such as 2027-01-01");
            return Optional.empty();
        }
    }
}
