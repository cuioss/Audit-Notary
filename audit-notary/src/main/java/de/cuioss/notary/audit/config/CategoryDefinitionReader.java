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

import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Checks what the configuration needs of a document category's definition in {@code categories/<id>/}: its id, its
 * display descriptors and the ids of its document types ({@code doc/use-cases/09-categories.adoc}, Layout of a
 * Category).
 *
 * @param files  the files of the configuration directory
 * @param shared the segment rule and the icon set
 */
record CategoryDefinitionReader(ConfigurationFiles files, SharedNames shared) {

    private static final String KINDS = "kinds";
    private static final Set<String> KEYS = Set.of(DescriptorReader.ID, DescriptorReader.DISPLAY_KEY, "requires",
            DescriptorReader.OWNER_KEY);

    /**
     * @param id       the id of the document category, the name of its directory
     * @param displays receives the display descriptor of the document category, by its id
     * @return the ids of its document types; empty when they cannot be read, with the violation reported
     */
    Optional<Set<String>> read(String id, Map<String, DisplayDescriptor> displays) {
        var descriptors = new DescriptorReader(shared.icons());
        var directory = ConfigurationFiles.CATEGORIES + "/" + id;
        if (ModuleRegistry.RESERVED_IDS.contains(id) || shared.outsideShell().contains(id)) {
            files.report(directory, ViolationCode.RESERVED_ID, "the id is reserved, choose another one");
        } else if (!shared.segment().matcher(id).matches()) {
            files.report(directory, ViolationCode.ID_PATTERN, "the id must match " + shared.segment());
        }
        files.read(directory + "/category.yaml").ifPresent(category -> {
            category.allowKeys(KEYS);
            category.child(DescriptorReader.ID).text().filter(own -> !own.equals(id))
                    .ifPresent(_ -> category.child(DescriptorReader.ID).report(ViolationCode.ID_MISMATCH,
                            "must equal the name of the directory"));
            descriptors.display(category.child(DescriptorReader.DISPLAY_KEY))
                    .ifPresent(display -> displays.put(id, display));
            DescriptorReader.owner(category.child(DescriptorReader.OWNER_KEY));
        });
        return files.read(directory + "/kinds.yaml").flatMap(definition -> documentTypes(definition, descriptors));
    }

    private static Optional<Set<String>> documentTypes(YamlNode definition, DescriptorReader descriptors) {
        definition.allowKeys(Set.of(KINDS));
        var ids = new LinkedHashSet<String>();
        var kinds = definition.child(KINDS);
        for (YamlNode kind : kinds.entries()) {
            if (kind.isMapping()) {
                var id = kind.child(DescriptorReader.ID);
                id.text().filter(name -> !ids.add(name))
                        .ifPresent(_ -> id.report(ViolationCode.DUPLICATE_ENTRY, "is listed twice"));
                descriptors.display(kind.child(DescriptorReader.DISPLAY_KEY));
            } else {
                kind.report(ViolationCode.TYPE, "must be a mapping");
            }
        }
        return kinds.isList() ? Optional.of(ids) : Optional.empty();
    }
}
