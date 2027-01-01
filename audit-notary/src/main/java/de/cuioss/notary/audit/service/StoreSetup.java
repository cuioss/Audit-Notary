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
import de.cuioss.git.document.store.StoreConfiguration;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.notary.audit.config.KeySettings;
import de.cuioss.notary.audit.config.StoreSettings;
import org.jspecify.annotations.Nullable;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

/**
 * Hands the settings of the application to the {@code git-store} library under the library's own keys
 * (doc/specification/configuration.adoc, AUN-CONF-1). The library keeps its defaults for every key that is not set
 * here.
 */
final class StoreSetup {

    private static final String KEY = "key";
    private static final String ALLOWED_SIGNERS = "allowed-signers";

    private StoreSetup() {
        // utility
    }

    /**
     * @param store         the settings of the store
     * @param keys          the signing keys and their trust anchors
     * @param fetchInterval the interval of the periodic fetch
     * @param policy        the policy every remote satisfies
     * @return the configuration of the library, or its refusal, whose detail names a key and never a value
     */
    static StoreResult<StoreConfiguration> configuration(StoreSettings store, KeySettings keys, Duration fetchInterval,
            RemotePolicy policy) {
        Map<String, Object> tree = new HashMap<>();
        tree.put("save", Map.of("max-attempts", store.maxAttempts()));
        tree.put("drafts", Map.of("expiry", store.draftExpiry().toString()));
        tree.put("fetch", Map.of("interval", fetchInterval.toString()));
        tree.put("signing", section(keys.signingKeyRef(), keys.allowedSigners()));
        if (store.anchoring() == StoreSettings.Anchoring.SIGNED) {
            tree.put("anchor", Map.of("provider", "signed", "checkpoint-interval",
                    store.checkpointInterval().toString(), "signed",
                    section(keys.anchorKeyRef(), keys.anchorAllowedSigners())));
        }
        return StoreConfiguration.from(tree, policy);
    }

    private static Map<String, Object> section(@Nullable String keyRef,
            @Nullable String allowedSigners) {
        Map<String, Object> section = new HashMap<>();
        if (keyRef != null) {
            section.put(KEY, KeySettings.path(keyRef));
        }
        if (allowedSigners != null) {
            section.put(ALLOWED_SIGNERS, allowedSigners);
        }
        return section;
    }
}
