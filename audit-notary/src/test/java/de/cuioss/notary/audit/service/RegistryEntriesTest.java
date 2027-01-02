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

import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.store.RepositoryRegistry;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.notary.audit.config.PlacementMap;
import de.cuioss.notary.audit.config.PlacementMap.Place;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.config.RepositorySettings;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("RegistryEntries: the placement map as entries of the library's registry (AUN-CONF-2, GDR-STORE-30)")
class RegistryEntriesTest {

    private static RepositorySettings repository(String alias) {
        return new RepositorySettings(alias, "file:/srv/" + alias + ".git", "restricted", null, null);
    }

    private static RegistryEntries entries(List<String> aliases, Map<String, List<Place>> placement) {
        return RegistryEntries.of(aliases.stream().map(RegistryEntriesTest::repository).toList(),
                new PlacementMap(placement, RepositoryRules.NONE));
    }

    private static List<String> names(RegistryEntries entries, String repository) {
        return entries.byRepository().get(repository).stream()
                .map(entry -> entry.alias() + ":" + entry.path() + (entry.from() == null ? "" : ":" + entry.from()))
                .toList();
    }

    @Test
    @DisplayName("each entry has its logical name and its path, and the library takes the whole list")
    void entries() {
        var later = LocalDate.of(2026, 1, 1);
        var entries = entries(List.of("directory", "one", "two"), Map.of(
                "catalogs", List.of(new Place("directory", "catalogs", null)),
                "persons", List.of(new Place("directory", "", null)),
                "isms", List.of(new Place("one", "isms", null)),
                "isms/risk", List.of(new Place("one", "risk", null)),
                "incident-reports", List.of(new Place("one", "incidents", null), new Place("two", "incidents", later))));

        assertEquals(List.of("catalogs--1:catalogs", "persons:persons"), names(entries, "directory"));
        assertEquals(List.of("incident-reports:incidents", "isms:isms", "isms--risk:risk"), names(entries, "one"));
        assertEquals(List.of("incident-reports:incidents:2026-01-01"), names(entries, "two"));
        var registry = RepositoryRegistry.of(entries.all(), RemotePolicy.localOnly());
        assertTrue(registry.isOk(), registry::detail);
    }

    @Test
    @DisplayName("an element whose id reads like the name of a document type's entry keeps its own")
    void clash() {
        var entries = entries(List.of("one"), Map.of("isms--risk", List.of(new Place("one", "a", null)),
                "isms/risk", List.of(new Place("one", "b", null))));

        assertEquals(List.of("isms--risk:a", "isms--risk--1:b"), names(entries, "one"));
    }

    @Test
    @DisplayName("a repository the map does not name has one entry at its root")
    void unplaced() {
        var entries = entries(List.of("one"), Map.of());

        assertEquals(List.of("repository--one:"), names(entries, "one"));
        assertEquals("restricted", entries.all().stream().map(StoreRepository::confidentiality).findFirst().orElseThrow());
    }
}
