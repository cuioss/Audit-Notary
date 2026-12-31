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
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.StreamSupport;

/**
 * What the validation shares with the web app, read from the resources of the {@code web-app} JAR, so that neither side
 * holds a copy.
 *
 * @param segment the pattern of one segment of an address ({@code canonical-addresses.json})
 * @param type    the pattern of a type in an address ({@code rule.type} of {@code canonical-addresses.json})
 * @param outsideShell the first segments of the addresses outside the shell ({@code canonical-addresses.json})
 * @param icons   the names of the closed icon set as a descriptor writes them, with {@code -} for {@code .}
 *                ({@code icon-names.json})
 */
record SharedNames(Pattern segment, Pattern type, Set<String> outsideShell, Set<String> icons) {

    private static final String DIRECTORY = "META-INF/audit-notary/";

    static SharedNames fromClassPath() {
        var icons = StreamSupport.stream(resource("icon-names.json").path("icons").spliterator(), false)
                .map(name -> name.asText().replace('.', '-')).collect(Collectors.toUnmodifiableSet());
        var addresses = resource("canonical-addresses.json");
        var outsideShell = StreamSupport.stream(addresses.path("outsideShell").spliterator(), false)
                .map(address -> address.path("pattern").asText().split("/")[1]).collect(Collectors.toUnmodifiableSet());
        return new SharedNames(Pattern.compile(addresses.path("segment").asText()),
                Pattern.compile(addresses.path("rule").path("type").asText()), outsideShell, icons);
    }

    private static JsonNode resource(String name) {
        try (var in = SharedNames.class.getClassLoader().getResourceAsStream(DIRECTORY + name)) {
            if (in == null) {
                throw new IllegalStateException(DIRECTORY + name + " is missing from the class path");
            }
            return new ObjectMapper().readTree(in);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
