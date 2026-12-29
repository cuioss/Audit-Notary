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

import de.cuioss.notary.audit.config.Action;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.config.ConfigurationLoader;
import de.cuioss.notary.audit.config.ExampleConfiguration;
import de.cuioss.notary.audit.config.PlacementMap;
import de.cuioss.notary.audit.config.RightSettings;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("ContentAccess: who may read an element is said by the element, never by its repository (AUN-AUTH-2)")
class ContentAccessTest {

    private static final Instant NOW = Instant.parse("2026-12-28T10:00:00Z");

    @TempDir
    private Path directory;

    private AuditNotaryConfiguration configuration;
    private ContentAccess access;

    @BeforeEach
    void load() throws IOException {
        ExampleConfiguration.copyTo(directory);
        Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), ExampleConfiguration.VALID);
        var result = new ConfigurationLoader(Map.of("CLIENT_ID", "audit-notary-web")::get, new LibraryRepositoryRules())
                .read(directory);
        configuration = result.configuration();
        assertNotNull(configuration, result.violations().toString());
        access = new ContentAccess(configuration);
    }

    private String repositoryOf(String element) {
        return configuration.placement().place(element, NOW).orElseThrow().repository();
    }

    @Test
    @DisplayName("a user with the right on one element of a shared repository is refused the other element of it")
    void sharedRepository() {
        assertEquals(repositoryOf("samm"), repositoryOf("isms"), "the two elements share one repository");

        assertTrue(access.mayRead(List.of("assessors"), "samm"));
        assertFalse(access.mayRead(List.of("assessors"), "isms"));
        assertFalse(access.mayRead(List.of("assessors"), "threat-models"));
    }

    @Test
    @DisplayName("the alias of a repository grants nothing, whatever it holds")
    void aliasGrantsNothing() {
        assertFalse(access.mayRead(List.of("assessors"), repositoryOf("samm")));
    }

    @Test
    @DisplayName("the configuration area and the catalogs are read with a right of their own")
    void configurationAndCatalogs() {
        assertEquals(repositoryOf("samm"), repositoryOf(PlacementMap.CONFIGURATION));

        assertFalse(access.mayRead(List.of("assessors"), PlacementMap.CONFIGURATION));
        assertFalse(access.mayRead(List.of("assessors"), PlacementMap.CATALOGS));
        var readers = new ContentAccess(Map.of("catalog-readers",
                List.of(new RightSettings(PlacementMap.CATALOGS, Set.of(Action.READ)))));
        assertTrue(readers.mayRead(List.of("catalog-readers"), PlacementMap.CATALOGS));
        assertFalse(readers.mayRead(List.of("catalog-readers"), PlacementMap.CONFIGURATION));
    }

    @Test
    @DisplayName("an action that is not read lets nobody read, and a group without an entry grants nothing")
    void denyByDefault() {
        assertFalse(access.mayRead(List.of("catalog-admins"), PlacementMap.CATALOGS), "administer-catalogs is no read");
        assertFalse(access.mayRead(List.of("visitors"), "samm"));
        assertFalse(access.mayRead(List.of(), "samm"));
    }

    @Test
    @DisplayName("the groups of a user are united, each element by itself")
    void unitesGroups() {
        var rights = Map.of("readers", List.of(new RightSettings("isms", Set.of(Action.READ))),
                "editors", List.of(new RightSettings("samm", Set.of(Action.EDIT)), new RightSettings("isms", Set.of())));
        var united = new ContentAccess(rights);

        assertTrue(united.mayRead(List.of("editors", "readers"), "isms"));
        assertFalse(united.mayRead(List.of("editors", "readers"), "samm"), "edit on an element is no read of it");
        assertEquals(Map.of("isms", Set.of(Action.READ), "samm", Set.of(Action.EDIT)),
                RightSettings.granted(rights, List.of("editors", "readers")));
        assertEquals(Map.of(), RightSettings.granted(rights, List.of("visitors")));
    }
}
