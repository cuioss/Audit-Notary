envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=landing
created=2026-12-12T16:16:46Z

## What landed

plan-11-tooltips-and-guidance shipped as #143 (merged).

```landing-facts
schema=landing-facts/1
plan_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
pr=#143
merge_state=merged
cleanup_owed=false
deliverables_total=5
deliverables_done=5
total_tokens=23088845
total_wall_seconds=114308.0
harness=claude
model=claude-sonnet-5-5
effort=unknown
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=unknown
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=n/a
step.create-pr.pr_number=143
step.branch-cleanup.merge_mechanism=merge_queue
```

## Residue

- Deliverable 3 (the sweep) is only partly delivered: about 20 lens views were not surveyed, and native `title` attributes remain on Avatar and GapStrip. Both are follow-ups. All 16 tasks are done, which is why `deliverables_done` counts 5.
- `effort` is `unknown`: the plan's status carries no effort stamp.
- The three review-thread keys are `unknown`: no finalize step of this run records them. `sonar_open_new_issues` is `n/a`: `sonar-roundtrip` was not in this plan's manifest.
- `steps` lists the steps recorded before this message was written. `emit-landing` and `archive-plan` run after it.
- The pull request merged as 07ad3f4 through the merge queue, after CodeRabbit reviewed the merged head ea90b58.
- The token total is 23.1M across six phases (`totals_tokens_population: mixed`); the retrospective (candidate messages 017 to 020) covers the budget overrun.
