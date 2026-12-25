envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:08:34Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility), phase 6-finalize, step pre-push-quality-gate (9 firings
over the review rounds).

## What happened

The build verdict that ties a green build to the pushed head could not be satisfied by the project's quality gate
`verify -Ppre-commit` alone. Each firing had to run the whole-tree quality gate and, in addition, test-compile and the
module tests (final display: "2 bundles + whole-tree quality-gate green, test-compile + module-tests green") before the
tie was accepted. The project documents `verify -Ppre-commit` as its single quality gate, so a run that follows the
project's own build instructions does not produce the verdict the finalize step expects.

## Candidate lesson

State for this project which build results the pre-push build-verdict tie needs, and make the quality-gate canonical
produce them, or make the tie accept the quality gate's result when that gate already runs the tests. Until then a plan
should budget the extra test-compile and module-test runs per review round instead of discovering them at each push.

## Signal

Owner-reported fact from the run; phase_steps pre-push-quality-gate `firing_count: 9`.
