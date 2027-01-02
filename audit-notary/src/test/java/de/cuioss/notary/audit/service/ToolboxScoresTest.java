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

import de.cuioss.notary.audit.config.SammModel;
import de.cuioss.notary.audit.config.SammModels;
import de.cuioss.notary.audit.service.ScoreCalculator.Gap;
import de.cuioss.notary.audit.service.ScoreComparison.Compared;
import de.cuioss.notary.audit.service.ScoreComparison.Difference;
import de.cuioss.notary.audit.service.ScoreComparison.ModelVersionsDiffer;
import de.cuioss.notary.audit.service.ScoreComparison.PracticeDifference;
import de.cuioss.notary.audit.service.ScoreComparison.StreamDifference;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("ToolboxScores: what the shared table of cases does not hold (AUN-SAMM-5, AUN-SAMM-6, AUN-SAMM-8)")
class ToolboxScoresTest {

    private static final SammModel MODEL = SammModels.find("v2.2.0", "en").orElseThrow();
    private static final Tailoring WITHOUT_THREATS = new Tailoring(Set.of("ta"));
    private static final Map<String, Map<String, Double>> ANSWERS = Map.of(
            "sm", Map.of("sm-a-1", 1.0, "sm-b-1", 0.5),
            "ta", Map.of("ta-a-1", 1.0));

    private final ScoreCalculator calculator = new ToolboxScores();

    private Compared compare(AssessmentScore from, AssessmentScore to) {
        return assertInstanceOf(Compared.class, calculator.compare(from, to));
    }

    @Test
    @DisplayName("with Threat Assessment left out Design can reach 2.0 and the overall score 2.8")
    void maximum() {
        var score = calculator.score(MODEL, Map.of(), WITHOUT_THREATS);

        assertEquals(2.0, score.functions().get(1).maximum());
        assertEquals(2.8, score.maximum());
    }

    @Test
    @DisplayName("the answers of a practice left out count again once it is in use, also while its function was off")
    void switchedOnAgain() {
        var before = calculator.score(MODEL, ANSWERS, Tailoring.NONE);
        var off = calculator.score(MODEL, ANSWERS, new Tailoring(Set.of("design", "ta")));
        var function = calculator.score(MODEL, ANSWERS, WITHOUT_THREATS);

        assertTrue(off.functions().get(1).practices().stream().allMatch(AssessmentScore.PracticeScore::leftOut));
        assertEquals(List.of(true, false, false),
                function.functions().get(1).practices().stream().map(AssessmentScore.PracticeScore::leftOut).toList());
        assertEquals(before, calculator.score(MODEL, ANSWERS, Tailoring.NONE));
        assertEquals(0.5, before.functions().get(1).practices().getFirst().score());
    }

    @Test
    @DisplayName("stream A comes first whatever the order of the model")
    void streamOrder() {
        var practice = MODEL.functions().getFirst().practices().getFirst();
        var reversed = new SammModel.SecurityPractice(practice.id(), practice.shortName(), practice.name(),
                practice.description(), practice.streams().reversed());
        var model = new SammModel(MODEL.model(), MODEL.version(), MODEL.language(), MODEL.source(), MODEL.licence(),
                MODEL.attribution(), List.of(new SammModel.BusinessFunction("governance", "Governance", List.of(reversed))));

        var streams = calculator.score(model, ANSWERS, Tailoring.NONE).functions().getFirst().practices().getFirst().streams();

        assertEquals(List.of(new AssessmentScore.StreamScore("A", 1.0), new AssessmentScore.StreamScore("B", 0.5)), streams);
    }

    @ParameterizedTest
    @ValueSource(doubles = {0.3, -1, 2, Double.NaN})
    @DisplayName("a value that is no answer of the question is refused, and not read for a practice left out")
    void unknownAnswer(double value) {
        var answers = Map.of("ta", Map.of("ta-a-1", value));

        var failure = assertThrows(IllegalArgumentException.class, () -> calculator.score(MODEL, answers, Tailoring.NONE));

        assertTrue(failure.getMessage().contains("ta-a-1"), failure.getMessage());
        assertEquals(0.0, calculator.score(MODEL, answers, WITHOUT_THREATS).overall());
    }

