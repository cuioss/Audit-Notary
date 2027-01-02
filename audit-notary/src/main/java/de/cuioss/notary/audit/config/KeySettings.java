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

/**
 * The service-level settings that name the signing keys, their trust anchors and the Git credential (AUN-CONF-3). A
 * secret is held as the reference to it, never as its content.
 *
 * @param signingKeyRef        the commit-signing key, {@value #SIGNING_KEY_REF}
 * @param allowedSigners       the file of the public commit-signing keys, {@value #ALLOWED_SIGNERS}
 * @param anchorKeyRef         the anchor key, {@value #ANCHOR_KEY_REF}; {@code null} when nothing is anchored
 * @param anchorAllowedSigners the file of the public anchor keys, {@value #ANCHOR_ALLOWED_SIGNERS}; {@code null} when
 *                             nothing is anchored
 * @param gitCredentialRef     the credential of the technical user for every repository,
 *                             {@value #GIT_CREDENTIAL_REF}; {@code null} when no remote is an {@code https} URL
 */
public record KeySettings(@Nullable String signingKeyRef, @Nullable String allowedSigners,
@Nullable String anchorKeyRef, @Nullable String anchorAllowedSigners,
@Nullable String gitCredentialRef) {

    /** The setting of the commit-signing key. */
    public static final String SIGNING_KEY_REF = "audit-notary.signing.key-ref";
    /** The setting of the file with the public commit-signing keys. */
    public static final String ALLOWED_SIGNERS = "audit-notary.signing.allowed-signers";
    /** The setting of the anchor key. */
    public static final String ANCHOR_KEY_REF = "audit-notary.anchor.signed-key-ref";
    /** The setting of the file with the public anchor keys. */
    public static final String ANCHOR_ALLOWED_SIGNERS = "audit-notary.anchor.signed-allowed-signers";
    /** The setting of the Git credential. */
    public static final String GIT_CREDENTIAL_REF = "audit-notary.git.credential-ref";

    /** No setting: a reader that does not ask for the service level. No repository opens with it. */
    public static final KeySettings NONE = new KeySettings(null, null, null, null, null);

    private static final String FILE = "file:";

    /**
     * @param reference a validated reference of the form {@code file:<path>}
     * @return the path of the file
     */
    public static String path(String reference) {
        return reference.startsWith(FILE) ? reference.substring(FILE.length()) : reference;
    }
}
