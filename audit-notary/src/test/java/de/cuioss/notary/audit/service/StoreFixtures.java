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

import de.cuioss.git.document.core.GitTreeEdit;
import de.cuioss.git.document.store.Attestation;
import de.cuioss.git.document.store.Caller;
import de.cuioss.git.document.store.DocumentCollection;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.SaveResult;
import de.cuioss.git.document.store.StoreReferences;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.git.document.store.Ulid;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.config.ContentSettings;
import de.cuioss.notary.audit.config.KeySettings;
import de.cuioss.notary.audit.config.OidcSettings;
import de.cuioss.notary.audit.config.PlacementMap;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.StoreSettings;
import de.cuioss.notary.audit.config.WebSettings;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Period;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Configurations for the tests of the repositories. */
final class StoreFixtures {

    private StoreFixtures() {
        // utility
    }

    /** A configuration that needs no key to be built; no repository opens with it. */
    static AuditNotaryConfiguration withoutKeys(List<RepositorySettings> repositories) {
        var store = new StoreSettings(3, Period.ofDays(30), StoreSettings.Anchoring.NONE, Duration.ofDays(1),
                Period.ofMonths(12));
        return configuration(repositories, Map.of(), store, KeySettings.NONE);
    }

    static AuditNotaryConfiguration configuration(List<RepositorySettings> repositories,
            Map<String, List<PlacementMap.Place>> placement, StoreSettings store, KeySettings keys) {
        return new AuditNotaryConfiguration(repositories, Map.of(),
                new OidcSettings("https://idp.example.org", "audit-notary-web", "file:/x", "groups"),
                new WebSettings(URI.create("https://audit-notary.example.org"), Duration.ofMinutes(30),
                        Duration.ofHours(8)),
                Duration.ofMinutes(5), new ContentSettings("en", List.of(), List.of(), Map.of(), Map.of()),
                new PlacementMap(placement, RepositoryRules.NONE), store, keys);
    }

    /**
     * Saves a document through a writer, which pushes it.
     *
     * @return the reference of the saved document
     */
    static String save(StoreWriter writer, String element) {
        var caller = Caller.of("idp", "alex");
        var key = new DocumentKey(new DocumentCollection("notes", DocumentCollection.Kind.PER_DOCUMENT, element),
                Ulid.next());
        var draft = writer.draft(caller, key, List.<GitTreeEdit>of(new GitTreeEdit.Put(
                        key.collection().directory() + "/" + key.id() + ".txt", element.getBytes(StandardCharsets.UTF_8))),
                "Draft");
        assertTrue(draft.isOk(), draft::detail);
        assertInstanceOf(SaveResult.Saved.class, writer.save(caller, Attestation.empty(), key, Map.of(), "Save"));
        return StoreReferences.target(key);
    }
}
