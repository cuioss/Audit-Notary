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
import de.cuioss.git.document.store.AllowedSigners;
import de.cuioss.git.document.store.FileSigningKeySource;
import de.cuioss.git.document.store.StoreOutcome;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.config.KeyRules;
import de.cuioss.notary.audit.config.KeySettings;
import de.cuioss.notary.audit.config.ServiceLevel;
import de.cuioss.notary.audit.config.StoreSettings;
import de.cuioss.notary.audit.config.Violation;
import de.cuioss.notary.audit.config.ViolationCode;
import jakarta.enterprise.context.ApplicationScoped;
import org.jspecify.annotations.Nullable;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Asks the {@code git-document-repository} library whether it can use the signing keys and the files of the allowed
 * signers, and reads the file of the Git credential, so that the start refuses what the first fetch or save would fail
 * on (AUN-CONF-3). The library names in its answer
 * the kind of a problem and at most a line number, never the content of a file, its path or a key.
 */
@ApplicationScoped
public class LibraryKeyRules implements KeyRules {

    private static final String UNREADABLE = "names a file that cannot be read";

    @Override
    public List<Violation> unusable(KeySettings keys, StoreSettings store) {
        var found = new ArrayList<Violation>();
        var credential = GitCredential.read(keys.gitCredentialRef()).violation();
        if (credential != null) {
            found.add(credential);
        }
        var configured = StoreSetup.configuration(store, keys, AuditNotaryConfiguration.DEFAULT_FETCH_INTERVAL,
                RemotePolicy.localOnly());
        var configuration = configured.value();
        if (configuration == null) {
            found.add(ServiceLevel.violation(KeySettings.SIGNING_KEY_REF, ViolationCode.PATTERN,
                    "is refused by the Git library: " + configured.detail()));
            return found;
        }
        var signingKey = publicKey(KeySettings.SIGNING_KEY_REF, keys.signingKeyRef(), found);
        check(KeySettings.ALLOWED_SIGNERS, AllowedSigners.from(configuration), found);
        if (store.anchoring() == StoreSettings.Anchoring.SIGNED) {
            var anchorKey = publicKey(KeySettings.ANCHOR_KEY_REF, keys.anchorKeyRef(), found);
            if (anchorKey.isPresent() && anchorKey.equals(signingKey)) {
                // Two files can hold one key, which their paths do not show.
                found.add(ServiceLevel.sameKey());
            }
            check(KeySettings.ANCHOR_ALLOWED_SIGNERS, AllowedSigners.fromAnchor(configuration), found);
        }
        return found;
    }

    private static Optional<String> publicKey(String setting, @Nullable String reference, List<Violation> found) {
        if (reference == null) {
            return Optional.empty();
        }
        return check(setting, new FileSigningKeySource().publicKey(KeySettings.path(reference)), found);
    }

    private static <V> Optional<V> check(String setting, StoreResult<V> read, List<Violation> found) {
        if (!read.isOk()) {
            found.add(read.outcome() == StoreOutcome.UNAVAILABLE
                    ? ServiceLevel.violation(setting, ViolationCode.FILE_NOT_FOUND, UNREADABLE)
                    : ServiceLevel.violation(setting, ViolationCode.PATTERN,
                    "names a file the Git library cannot use: " + read.detail()));
        }
        return Optional.ofNullable(read.value());
    }
}