    @Test
    @DisplayName("the gaps come in the order of the model, with score and target")
    void gaps() {
        var score = calculator.score(MODEL, ANSWERS, Tailoring.NONE);

        assertEquals(List.of(new Gap("sm", 0.75, 1.0, 0.25), new Gap("ta", 0.5, 3.0, 2.5)),
                calculator.gaps(score, Map.of("ta", 3.0, "sm", 1.0, "pc", 0.0)));
    }

    @Test
    @DisplayName("two assessments are compared per function, practice and stream")
    void comparison() {
        var compared = compare(calculator.score(MODEL, ANSWERS, Tailoring.NONE),
                calculator.score(MODEL, Map.of("sm", Map.of("sm-a-1", 0.25, "sm-b-1", 1.0)), Tailoring.NONE));

        assertEquals("v2.2.0", compared.modelVersion());
        assertEquals(List.of(), compared.tailoringDiffers());
        assertEquals(MODEL.functions().stream().map(SammModel.BusinessFunction::id).toList(),
                compared.functions().stream().map(ScoreComparison.FunctionDifference::id).toList());
        var governance = compared.functions().getFirst();
        assertEquals(new Difference(0.25, 0.625 / 3, 0.625 / 3 - 0.25), governance.score());
        assertEquals(new PracticeDifference("sm", new Difference(0.75, 0.625, -0.125),
                List.of(new StreamDifference("A", new Difference(1.0, 0.25, -0.75)),
                        new StreamDifference("B", new Difference(0.5, 1.0, 0.5)))), governance.practices().getFirst());
        assertEquals(3, governance.practices().size());
    }

    @Test
    @DisplayName("a practice one tailoring leaves out is named and has no score on that side, whichever side it is")
    void differentTailorings() {
        var with = calculator.score(MODEL, ANSWERS, Tailoring.NONE);
        var without = calculator.score(MODEL, ANSWERS, WITHOUT_THREATS);

        var leftOutLater = compare(with, without);
        var usedLater = compare(without, with);

        assertEquals(List.of("ta"), leftOutLater.tailoringDiffers());
        assertEquals(List.of("ta"), usedLater.tailoringDiffers());
        assertEquals(new PracticeDifference("ta", new Difference(0.5, null, null),
                        List.of(new StreamDifference("A", new Difference(1.0, null, null)),
                                new StreamDifference("B", new Difference(0.0, null, null)))),
                leftOutLater.functions().get(1).practices().getFirst());
        assertEquals(new Difference(null, 0.5, null), usedLater.functions().get(1).practices().getFirst().score());
        assertEquals(Difference.of(with.overall(), without.overall()), leftOutLater.overall());
    }

    @Test
    @DisplayName("a practice both leave out is not listed, and a function left out equals its practices left out")
    void sameTailoringInEffect() {
        var compared = compare(calculator.score(MODEL, ANSWERS, new Tailoring(Set.of("design"))),
                calculator.score(MODEL, ANSWERS, new Tailoring(Set.of("ta", "sr", "sa"))));

        assertEquals(List.of(), compared.tailoringDiffers());
        assertEquals(new ScoreComparison.FunctionDifference("design", new Difference(0.0, 0.0, 0.0), List.of()),
                compared.functions().get(1));
    }

    @Test
    @DisplayName("two model versions are refused as MODEL_VERSIONS_DIFFER, naming both")
    void modelVersions() {
        var score = calculator.score(MODEL, ANSWERS, Tailoring.NONE);
        var earlier = new AssessmentScore("v2.1.0", score.overall(), score.maximum(), score.functions());

        assertEquals(new ModelVersionsDiffer("v2.1.0", "v2.2.0"), calculator.compare(earlier, score));
        assertEquals("MODEL_VERSIONS_DIFFER", ModelVersionsDiffer.OUTCOME);
        assertFalse(calculator.compare(score, score) instanceof ModelVersionsDiffer);
    }
}
