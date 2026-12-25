envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:08:25Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility), phase 5-execute, with 41 tasks over 12 execute dispatches
(10 initial and review-fix tasks 11-41).

## What happened

The phase-5 execute agents committed their work but did not record a change-ledger row for each commit, so the rows were
appended by hand afterwards. The retrospective's log analysis then found the ledger readable with 331 rows but no build
row for this plan (`summed_rows: 0`), so the plan's build time is reported as unavailable although the plan ran 147
Maven and 19 npm build calls. One task (TASK-024, the JsonObject type fix) also has a diff but no `[OUTCOME]` and no
`[ARTIFACT]` entry.

## Candidate lesson

Recording the ledger row should not depend on the execute agent remembering it. The commit step used by phase 5 should
write the change-ledger row itself (plan, deliverable, task, commit), and phase 5 should check at the end of each task
that the task's commit has its row, failing loudly instead of leaving a gap for the operator to fill by hand.

## Signal

retrospective log-analysis (`build_time.summed_rows: 0`, `ledger_unavailable_reason`) and logging-gap-analysis
(OUTCOME_COVERAGE 40 of 41).
