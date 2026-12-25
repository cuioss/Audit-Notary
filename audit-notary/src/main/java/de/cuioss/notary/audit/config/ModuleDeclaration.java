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

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * What a module of the release declares: the closed set an installation can set in {@code modules/<id>.yaml}.
 *
 * @param id       the id of the module
 * @param parts    the module parts in the module's order
 * @param settings the ids of the module settings
 * @param catalogs the module catalogs offered for tailoring, each with the ids of the entries the release offers
 * @param labels   the fields whose values the module's logic turns on ({@code <document type>.<path of the field>}),
 *                 each with its values in the declared order
 */
public record ModuleDeclaration(String id, List<ModulePart> parts, Set<String> settings,
Map<String, List<String>> catalogs, Map<String, List<String>> labels) {

    /**
     * Copies the collections.
     *
     * @param id       the id
     * @param parts    the parts
     * @param settings the settings
     * @param catalogs the catalogs
     * @param labels   the label fields
     */
    public ModuleDeclaration {
        parts = List.copyOf(parts);
        settings = Set.copyOf(settings);
        catalogs = Map.copyOf(catalogs);
        labels = Map.copyOf(labels);
    }

    /**
     * @return the parts by their id, in the module's order
     */
    Map<String, ModulePart> partsById() {
        return parts.stream().collect(Collectors.toMap(ModulePart::id, part -> part, (first, _) -> first,
                LinkedHashMap::new));
    }
}
