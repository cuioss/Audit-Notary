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

import java.util.Map;

/**
 * The display descriptor of a content element, as its module file or its category definition states it
 * ({@code doc/concepts/choices-and-catalogs.adoc}, The Display Descriptor).
 *
 * @param name        the name per language
 * @param description the description per language
 * @param icon        the name of the icon; one outside the icon set is kept, and no icon is drawn for it
 * @param color       the colour
 */
public record DisplayDescriptor(Map<String, String> name, Map<String, String> description, String icon, String color) {

    /**
     * Copies the texts.
     *
     * @param name        the name per language
     * @param description the description per language
     * @param icon        the name of the icon
     * @param color       the colour
     */
    public DisplayDescriptor {
        name = Map.copyOf(name);
        description = Map.copyOf(description);
    }
}
