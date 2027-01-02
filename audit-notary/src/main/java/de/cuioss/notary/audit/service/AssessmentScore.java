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

import java.util.List;

/**
 * The scores of one assessment under its tailoring (AUN-SAMM-5), unrounded and in the order of the model.
 *
 * @param modelVersion the SAMM model version the assessment was taken with
 * @param overall      the overall score, 0 to 3
 * @param maximum      the overall score the tailoring lets the assessment reach
 * @param functions    the business functions, those left out included
 */
public record AssessmentScore(String modelVersion, double overall, double maximum, List<FunctionScore> functions) {

    /**
     * Copies the list.
     *
     * @param modelVersion the model version
     * @param overall      the overall score
     * @param maximum      the overall maximum
     * @param functions    the business functions
     */
    public AssessmentScore {
        functions = List.copyOf(functions);
    }

    /**
     * The scores of a business function.
     *
     * @param id        the id of the business function
     * @param score     its score, 0 to 3
     * @param maximum   the score the tailoring lets it reach
     * @param practices its security practices, those left out included
     */
    public record FunctionScore(String id, double score, double maximum, List<PracticeScore> practices) {

        /**
         * Copies the list.
         *
         * @param id        the id
         * @param score     the score
         * @param maximum   the maximum
         * @param practices the security practices
         */
        public FunctionScore {
            practices = List.copyOf(practices);
        }
    }

    /**
     * The scores of a security practice.
     *
     * @param id      the id of the security practice
     * @param leftOut whether the tailoring leaves it out, alone or with its business function; every score is 0 then
     * @param score   its score, 0 to 3
     * @param streams its streams, stream A first
     */
    public record PracticeScore(String id, boolean leftOut, double score, List<StreamScore> streams) {

        /**
         * Copies the list.
         *
         * @param id      the id
         * @param leftOut whether it is left out
         * @param score   the score
         * @param streams the streams
         */
        public PracticeScore {
            streams = List.copyOf(streams);
        }
    }

    /**
     * The score of a stream.
     *
     * @param letter {@code A} or {@code B}
     * @param score  the sum of its answers, 0 to 3
     */
    public record StreamScore(String letter, double score) {
    }
}
