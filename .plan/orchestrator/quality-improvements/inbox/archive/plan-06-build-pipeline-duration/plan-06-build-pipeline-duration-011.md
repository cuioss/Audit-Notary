envelope_version=1
sender_type=plan
sender_id=plan-06-build-pipeline-duration
epic=quality-improvements
kind=landing
created=2026-11-30T18:03:26Z

## What landed

plan-06-build-pipeline-duration shipped as #73 (merged by the merge queue, merge commit 315a123).

```landing-facts
schema=landing-facts/1
plan_id=plan-06-build-pipeline-duration
epic=quality-improvements
pr=#73
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=20575925
total_wall_seconds=26991
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2210
executor_version=0.1.2210
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,sonar-roundtrip:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done
unresolved_review_threads=unknown
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=0
```

## Residue

- **The three review counts are `unknown`** because no finalize step records them as facts (the spec's named remedy). What the run did see: 13 distinct review findings over two triage rounds, all dispositioned: 2 fixed by a follow-up task, 7 accepted with a reply, 4 taken into account (CodeRabbit's summary and review-body comments covered by the inline threads, and the operator's own follow-up comment). The inline threads were resolved on the provider before the merge, and the pre-merge barrier read 0 pending findings with participation complete.
- **`sonar_open_new_issues=0` counts issues only**, not hotspots (the lifecycle step does not count them). The PR's Sonar quality gate passed and `fetch_findings` confirmed a PR-scoped zero at the merged head.
- **Targets**: none of the plan's three numeric targets was met by measurement except the pull-request critical path (4:59 min against under 5:00 min, one CI run, not a median): the Vitest loop (under 30 s) and the local `verify` (under 1:30 min) are not reached; the PR body states the figures. Deliverable 3 (runner tuning) kept no setting by measurement; deliverable 5 applied lever (a), folded (b) into the issue cuioss/cuioss-organization#351, found (c) already provided.
- **Inherited and left open**: `verify -Pcoverage` is red on `main` itself (Application module JaCoCo branch ratio 0.79 against 0.80); the quality gate rewrites the same 23 `web-mock` files at every run, also at the base commit. Neither is part of this change.
- **Repository settings were not changed**: the merge queue's squash method (SQUASH) matches the configured strategy; the queue offers no per-enqueue message, and the repository's merge-commit-message default was left as it is.
- **Epic inbox**: ten `candidate-lesson` messages (plan-06-build-pipeline-duration-001 to -010) were filed by the lessons and retrospective steps.
