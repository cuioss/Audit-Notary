envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:48:31Z

## Candidate lesson: 5-execute transition refused for commits without a change-ledger row

Source: script-failure cluster, notation plan-marshall:manage-status:manage-status (script log,
2026-12-11T07:35:22Z and 07:35:44Z, `transition --completed 5-execute`, exit_code 1, both times).
Component: plan-marshall:manage-status (writers: phase-5-execute per-deliverable commits, TASK-8 fix commits).

First call: `error: execute_commits_unrecorded`, 6 of 8 worktree-branch commits carried no kind=change
ledger row (ae5c9f7, 34f368a, 2f6c650, 7ba692d, c9c31b8, 378557a). Second call, after backfilling: still 2
of 8 unrecorded (2f6c650, 7ba692d). The third transition succeeded (07:36:17Z).

Observation: commits made on the plan branch (here mostly during the review-fix loop of iteration 2/3)
did not append their ledger rows at commit time, so the phase gate caught them late and needed two
backfill rounds. Plan-marshall-side: the writer that makes a commit should append its row in the same
step (e.g. `git-workflow commit --record-change`). Not specific to this epic.
