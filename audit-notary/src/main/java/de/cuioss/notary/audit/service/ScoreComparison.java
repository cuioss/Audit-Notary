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

import org.jspecify.annotations.Nullable;

import java.util.List;

/**
 * The answer to the comparison of two assessments (AUN-SAMM-5).
 */
public sealed interface ScoreComparison {

    /**
     * The two assessments on one scale, each scored with its own tailoring. The maximum achievable of each is in its
     * {@link AssessmentScore}.
     *
     * @param modelVersion     the model version of both
     * @param overall          the overall scores
     * @param functions        the business functions in the order of the model
     * @param tailoringDiffers the ids of the security practices one tailoring leaves out and the other does not, in the
     *                         order of the model
     */
    record Compared(String modelVersion, Difference overall, List<FunctionDifference> functions,
    List<String> tailoringDiffers) implements ScoreComparison {

        /**
         * Copies the lists.
         *
         * @param modelVersion     the model version
         * @param overall          the overall scores
         * @param functions        the business functions
         * @param tailoringDiffers the security practices whose tailoring differs
         */
        public Compared {
            functions = List.copyOf(functions);
            tailoringDiffers = List.copyOf(tailoringDiffers);
        }
    }

    /**
     * The refusal of two assessments that were taken with different versions of the model.
     *
     * @param from the model version of the first assessment
     * @param to   the model version of the second one
     */
    record ModelVersionsDiffer(String from, String to) implements ScoreComparison {

        /** The outcome the refusal has on the wire ({@code doc/specification/rest-api.adoc}). */
        public static final String OUTCOME = "MODEL_VERSIONS_DIFFER";
    }

    /**
     * Two scores and their difference.
     *
     * @param from  the score of the first assessment; {@code null} when its tailoring leaves the part out
     * @param to    the score of the second assessment; {@code null} when its tailoring leaves the part out
     * @param delta {@code to} minus {@code from}; {@code null} when one of them is
     */
    record Difference(@Nullable Double from, @Nullable Double to, @Nullable Double delta) {

        static Difference of(double from, double to) {
            return new Difference(from, to, to - from);
        }
    }

    /**
     * A business function of both assessments.
     *
     * @param id        the id of the business function
     * @param score     its scores, 0 on the side that leaves it out
     * @param practices its security practices without those both assessments leave out
     */
    record FunctionDifference(String id, Difference score, List<PracticeDifference> practices) {

        /**
         * Copies the list.
         *
         * @param id        the id
         * @param score     the scores
         * @param practices the security practices
         */
        public FunctionDifference {
            practices = List.copyOf(practices);
        }
    }

    /**
     * A security practice at least one of the assessments has in use.
     *
     * @param id      the id of the security practice
     * @param score   its scores
     * @param streams its streams, stream A first
     */
    record PracticeDifference(String id, Difference score, List<StreamDifference> streams) {

        /**
         * Copies the list.
         *
         * @param id      the id
         * @param score   the scores
         * @param streams the streams
         */
        public PracticeDifference {
            streams = List.copyOf(streams);
        }
    }

    /**
     * A stream of a security practice.
     *
     * @param letter {@code A} or {@code B}
     * @param score  its scores
     */
    record StreamDifference(String letter, Difference score) {
    }
}
