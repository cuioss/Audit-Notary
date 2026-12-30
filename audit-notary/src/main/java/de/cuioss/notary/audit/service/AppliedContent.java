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

import de.cuioss.notary.audit.config.ContentSettings;

/**
 * The content elements of the configuration as it was applied last: the switches, the rail and the display
 * descriptors. A read that must follow a change of the configuration without a restart (AUN-CONF-4) asks here on every
 * request and keeps no copy.
 */
public interface AppliedContent {

    /**
     * @return the content elements of the configuration applied last
     */
    ContentSettings content();
}
