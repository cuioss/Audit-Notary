envelope_version=1
sender_type=plan
sender_id=plan-16-samm-tailoring-concept
epic=ui-extensibility
kind=landing
created=2026-12-15T12:20:25Z

## What landed

plan-16-samm-tailoring-concept shipped as #171 (merged).

```landing-facts
schema=landing-facts/1
plan_id=plan-16-samm-tailoring-concept
epic=ui-extensibility
pr=#171
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=14280896
total_wall_seconds=13448.0
harness=claude
model=claude-sonnet-5-5
effort=unknown
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,sonar-roundtrip:done,branch-cleanup:done,lessons-capture:done,record-metrics:done,emit-landing:done,archive-plan:pending
unresolved_review_threads=0
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=unknown
step.branch-cleanup.merge_mechanism=merge_queue
step.sonar-roundtrip.count_status=undecidable
```

## Residue

- Sonar never analysed PR 171: CI skipped the build and sonar-build jobs for the docs-only diff, so the open new-code count is `unknown`, not `0`. The operator accepted the undecidable result once for head e8a138b and again for head 2439b5b2.
- `unresolved_review_threads=0` was read at the provider (GraphQL `reviewThreads`, 5 threads, 0 unresolved) on the merge head 2439b5b2 just before the enqueue. No `review-gate` step recorded it.
- `review_body_findings_total` and `review_body_findings_handled` are `unknown`: no lifecycle step records them. The store holds 9 `pr-comment` findings, all resolved (4 fixed inline, 5 taken into account).
- `effort` is `unknown`: the plan's stamp carries no effort value.
- `archive-plan:pending` and `emit-landing:done`: this landing is written before those two steps record their outcome.
- The merge queue landed the squash commit 8a5e014e225dd02bc2d7b81b14cfddfcbdd345ba on main; CodeRabbit had reviewed that head (review of 2026-12-15T12:01:45Z).
- Open owner points left in the documents: 173, 176, 177, 178 and the two questions added in f5bac70b (tailoring that decides a released assessment, 176/177; the own switches of the practices of a function that is off, 172).
