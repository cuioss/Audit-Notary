envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=landing
created=2026-12-20T09:41:09Z

## What landed

plan-17-administration-views shipped as #179 (merged).

```landing-facts
schema=landing-facts/1
plan_id=plan-17-administration-views
epic=ui-extensibility
pr=#179
merge_state=merged
cleanup_owed=false
deliverables_total=8
deliverables_done=8
total_tokens=54280070
total_wall_seconds=136597.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,sonar-roundtrip:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=unknown
```

## Residue

- Merged by the merge queue as b84b0570e681d909520fc262fcfbbbd281a284a3. CodeRabbit had paused and did not review the final head 3ec3ea5b; its participation rests on earlier reviews of earlier heads.
- `sonar_open_new_issues` is `unknown`: the roundtrip step confirmed 0 new-code issues at the head and counts no hotspots, and no separate Sonar read with hotspots was made.
- The scope widened beyond "documents only" (web-mock, web-app label keys, tests, e2e helpers) by operator decision; the realized footprint is 62 files against 25 declared.
- The web-app and the mock do not yet follow several specified provisional rows (view save `baseStatus`, the incident list `repository` member, the year row values, the `403 HEAD_NOT_APPLIED` and `409 OVERTAKEN` handling); the PR body was not refreshed for TASK-14 to TASK-25.
- The triage loop-back budget was spent five of five, with two operator grants.
