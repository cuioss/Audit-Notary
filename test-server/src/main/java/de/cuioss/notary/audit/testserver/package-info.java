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
/**
 * The test server: the application of {@code audit-notary} with a test login, a clock that stands still and the
 * scripted answers of {@code web-mock} for every request the application does not answer yet (doc/specification/testing.adoc,
 * AUN-TEST-1). Development and tests only.
 */
@NullMarked
package de.cuioss.notary.audit.testserver;

import org.jspecify.annotations.NullMarked;
