envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:55:49Z

# The harness backgrounds Bash calls after about 170 s, but the documented waits assume more

## Observation

In this environment any Bash call that runs longer than about 170 s is moved to the background. The documented `pr wait-for-comments` call uses a 180 s buffer, and long `checks wait` calls run longer still, so both were backgrounded. The harness-resolved Bash ceiling (`harness bash-timeout-ceiling`) and the documented waits do not agree with the limit actually seen.

## Effect

The synchronous return path that the workflows rely on was lost for these waits, and the run had to recover by hand.

## Suggested direction

Derive the wait budgets of `pr wait-for-comments` and `checks wait` from the resolved ceiling, minus a margin, instead of fixed values. Check whether the resolved ceiling matches the auto-background threshold observed here, and correct the seam if it does not.

## Source

plan-03-content-structure-concept, phase 6-finalize (automatic-review and CI waits, PR #164).
