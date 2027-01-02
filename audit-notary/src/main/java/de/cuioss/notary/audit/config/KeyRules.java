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

import java.util.List;

/**
 * The rules on the files the signing keys, the allowed signers and the Git credential lie in. The {@code service}
 * package implements them
 * with the Git library, because it is the only one that uses it (AUN-GEN-4).
 */
@FunctionalInterface
public interface KeyRules {

    /** Reads no file: the offline validation runs where the secrets of the deployment are not mounted. */
    KeyRules UNREAD = (_, _) -> List.of();

    /**
     * Reads the files the settings name.
     *
     * @param keys  the settings, each with the form its rule asks for
     * @param store the settings of the store, which say whether the anchor key is used
     * @return what cannot be used, with the setting as its place; no text holds the content of a file or its path
     */
    List<Violation> unusable(KeySettings keys, StoreSettings store);
}
