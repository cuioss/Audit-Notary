envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=landing
created=2026-12-13T20:35:03Z

## What landed

plan-12-keyboard-shortcuts shipped as #150 (merged by the merge queue as ab45d158313c185630fdf03e045daf71f0921a03).

```landing-facts
schema=landing-facts/1
plan_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
pr=#150
merge_state=merged
cleanup_owed=false
deliverables_total=8
deliverables_done=8
total_tokens=36361489
total_wall_seconds=93996.0
harness=claude
model=claude-sonnet-5-5
effort=low
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done
unresolved_review_threads=unknown
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=0
```

## Residue

- Deliverable 8 (the Tooltip fix from mailbox message `ui-extensibility-001`) landed in this plan: the tooltip shows on its own trigger's focus only for keyboard focus. The epic's Open Defect closes with this landing.
- Sonar: four new-code findings in `web-app/src/lib/components/shortcuts.ts` (S3358, S6353, S3776, S7750) were fixed in TASK-18 (commit 29f0d3a) on the operator's decision "Fix them, then land". The merge gate read 0 open new-code issues and 0 hotspots on that head.
- Review: CodeRabbit reviewed the merged head 29f0d3a ("No actionable comments"); Sourcery refused on size (150000 diff characters, 3863 changed lines). The operator ruled "no need for another coderabbit review. land"; the ruling was not needed at the gate, because the required reviewer had participated. The review-thread and review-body counts above are `unknown`: no lifecycle step records them yet.
- CodeRabbit quota: about 7 triggers over about 6 hours before the review landed; per-plan overrides `review_bot_buffer_seconds` 120 and `re_review_await_timeout_seconds` 150 were used.
- The accessibility and theming sweeps were not run in this plan; CI runs them after the merge, and the pull request says so.
- Main advanced by 3 commits (#149, #151, #152) during the run with no overlap; the merge queue rebased and re-tested, there was no local rebase.
- Token total is a mixed-population figure (dispatched usage plus transcript attribution); the retrospective counts the dispatched figure alone at about 6.94M and names the 180 s Bash backgrounding of dispatched leaves as the largest cost driver.
- Three further candidate lessons (`plan-12-keyboard-shortcuts-013` to `-015`) were sent by the retrospective; messages 010 to 012 from lessons-capture have unclassified causes.
- `archive-plan` had not run when this landing was written, so it is not in `steps`.
