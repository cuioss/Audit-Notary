envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=landing
created=2026-12-11T08:54:49Z

## What landed

plan-13-user-name-links-profile shipped as #137 (merged, squash via the merge queue as 31b463b): the user block of the top bar is now one link to `/settings/profile`.

```landing-facts
schema=landing-facts/1
plan_id=plan-13-user-name-links-profile
epic=ui-extensibility
pr=#137
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=21271902
total_wall_seconds=89315.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done,archive-plan:pending
unresolved_review_threads=0
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=0
step.branch-cleanup.merge_mechanism=merge_queue
```

## Residue

- The `/audit-notary-design` screenshot critique (1440/1024/390 px, light and dark, en and de, profile open) was not done before the merge; the pull request body says so. Candidate lesson 014 carries it.
- The accessibility and theming sweeps are left to CI after the merge, as the pull request says.
- The mock scenarios `local` and `no-rights` do not answer `GET /api/v1/directory/me` (404 `MOCK_NO_ROUTE`); adding a mock route is the owner's decision (candidate lesson 015).
- CodeRabbit reviewed the merged head `d4abc4d` (review 6295394101, after the hourly rate window was waited out and re-triggered); its one nitpick (673745, query the retry controls by role) was rejected with a reason, because the file queries by test id and a fix would have needed a new head the exhausted hourly quota could not review.
- The review-body finding counts are not published by any finalize step, so `review_body_findings_total` and `review_body_findings_handled` are written `unknown`; the review-thread count (0 open of 7) and the Sonar open-issue count (0, analysis revision equal to the head) were read at the provider.
- The change ledger holds two stale rows (3ee0abd, 6ef8775) from the rebase, with two hand-appended replacement rows.
- The pull request's own `automatic-review` leaf recommended accepting an earlier reviewed head on record; the orchestrator did not, because the repository requires the review to cover the merged head.
