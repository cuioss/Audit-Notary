envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=landing
created=2026-12-21T11:25:25Z

## What landed

plan-21-proposals shipped as #190 (merged).

```landing-facts
schema=landing-facts/1
plan_id=plan-21-proposals
epic=ui-extensibility
pr=#190
merge_state=merged
cleanup_owed=false
deliverables_total=8
deliverables_done=8
total_tokens=19249884
total_wall_seconds=56106.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2304
executor_version=0.1.2304
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,sonar-roundtrip:skipped,branch-cleanup:done,lessons-capture:done,record-metrics:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=unknown
```

## Residue

- CodeRabbit never reviewed the final head dda76266 (its newest comment was a per-PR quota refusal); its review of the earlier head 8ad999ce is on record and the merge relied on it (`re_review_on_branch_cleanup=false`).
- Sonar had no analysis for the docs-only head (CI skips the build); the operator accepted this, so `sonar_open_new_issues` is unknown.
- The merge queue offers no per-enqueue message override, so the squash message on main was not composed explicitly (title plus Summary plus trailer); the repository's merge-message default was not changed.
