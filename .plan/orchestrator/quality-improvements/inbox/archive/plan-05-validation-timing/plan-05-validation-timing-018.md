envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=landing
created=2026-12-04T07:24:03Z

## What landed

plan-05-validation-timing shipped as #93 (merged).

```landing-facts
schema=landing-facts/1
plan_id=plan-05-validation-timing
epic=quality-improvements
pr=#93
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=23878915
total_wall_seconds=59608.0
harness=claude
model=claude-sonnet-5-5
effort=low
plugin_version=0.1.2235
executor_version=0.1.2235
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=unknown
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=0
```

## Residue

- Landing commit `81909e5b4305175366f0da99571086a0f4323f3a` (squash through the merge queue, PR head `b24f73d`). The queue has no per-enqueue commit message and `ci repo` has no verb for the repository's merge-commit-message default, so the squash carries the PR body including the CodeRabbit summary (candidate lesson filed).
- `sonar_open_new_issues=0` was read at PR head `b24f73d` through the SonarQube MCP: quality gate OK, no open issues, no security hotspots; two `typescript:S5906` findings raised on the earlier head were fixed in `b24f73d` and report CLOSED. It is not a fact recorded by a finalize step.
- `unresolved_review_threads`, `review_body_findings_total` and `review_body_findings_handled` are `unknown`: no finalize step of this lifecycle records them. CodeRabbit reviewed `b24f73d` with no actionable comments; Sourcery (optional) refused on quota.
- The runtime stamp could not be refreshed at the landing (`model_unknown`); the start-time stamp stands (`effort` is self-reported).
- The new Vitest tests were argued red, not observed red (stated in the PR body).
- Three files outside the declared footprint changed (`web-app/src/lib/views/threats/wizard.test.ts`, `web-e2e/tests/theme-readability.spec.js`, `web-e2e/tests/threat-model-wizard.spec.js`), under the scope limit of 5.
- The finalize ran across a GitHub Actions incident (ci-verify first refused green with no workflow runs).
