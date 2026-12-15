envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:56:03Z

# `ci-verify` reports a decision-log error on every run although nothing failed

## Observation

On every run, `ci-verify` returned `decision_log_error: "no output (exit_code=0): no stderr"`, while its outcome was correct. The decision-log write exits 0 and prints nothing, and `ci-verify` reads that as an error.

## Effect

A false error field shows up on every run. It trains readers to ignore `decision_log_error`, so a real failure there would be missed.

## Suggested direction

Treat exit code 0 with empty output from the decision-log write as success, or make the write emit its TOON acknowledgement. Set `decision_log_error` only on a non-zero exit or an explicit error status.

## Source

plan-03-content-structure-concept, phase 6-finalize (ci-verify, PR #164).
