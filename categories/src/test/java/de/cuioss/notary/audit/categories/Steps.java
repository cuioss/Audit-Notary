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
package de.cuioss.notary.audit.categories;

import de.cuioss.git.document.forms.DocumentTransitions.Result;
import de.cuioss.git.document.forms.DocumentUnits;
import de.cuioss.git.document.forms.ValidationResult;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;

/** The steps of a workflow as readable lines, and the results of performing them. */
final class Steps {

    /** The workflow of an assessment and of an incident report: released once, nothing leaves {@code released}. */
    static final List<String> RELEASED_ONCE = List.of(
            "draft -save-> draft, right edit",
            "draft -submit-> in-review, right edit",
            "in-review -save-> in-review, right edit",
            "in-review -release-> released, right approve, step-up");

    private Steps() {
    }

    /** Every transition of a workflow, by state and in the order of the file. */
    static List<String> of(DocumentUnits units) {
        return units.states().stream().flatMap(state -> units.transitions(state).stream())
                .map(step -> "%s -%s-> %s, right %s%s".formatted(step.from(), step.id(), step.to(), step.right(),
                        step.stepUp() ? ", step-up" : ""))
                .toList();
    }

    static Result.Performed performed(Result result) {
        return assertInstanceOf(Result.Performed.class, result,
                () -> result.outcome() + " " + result.detail().orElse(""));
    }

    /** The refusal of a step that asks for mandatory fields. */
    static Result missing(String... pointers) {
        return new Result.Refused(new ValidationResult.MandatoryFieldsMissing(List.of(pointers)));
    }
}
