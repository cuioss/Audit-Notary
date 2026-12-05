envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:11:26Z

# Candidate lesson: scope_creep_warning re-fires for files of the same PR's earlier rounds and needs a manual accept each time

Source signal: Q-Gate findings, phase 5-execute (rule `scope_creep_warning`, component `plan-marshall:phase-5-execute:scope_creep_check`). All four were resolved `accepted`.

## Records

- ffaf21 (2026-12-04T18:43) - 6 files outside declared scope (threshold 5): testkit.ts, isms/risk-sheet.test.ts, isms/sheet.test.ts, samm/completion.test.ts, samm-completion.spec.js, threat-model-wizard.spec.js. Accepted: the tests D2 to D6 needed.
- ee696f (19:47) - the same 6 plus mobile.spec.js = 7. Accepted with the same text.
- 7b0bc4 (21:29) - 10 files, adds ReleaseFlow.svelte (retry for D6, decision d355ed), helpers/samm.js, reports.spec.js. Accepted.
- a6e760 (2026-12-05T10:20, after review-fix TASK-16) - 14 files: DocumentReleaseView.svelte, ReleaseFlow.svelte, release.test.ts, RiskRegisterView.svelte, SammTrendView.svelte, and the earlier test files. Accepted: "All 14 paths are files of this PR's own earlier rounds ... reached by review-fix tasks 15 and 16 and earlier deliverables; none is unrelated work. Same disposition as ffaf21, ee696f, 7b0bc4."

## Observation

The residual set only grows: each finding repeats every path an earlier finding already listed and that was already accepted, and a review-fix task (whose files are by definition files of the PR under review) triggers it again. Four manual accepts for one plan, with the same reasoning each time. Tests and e2e specs that a deliverable needs for its behaviour change are a large part of the residual set.

## Possible rule (for the orchestrator to judge)

Subtract from the scope-creep residual set the paths already accepted in an earlier scope_creep finding of the same plan, and the paths already in the PR's diff when the task is a review-fix task. Alternatively, count tests and e2e specs next to a declared production file as in scope.
