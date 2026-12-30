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
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * The content elements of the configuration the application read at its start. Until a change of the configuration is
 * applied without a restart (AUN-CONF-4), that one is the configuration applied last.
 */
@ApplicationScoped
public class ConfiguredContent implements AppliedContent {

    private final ContentSettings content;

    /**
     * @param configuration the configuration
     */
    @Inject
    public ConfiguredContent(AuditNotaryConfiguration configuration) {
        this.content = configuration.content();
    }

    @Override
    public ContentSettings content() {
        return content;
    }
}
