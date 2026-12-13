envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:27Z

## Context

Source: script-failure cluster for notation plan-marshall:manage-execution-manifest:manage-execution-manifest (marker class script_failure, a per-call non-zero exit).

Counted once among the plan's 3 failing notations. This dispatch did not read the individual [ERROR] lines; they are in the plan's work log and script-execution log under [ERROR] ... script_failure for this notation.

## Candidate lesson

To be classified by the orchestrator after reading the failing call: a manifest call failing is often an argparse rejection (invented verb or flag, or a misplaced --plan-id) rather than a script defect; if so it belongs to the argparse-rejection recurrence family, otherwise a manifest-validation defect worth a plan-marshall lesson.
