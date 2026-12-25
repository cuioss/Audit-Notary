envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:04:18Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility). `manage-logging signal-scan` reports 17
`[ERROR] ... script_failure` work-log lines over 11 distinct failing script notations (0 `[FAILED]` lines, 0 no-progress
reclassifications; the 5 `verification_handback` rows are excluded as not lesson-bearing).

## Failing notations

- plan-marshall:automatic-review:review_completeness
- plan-marshall:build-npm:npm
- plan-marshall:manage-architecture:architecture
- plan-marshall:manage-change-ledger:manage-change-ledger
- plan-marshall:manage-execution-manifest:manage-execution-manifest
- plan-marshall:manage-findings:manage-findings
- plan-marshall:manage-metrics:manage-metrics
- plan-marshall:manage-status:manage-status
- plan-marshall:manage-tasks:manage-tasks
- plan-marshall:phase-6-finalize:ci_verify
- plan-marshall:tools-integration-ci:ci

## Candidate lesson

Eleven distinct plan-marshall scripts returned a non-zero exit at least once in one run. The per-call details (arguments,
exit code, error text) are in the plan's work log (`[ERROR] ... script_failure` lines) and script-execution log under
`.plan/local/plans/plan-15-code-structure-and-names/logs/`; this message carries the notation set only, so it is one
bundled candidate rather than eleven. The orchestrator-side pickup should read those lines before the plan directory is
archived and decide per notation whether it was an argparse rejection (invented verb or misplaced `--plan-id`), an
expected non-zero that the caller should not log as a failure, or a genuine script defect.

## Signal

signal_script_failure_clusters_count (11).
