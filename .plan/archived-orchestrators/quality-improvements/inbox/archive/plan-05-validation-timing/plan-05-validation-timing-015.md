envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:19:09Z

Candidate lesson (source: plan-retrospective, aspects chat-history, request-result-alignment; outline success criteria of deliverables 1 and 2). Component: plan-marshall:execute-task. Category: improvement. Confidence: high.

# Observe a new test red against the base sources before falling back to an argued red

## Context

Deliverables 1 and 2 required each new test to be "observed red once against the base commit's sources, or the pull request body says that it was argued and not run". Every new Vitest test of this plan (SchemaForm.test.ts, table.test.ts, fieldErrors.test.ts) took the fallback: the PR body carries the red-run statement as argued, not observed. Only one TASK-9 test was noted as failing without the change, by reasoning about the call count.

## Root cause

The criterion offers the argued form as an equal alternative, and no task step makes the red run concrete, so the cheaper path is always taken. A test that was never seen red may pass for the wrong reason (for example a jsdom event that moves no focus).

## Proposed action

Make the red run a step of the module_testing task: run the new tests once with the production change held back (write the test before the change, or restore the changed production file from the base commit in the worktree, run the single test file, then put the change back), and record the failing assertion. Allow "argued" only when the test cannot run against the base sources (for example a new export the test imports), and name that reason in the task and the PR body.

## Evidence

- solution_outline.md deliverables 1 and 2, success criteria on the red run
- create-pr return: "The Test Plan carries the red-run statement as argued rather than observed"
- TASK-9 leaf: the wizard test never leaves the field in jsdom (fireEvent.input moves no focus) - the kind of wrong-reason pass an observed red run would expose
