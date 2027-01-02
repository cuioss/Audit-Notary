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

import com.fasterxml.jackson.databind.JsonNode;

import java.util.regex.Pattern;

/**
 * Checks the SAMM model files of a configuration, {@code modules/samm/models/<version>/<language>.json}
 * ({@code doc/specification/category-samm.adoc}, Language of the Model): the official original is the one this release
 * ships, and a translation matches it by the structural rule. A file that is not there refuses nothing.
 *
 * @param files the files of the configuration directory
 */
record SammModelFiles(ConfigurationFiles files) {

    private static final Pattern FILE_NAME = Pattern.compile("[a-z]{2}\\.json");

    void check() {
        files.modelVersions().forEach(version -> SammModels.originalLanguage(version).ifPresentOrElse(
                language -> version(version, language),
                () -> files.report(ConfigurationFiles.modelDirectory(version), ViolationCode.MODEL_NOT_SHIPPED,
                        "this release ships no original of the model version, so the files of the directory are not checked")));
    }

    private void version(String version, String originalLanguage) {
        var original = SammModels.tree(version, originalLanguage).orElseThrow(
                () -> new IllegalStateException("The original of " + version + " is shipped"));
        files.modelFiles(version).forEach(name -> {
            var file = ConfigurationFiles.modelDirectory(version) + "/" + name;
            if (FILE_NAME.matcher(name).matches()) {
                file(file, name.substring(0, name.indexOf('.')), originalLanguage, original);
            } else {
                files.report(file, ViolationCode.PATTERN, "must be named <language>.json, as en.json");
            }
        });
    }

    private void file(String file, String language, String originalLanguage, JsonNode original) {
        var rule = language.equals(originalLanguage) ? SammModelRule.ORIGINAL : SammModelRule.TRANSLATION;
        files.read(file).ifPresent(root -> rule.check(root, language, original));
    }
}
