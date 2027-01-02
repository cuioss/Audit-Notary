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
import java.time.Duration;
import java.time.Period;
import java.util.List;
import java.util.Map;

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
}
