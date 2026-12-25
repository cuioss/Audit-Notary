envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:23:55Z

component=plan-marshall:pre-push-quality-gate
category=bug
source_signal=automated_review (loop-back of the review fixes) and dispatcher observation
source_record=work log d0dce6 (WARNING, 6-finalize 07:24:16)

# Build-verdict tie does not read the `verify -Ppre-commit` quality-gate rows

## Context

In the pre-push quality gate of PLAN-21 the build-verdict tie read the `-Ppre-commit` quality-gate rows as `arm=None` (unreadable), so `mark-step-done` refused with `build_verdict_no_gate_arm`. A plain `verify` canonical run (green, 1491 tests) supplied a readable gate row and the completion then recorded. The run's own warning names the suspect: `_build_row_arm` does not parse a `verify -Ppre-commit` row.

## Observation

In this project the quality-gate canonical is `verify -Ppre-commit` (from CLAUDE.md). The tie parser therefore never accepts the project's own quality-gate run, and every pre-push gate costs one extra full `verify` (minutes) to satisfy the verdict.

## Proposed rule

`_build_row_arm` maps a row whose command args are `verify -P<profile>` to its canonical (here `quality-gate`) through the resolved canonical command, not through the bare goal; add a test with a profile-carrying quality-gate row.
