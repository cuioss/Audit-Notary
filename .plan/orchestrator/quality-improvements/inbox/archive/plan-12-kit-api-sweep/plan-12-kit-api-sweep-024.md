envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=landing
created=2026-12-06T18:41:16Z

## What landed

plan-12-kit-api-sweep shipped as #112 (merged, squash through the merge queue as 8c9e8d2).

```landing-facts
schema=landing-facts/1
plan_id=plan-12-kit-api-sweep
epic=quality-improvements
pr=#112
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=23194552
total_wall_seconds=31799.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2248
executor_version=0.1.2248
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=0
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=n/a
```

## Residue

- One pull request instead of the four the spec asked for (operator decision at the outline review).
- The pre-merge comment barrier looped back once (branch-cleanup, fix round 1 of 3): the CodeRabbit walkthrough comment was edited after the last triage and reopened as pending; it had no actionable content and was resolved taken_into_account.
- The merge queue composes its own squash message (the queue offers no per-enqueue override). The runbook asks for the repository's merge-commit-message default to be set through the CI abstraction; that is a repository setting and was left to the owner.
- Two e2e intermittents (navigation.spec.js:281, the axe contrast hit on a filled button in incidents-release.spec.js:566), neither reproduced on unchanged code. The resolved e2e verify command (`npm run test --prefix=web-e2e`) cannot finish unsharded; the sharded Maven run (1048 tests, 0 failed) is the evidence.
- Not seen in the screenshot critique: the dark theme and the recipe wizard with a disabled-reason showing (covered by the kit unit test only).
- Follow-ups: rows in `doc/developer/test-impl-mapping.adoc` for `web-e2e/tests` and `web-e2e/unit`; `marshal.json` is stale (run `/marshall-steward`); a session restart may be advisable after executor regeneration.
- review_body_findings_total and review_body_findings_handled are unknown: no finalize step records them in the lifecycle producer.
