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
package de.cuioss.notary.audit.service;

import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.git.document.store.TypedLink;
import de.cuioss.notary.audit.config.PlacementMap;
import de.cuioss.notary.audit.config.RepositorySettings;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * The entries of the library's registry for the placement map: one per entry of the map, whose alias is a logical name
 * and whose path is the entry's, so that several entries share one repository
 * (GDR-STORE-30, https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-30).
 *
 * @param byRepository the entries of each repository by its configured alias, in the order of {@code repositories}; a
 *                     repository the map does not name has one entry at its root, because it is kept and fetched like
 *                     the others
 * @param aliases      the logical alias of each key of the map
 */
record RegistryEntries(Map<String, List<StoreRepository>> byRepository, Map<String, String> aliases) {

    private static final String SEPARATOR = "--";

    /**
     * @param repositories the configured repositories
     * @param placement    the validated placement map
     * @return the entries
     */
    static RegistryEntries of(List<RepositorySettings> repositories, PlacementMap placement) {
        // An element keeps its id as its alias, so the elements come before the document types with an entry.
        var keys = placement.entries().keySet().stream()
                .sorted(Comparator.comparing((String key) -> key.contains("/")).thenComparing(Comparator.naturalOrder()))
                .toList();
        var taken = new HashSet<String>();
        // The library keeps this alias for the links to catalog entries (GDR-STORE-28).
        taken.add(TypedLink.CATALOGS);
        Map<String, String> aliases = new HashMap<>();
        keys.forEach(key -> aliases.put(key, free(key.replace("/", SEPARATOR), taken)));
        Map<String, List<StoreRepository>> entries = new LinkedHashMap<>();
        for (RepositorySettings repository : repositories) {
            var placed = new ArrayList<StoreRepository>();
            for (String key : keys) {
                placement.entries().get(key).stream().filter(place -> place.repository().equals(repository.alias()))
                        .map(place -> entry(aliases.get(key), repository, path(key, place), place)).forEach(placed::add);
            }
            if (placed.isEmpty()) {
                placed.add(new StoreRepository(free("repository" + SEPARATOR + repository.alias(), taken),
                        RepositoryService.libraryRemote(repository), repository.confidentiality(),
                        repository.retention()));
            }
            entries.put(repository.alias(), List.copyOf(placed));
        }
        return new RegistryEntries(entries, Map.copyOf(aliases));
    }

    /**
     * @return every entry, for the registry
     */
    List<StoreRepository> all() {
        return byRepository.values().stream().flatMap(Collection::stream).toList();
    }

    private static StoreRepository entry(String alias, RepositorySettings repository, String path,
            PlacementMap.Place place) {
        return new StoreRepository(alias, RepositoryService.libraryRemote(repository), path,
                repository.confidentiality(), repository.retention(), place.from());
    }

    /** The person entries have no path of their own; the library keeps them in the directory of this name. */
    private static String path(String key, PlacementMap.Place place) {
        return PlacementMap.PERSONS.equals(key) ? PlacementMap.PERSONS : place.path();
    }

    /** A name no other entry has: an element can have an id that reads like the name of a document type's entry. */
    private static String free(String wanted, Set<String> taken) {
        var name = wanted;
        for (int count = 1; !taken.add(name); count++) {
            name = wanted + SEPARATOR + count;
        }
        return name;
    }
}
