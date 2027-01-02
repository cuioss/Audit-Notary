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
import lombok.experimental.UtilityClass;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.StreamSupport;

/**
 * The versions of the OWASP SAMM model this release ships, each with its official original and the translations
 * ({@code doc/specification/category-samm.adoc}, Language of the Model). The files and their notices (CC BY-SA 4.0) are
 * resources of this module, and no other source is asked. The members are read one by one, without reflection, so the
 * native image needs the files only.
 */
@UtilityClass
public class SammModels {

    private static final String DIRECTORY = "META-INF/audit-notary/samm/models/";

    /** The languages of each shipped version; the first is the language of the official original. */
    static final Map<String, List<String>> SHIPPED = Map.of("v2.2.0", List.of("en", "de"));

    private static final String NAME = "name";
    private static final String TEXT = "text";

    /**
     * @param version a model version
     * @return the language of its official original, or empty when this release does not ship the version
     */
    public static Optional<String> originalLanguage(String version) {
        return Optional.ofNullable(SHIPPED.get(version)).map(List::getFirst);
    }

    /**
     * @param version  a model version
     * @param language the language of a variant
     * @return the variant as this release ships it, or empty when it ships none
     */
    public static Optional<SammModel> find(String version, String language) {
        return tree(version, language).map(SammModels::model);
    }

    /**
     * @param version  a model version
     * @param language the language of a variant
     * @return the file of the variant as this release ships it, or empty when it ships none
     */
    static Optional<JsonNode> tree(String version, String language) {
        if (!SHIPPED.getOrDefault(version, List.of()).contains(language)) {
            return Optional.empty();
        }
        var name = DIRECTORY + version + "/" + language + ".json";
        try (var in = SammModels.class.getClassLoader().getResourceAsStream(name)) {
            if (in == null) {
                throw new IllegalStateException(name + " is missing from the class path");
            }
            return Optional.of(new ObjectMapper().readTree(in));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static SammModel model(JsonNode node) {
        return new SammModel(textOf(node, "model"), textOf(node, "version"), textOf(node, "language"), textOf(node, "source"),
                textOf(node, "licence"), textOf(node, "attribution"), list(node, "functions", SammModels::function));
    }

    private static SammModel.BusinessFunction function(JsonNode node) {
        return new SammModel.BusinessFunction(textOf(node, "id"), textOf(node, NAME),
                list(node, "practices", SammModels::practice));
    }

    private static SammModel.SecurityPractice practice(JsonNode node) {
        return new SammModel.SecurityPractice(textOf(node, "id"), textOf(node, "shortName"), textOf(node, NAME),
                textOf(node, "description"), list(node, "streams", SammModels::stream));
    }

    private static SammModel.PracticeStream stream(JsonNode node) {
        return new SammModel.PracticeStream(textOf(node, "letter"), textOf(node, NAME),
                list(node, "questions", SammModels::question));
    }

    private static SammModel.Question question(JsonNode node) {
        return new SammModel.Question(textOf(node, "id"), node.required("level").intValue(), textOf(node, "activity"),
                textOf(node, TEXT), list(node, "quality", JsonNode::textValue), list(node, "answers", SammModels::answer));
    }

    private static SammModel.AnswerOption answer(JsonNode node) {
        return new SammModel.AnswerOption(node.required("value").doubleValue(), textOf(node, TEXT));
    }

    private static String textOf(JsonNode node, String member) {
        return node.required(member).textValue();
    }

    private static <T> List<T> list(JsonNode node, String member, Function<JsonNode, T> entry) {
        return StreamSupport.stream(node.required(member).spliterator(), false).map(entry).toList();
    }
}
