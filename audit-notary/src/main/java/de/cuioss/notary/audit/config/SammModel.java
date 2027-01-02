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

import java.util.List;

/**
 * One language variant of a version of the OWASP SAMM model ({@code doc/specification/category-samm.adoc}, Language of
 * the Model): the business functions with their security practices, streams, questions and answer sets. The ids are the
 * same in every variant; the texts are in {@code language}.
 *
 * @param model       the name of the model
 * @param version     the model version, such as {@code v2.2.0}
 * @param language    the language of the texts
 * @param source      the address of the version at its publisher
 * @param licence     the licence of the texts
 * @param attribution who made the texts and what was changed
 * @param functions   the business functions in the order of the model
 */
public record SammModel(String model, String version, String language, String source, String licence,
String attribution, List<BusinessFunction> functions) {

    /**
     * Copies the list.
     *
     * @param model       the name of the model
     * @param version     the model version
     * @param language    the language of the texts
     * @param source      the address of the version
     * @param licence     the licence
     * @param attribution the attribution
     * @param functions   the business functions
     */
    public SammModel {
        functions = List.copyOf(functions);
    }

    /**
     * A business function.
     *
     * @param id        the id
     * @param name      the name
     * @param practices its security practices in the order of the model
     */
    public record BusinessFunction(String id, String name, List<SecurityPractice> practices) {

        /**
         * Copies the list.
         *
         * @param id        the id
         * @param name      the name
         * @param practices the security practices
         */
        public BusinessFunction {
            practices = List.copyOf(practices);
        }
    }

    /**
     * A security practice.
     *
     * @param id          the id
     * @param shortName   the abbreviation the model uses
     * @param name        the name
     * @param description what the practice is about
     * @param streams     its two streams
     */
    public record SecurityPractice(String id, String shortName, String name, String description,
    List<PracticeStream> streams) {

        /**
         * Copies the list.
         *
         * @param id          the id
         * @param shortName   the abbreviation
         * @param name        the name
         * @param description the description
         * @param streams     the streams
         */
        public SecurityPractice {
            streams = List.copyOf(streams);
        }
    }

    /**
     * A stream of a security practice.
     *
     * @param letter    {@code A} or {@code B}
     * @param name      the name
     * @param questions its questions, one per maturity level
     */
    public record PracticeStream(String letter, String name, List<Question> questions) {

        /**
         * Copies the list.
         *
         * @param letter    the letter
         * @param name      the name
         * @param questions the questions
         */
        public PracticeStream {
            questions = List.copyOf(questions);
        }
    }

    /**
     * A question with its answer set.
     *
     * @param id       the id
     * @param level    the maturity level, 1 to 3
     * @param activity the name of the activity the question is about
     * @param text     the question
     * @param quality  the quality criteria a positive answer meets
     * @param answers  the answer set
     */
    public record Question(String id, int level, String activity, String text, List<String> quality,
    List<AnswerOption> answers) {

        /**
         * Copies the lists.
         *
         * @param id       the id
         * @param level    the maturity level
         * @param activity the activity
         * @param text     the question
         * @param quality  the quality criteria
         * @param answers  the answer set
         */
        public Question {
            quality = List.copyOf(quality);
            answers = List.copyOf(answers);
        }
    }

    /**
     * One answer of an answer set.
     *
     * @param value what the answer counts in the score of the stream
     * @param text  the answer
     */
    public record AnswerOption(double value, String text) {
    }
}
