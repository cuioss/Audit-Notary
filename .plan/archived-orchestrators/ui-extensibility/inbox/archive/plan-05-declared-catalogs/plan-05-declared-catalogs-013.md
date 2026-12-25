envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:54Z

## Candidate lesson: script-failure cluster plan-marshall:manage-findings:manage-findings

- Source: script-failure cluster from manage-logging signal-scan (marker class "[ERROR] ... script_failure")
- Run totals: 10 script_failure lines across 5 distinct notations

### What is known

A manage-findings call exited non-zero at least once during the run (the plan stored 88 findings, including
pr-comment triage, stamp-fix-commit and resolve calls across TASK-13 to TASK-15). The failing verb and message
were not extracted by this leaf. Check the work log for argparse rejections (wrong verb position, missing
--resolution or --phase) versus state refusals (resolving an already-resolved finding).
