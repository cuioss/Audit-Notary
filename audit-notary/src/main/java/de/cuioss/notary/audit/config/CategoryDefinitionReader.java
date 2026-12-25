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
    private static final Set<String> KEYS = Set.of(DescriptorReader.ID, DescriptorReader.DISPLAY, "requires",
            DescriptorReader.OWNER);

    /**
     * @param id the id of the document category, the name of its directory
     * @return the ids of its document types
     */
    Set<String> read(String id) {
        var descriptors = new DescriptorReader(shared.icons());
        var directory = ConfigurationFiles.CATEGORIES + "/" + id;
        if (ModuleRegistry.RESERVED_IDS.contains(id)) {
            files.report(directory, ViolationCode.RESERVED_ID, "the id is reserved, choose another one");
        } else if (!shared.segment().matcher(id).matches()) {
            files.report(directory, ViolationCode.ID_PATTERN, "the id must match " + shared.segment());
        }
        files.read(directory + "/category.yaml").ifPresent(category -> {
            category.allowKeys(KEYS);
            category.child(DescriptorReader.ID).text().filter(own -> !own.equals(id))
                    .ifPresent(_ -> category.child(DescriptorReader.ID).report(ViolationCode.ID_MISMATCH,
                            "must equal the name of the directory"));
            descriptors.display(category.child(DescriptorReader.DISPLAY));
            DescriptorReader.owner(category.child(DescriptorReader.OWNER));
        });
        var kinds = new LinkedHashSet<String>();
        files.read(directory + "/kinds.yaml").ifPresent(definition -> {
            for (YamlNode kind : definition.child(KINDS).entries()) {
                if (kind.isMapping()) {
                    kind.child(DescriptorReader.ID).text().ifPresent(kinds::add);
                    descriptors.display(kind.child(DescriptorReader.DISPLAY));
                } else {
                    kind.report(ViolationCode.TYPE, "must be a mapping");
                }
            }
        });
        return kinds;
    }
}
