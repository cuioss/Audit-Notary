envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:24:56Z

## Candidate lesson: script_failure cluster on plan-marshall:manage-findings:manage-findings

- Source: signal-scan of plan incident-report-content-language (signal 3): 3 distinct failing notations, 4 `[ERROR] ... script_failure` work-log lines in total.
- Notation: plan-marshall:manage-findings:manage-findings

## Observation

At least one call of plan-marshall:manage-findings:manage-findings exited non-zero during the run. The run used manage-findings for Q-Gate findings (3-outline, 4-plan) and for the review-bot pr-comment ledger (8 findings, 5 fixed, with resolve and stamp-fix-commit). The individual failure line was not extracted here; the orchestrator can read it from the plan work log by the notation.

## For classification

The usual cause on this surface is an argparse rejection (for example --status instead of --resolution, or --phase missing on a qgate verb); if so it is an anti-pattern lesson for the calling workflow, not a defect of manage-findings.
