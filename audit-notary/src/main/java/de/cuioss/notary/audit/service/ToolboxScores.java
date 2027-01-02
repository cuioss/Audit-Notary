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
import de.cuioss.notary.audit.service.AssessmentScore.FunctionScore;
import de.cuioss.notary.audit.service.AssessmentScore.PracticeScore;
import de.cuioss.notary.audit.service.AssessmentScore.StreamScore;
import de.cuioss.notary.audit.service.ScoreComparison.Difference;
import de.cuioss.notary.audit.service.ScoreComparison.FunctionDifference;
import de.cuioss.notary.audit.service.ScoreComparison.PracticeDifference;
import de.cuioss.notary.audit.service.ScoreComparison.StreamDifference;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.ToDoubleFunction;
import java.util.stream.IntStream;

/**
 * The scores as the OWASP SAMM toolbox computes them ({@code doc/specification/category-samm.adoc}, AUN-SAMM-5, with the
 * sources): a stream is the sum of its answers, a security practice the average of its streams, a business function
 * the average of its practices and the overall score the average of the functions. A security practice left out counts
 * 0 and stays in the averages, so every score keeps the scale of the toolbox.
 */
@ApplicationScoped
public class ToolboxScores implements ScoreCalculator {

    /** What a security practice in use can reach: three questions per stream, each worth 1 at most. */
    private static final double PRACTICE_MAXIMUM = 3.0;

    @Override
    public AssessmentScore score(SammModel model, Map<String, Map<String, Double>> answers, Tailoring tailoring) {
        var functions = model.functions().stream().map(function -> function(function, answers, tailoring)).toList();
        return new AssessmentScore(model.version(), average(functions, FunctionScore::score),
                average(functions, FunctionScore::maximum), functions);
    }

    private static FunctionScore function(SammModel.BusinessFunction function,
            Map<String, Map<String, Double>> answers, Tailoring tailoring) {
        var practices = function.practices().stream().map(practice -> practice(practice,
                answers.getOrDefault(practice.id(), Map.of()), tailoring.leavesOut(function.id(), practice.id()))).toList();
        return new FunctionScore(function.id(), average(practices, PracticeScore::score),
                average(practices, practice -> practice.leftOut() ? 0.0 : PRACTICE_MAXIMUM), practices);
    }

    private static PracticeScore practice(SammModel.SecurityPractice practice, Map<String, Double> answers,
            boolean leftOut) {
        var streams = practice.streams().stream()
                .map(stream -> new StreamScore(stream.letter(), leftOut ? 0.0 : sum(stream, answers)))
                .sorted(Comparator.comparing(StreamScore::letter)).toList();
        return new PracticeScore(practice.id(), leftOut, average(streams, StreamScore::score), streams);
    }

    private static double sum(SammModel.PracticeStream stream, Map<String, Double> answers) {
        var sum = 0.0;
        for (SammModel.Question question : stream.questions()) {
            var answer = answers.get(question.id());
            if (answer != null) {
                if (question.answers().stream().noneMatch(option -> Double.compare(option.value(), answer) == 0)) {
                    throw new IllegalArgumentException(answer + " is no answer of the question " + question.id());
                }
                sum += answer;
            }
        }
        return sum;
    }

    /** A plain sum in the order of the model, as the web app adds, so that both sides answer the same figure. */
    private static <T> double average(List<T> parts, ToDoubleFunction<T> figure) {
        var sum = 0.0;
        for (T part : parts) {
            sum += figure.applyAsDouble(part);
        }
        return parts.isEmpty() ? 0.0 : sum / parts.size();
    }

    @Override
    public List<Gap> gaps(AssessmentScore score, Map<String, Double> targets) {
        var gaps = new ArrayList<Gap>();
        for (FunctionScore function : score.functions()) {
            for (PracticeScore practice : function.practices()) {
                var target = targets.get(practice.id());
                if (target != null && !practice.leftOut() && practice.score() < target) {
                    gaps.add(new Gap(practice.id(), practice.score(), target, target - practice.score()));
                }
            }
        }
        return List.copyOf(gaps);
    }

    @Override
    public ScoreComparison compare(AssessmentScore from, AssessmentScore to) {
        if (!from.modelVersion().equals(to.modelVersion())) {
            return new ScoreComparison.ModelVersionsDiffer(from.modelVersion(), to.modelVersion());
        }
        // One model version has one list of functions, practices and streams, so both sides are read by their place.
        var differing = new ArrayList<String>();
        var functions = IntStream.range(0, from.functions().size())
                .mapToObj(index -> function(from.functions().get(index), to.functions().get(index), differing)).toList();
        return new ScoreComparison.Compared(from.modelVersion(), Difference.of(from.overall(), to.overall()), functions,
                differing);
    }

    private static FunctionDifference function(FunctionScore from, FunctionScore to, List<String> differing) {
        var practices = new ArrayList<PracticeDifference>();
        for (int index = 0; index < from.practices().size(); index++) {
            var before = from.practices().get(index);
            var after = to.practices().get(index);
            if (before.leftOut() != after.leftOut()) {
                differing.add(before.id());
            }
            if (!before.leftOut() || !after.leftOut()) {
                practices.add(practice(before, after));
            }
        }
        return new FunctionDifference(from.id(), Difference.of(from.score(), to.score()), practices);
    }

    private static PracticeDifference practice(PracticeScore from, PracticeScore to) {
        var streams = IntStream.range(0, from.streams().size()).mapToObj(index -> {
            var before = from.streams().get(index);
            return new StreamDifference(before.letter(),
                    difference(from, before.score(), to, to.streams().get(index).score()));
        }).toList();
        return new PracticeDifference(from.id(), difference(from, from.score(), to, to.score()), streams);
    }

    /** The difference of a figure of a practice; the side that leaves the practice out has none. */
    private static Difference difference(PracticeScore from, double before, PracticeScore to, double after) {
        if (from.leftOut()) {
            return new Difference(null, after, null);
        }
        return to.leftOut() ? new Difference(before, null, null) : Difference.of(before, after);
    }
}
