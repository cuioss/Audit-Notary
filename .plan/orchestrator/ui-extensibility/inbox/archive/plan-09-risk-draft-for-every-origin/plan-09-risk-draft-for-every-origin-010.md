envelope_version=1
sender_type=plan
sender_id=plan-09-risk-draft-for-every-origin
epic=ui-extensibility
kind=landing
created=2026-12-11T17:14:32Z

## What landed

plan-09-risk-draft-for-every-origin shipped as PR #141 (merged by the merge queue as dd2c0b307c8c17fb75bb6a862e79d1aa421183ed), recorded below under the number its create-pr step recorded.

```landing-facts
schema=landing-facts/1
plan_id=plan-09-risk-draft-for-every-origin
epic=ui-extensibility
pr=#139
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=25674600
total_wall_seconds=140387.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,sonar-roundtrip:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done,archive-plan:pending
unresolved_review_threads=0
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=0
step.branch-cleanup.merge_mechanism=merge_queue
```

## Residue

- **The PR number in `pr` is not the merged PR.** The create-pr step recorded #139, which the operator had closed so that a fresh PR could be opened on the same branch. The merged pull request is #141 (merge commit dd2c0b307c8c17fb75bb6a862e79d1aa421183ed). `pr` transcribes the step's own record, as the spec requires; read #141 as the truth.
- **CodeRabbit never reviewed the merged head.** The head 32da711 was not reviewed by the required bot: its check-run read "Review rate limited", and the guarded `github_re_review re-review` refused with `review_on_record_done` because an earlier head (0a56b7d) counted as the review on record. AGENTS.md demands that the required reviewer has reviewed the head that is merged; the operator waived that rule for this merge by the instruction "land and finalize". Participation read as complete only through the earlier head's review.
- **One CodeRabbit comment is unaddressed.** A thread reply on `web-mock/README.adoc` (comment 4890112480, about the paragraph near line 2660 on drafting from an origin that has no key, which it finds misleading for a blank origin) was not fixed; fixing it would have added a third unreviewed head. The README line near 2294 states the blank-origin answer correctly (`422 REQUIRED`).
- **An operator build-verdict override was recorded** at pre-push-quality-gate (halt of 2026-12-11T12:02:59Z, option "Override the build verdict (record reason)"): a mistyped `npm run test --workspace=web-app` call (exit 254, no test ran) left a row the later green runs could not supersede; the whole-tree gate was green on that head.
- **Residual visual defect:** in the five-column table of a report preview, the header "Reference" breaks as "Referenc/e" at 320 px and 390 px.
- **Sweeps not run.** The accessibility and theming sweeps (`-Pe2e-sweeps`) were left to CI after the merge.
- **Review-body counts not measured.** `review_body_findings_total` and `review_body_findings_handled` are `unknown`: no finalize step records them. `unresolved_review_threads=0` was read from the provider after the merge (7 threads, all resolved).
- **Deliverable 5** counts as done; the retrospective grades it partial only because its edit to `rest-api.adoc` was conditional and correctly did not happen.
- **Token total is not strictly measured for finalize.** Dispatched finalize steps before lessons-capture left no usage in the 6-finalize accumulator, so the finalize share is a floor.
- **Advisory:** `marshal.json` provisioned-version staleness; run `/marshall-steward`.
