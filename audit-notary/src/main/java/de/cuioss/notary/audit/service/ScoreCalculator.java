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

import java.util.List;
import java.util.Map;

/**
 * Computes every figure of a SAMM assessment (AUN-SAMM-5, AUN-SAMM-6): the extension point of the SAMM module
 * ({@code doc/specification/architecture-and-modules.adoc}). No figure is rounded, and no argument is changed: the
 * answers and the target of a security practice left out stay with the caller and count again once it is in use.
 */
public interface ScoreCalculator {

    /**
     * Scores an assessment.
     *
     * @param model     the model version the assessment was taken with, in any language
     * @param answers   the value of the chosen answer per question id, per id of the security practice; a question
     *                  without an entry is unanswered, and an entry for an id the model does not have is not read,
     *                  as in the web app
     * @param tailoring the tailoring in force: for a released assessment the one its release recorded
     * @return the scores and the maximum achievable
     * @throws IllegalArgumentException if a value is none of the answer set of its question; the answers of a security
     *                                  practice left out are not read
     */
    AssessmentScore score(SammModel model, Map<String, Map<String, Double>> answers, Tailoring tailoring);

    /**
     * Lists the security practices whose score is below their target.
     *
     * @param score   the scores of an assessment
     * @param targets the target per id of a security practice; a practice without an entry has none, and an entry for
     *                an id the scores do not have is not read
     * @return the gaps in the order of the model; a security practice left out has none, whatever its target
     */
    List<Gap> gaps(AssessmentScore score, Map<String, Double> targets);

    /**
     * Compares two assessments of one scope.
     *
     * @param from the scores of the first assessment, as {@link #score} answers them
     * @param to   the scores of the second assessment, as {@link #score} answers them
     * @return the differences, {@code to} minus {@code from}, or the refusal of two model versions
     */
    ScoreComparison compare(AssessmentScore from, AssessmentScore to);

    /**
     * A security practice whose score is below its target.
     *
     * @param practice the id of the security practice
     * @param score    its score
     * @param target   its target
     * @param missing  how far the score is below the target
     */
    record Gap(String practice, double score, double target, double missing) {
    }
}
