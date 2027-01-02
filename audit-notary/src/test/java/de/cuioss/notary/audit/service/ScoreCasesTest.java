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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.config.SammModel;
import de.cuioss.notary.audit.config.SammModels;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Named;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.StreamSupport;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The scores against the one table of cases both sides share, {@code web-app/src/test/score-cases.json}:
 * {@link ToolboxScores} and {@code scores.ts} of the web app answer the same figures, to the last digit
 * ({@code doc/specification/category-samm.adoc}, AUN-SAMM-5). The cases with a tailoring are read here only.
 */
@DisplayName("ScoreCalculator against the shared table of cases")
class ScoreCasesTest {

    private static final JsonNode TABLE = readTable();
    private static final SammModel MODEL = SammModels.find(TABLE.path("modelVersion").asText(), "en").orElseThrow();

    private final ScoreCalculator calculator = new ToolboxScores();

    private static JsonNode readTable() {
        try {
            return new ObjectMapper().readTree(Path.of("../web-app/src/test/score-cases.json").toFile());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static List<Named<JsonNode>> cases() {
        return StreamSupport.stream(TABLE.path("cases").spliterator(), false)
                .map(entry -> Named.of(entry.path("name").asText(), entry)).toList();
    }

    private static Map<String, Map<String, Double>> answers(JsonNode entry) {
        var answers = new HashMap<String, Map<String, Double>>();
        for (var function : MODEL.functions()) {
            for (var practice : function.practices()) {
                var own = new HashMap<String, Double>();
                practice.streams().stream().flatMap(stream -> stream.questions().stream()).forEach(question -> {
                    var value = entry.path("answers").path(practice.id()).path(question.id());
                    if (value.isNumber()) {
                        own.put(question.id(), value.doubleValue());
                    } else if (entry.has("every")) {
                        own.put(question.id(), entry.path("every").doubleValue());
                    }
                });
                answers.put(practice.id(), own);
            }
        }
        return answers;
    }

    private static Map<String, Double> numbers(JsonNode node) {
        var numbers = new TreeMap<String, Double>();
        node.properties().forEach(entry -> numbers.put(entry.getKey(), entry.getValue().doubleValue()));
        return numbers;
    }

    private static Map<String, Map<String, Double>> figures(JsonNode node) {
        var figures = new TreeMap<String, Map<String, Double>>();
        node.properties().forEach(entry -> figures.put(entry.getKey(), numbers(entry.getValue())));
        return figures;
    }

    @Test
    @DisplayName("holds cases with a tailoring, without one and with targets")
    void holdsEveryKind() {
        var entries = cases().stream().map(Named::getPayload).toList();

        assertTrue(entries.stream().filter(entry -> entry.has("tailoring")).count() > 3, "with a tailoring");
        assertTrue(entries.stream().filter(entry -> !entry.has("tailoring")).count() > 3, "without one");
        assertTrue(entries.stream().anyMatch(entry -> entry.has("targets")), "with targets");
    }

    @ParameterizedTest
    @MethodSource("cases")
    @DisplayName("answers the figures of the table")
    void figuresOfTheTable(JsonNode entry) {
        var off = new HashSet<String>();
        entry.path("tailoring").forEach(id -> off.add(id.asText()));
        var expected = entry.path("expected");

        var score = calculator.score(MODEL, answers(entry), new Tailoring(off));
        var gaps = calculator.gaps(score, numbers(entry.path("targets")));

        var functions = new TreeMap<String, Map<String, Double>>();
        var practices = new TreeMap<String, Map<String, Double>>();
        score.functions().forEach(function -> {
            functions.put(function.id(), Map.of("score", function.score(), "maximum", function.maximum()));
            function.practices().forEach(practice -> {
                var figures = new HashMap<>(Map.of("score", practice.score()));
                practice.streams().forEach(stream -> figures.put(stream.letter(), stream.score()));
                practices.put(practice.id(), figures);
            });
        });
        var missing = new TreeMap<String, Double>();
        gaps.forEach(gap -> missing.put(gap.practice(), gap.missing()));
        assertAll(
                () -> assertEquals(MODEL.version(), score.modelVersion()),
                () -> assertEquals(expected.path("overall").doubleValue(), score.overall()),
                () -> assertEquals(expected.path("maximum").doubleValue(), score.maximum()),
                () -> assertEquals(figures(expected.path("functions")), functions),
                () -> assertEquals(figures(expected.path("practices")), practices),
                () -> assertEquals(numbers(expected.path("gaps")), missing));
    }
}
