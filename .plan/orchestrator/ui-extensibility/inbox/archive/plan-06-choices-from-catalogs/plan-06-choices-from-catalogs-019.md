envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=landing
created=2026-12-21T09:54:05Z

## What landed

plan-06-choices-from-catalogs shipped as #189 (merged), the top of three stacked pull requests (#187 mock, #188 web app, #189 end-to-end specs and documentation).

```landing-facts
schema=landing-facts/1
plan_id=plan-06-choices-from-catalogs
epic=ui-extensibility
pr=#189
merge_state=merged
cleanup_owed=false
deliverables_total=9
deliverables_done=9
total_tokens=48282237
total_wall_seconds=133550.0
harness=claude
model=claude-sonnet-5-5
effort=unknown
plugin_version=0.1.2304
executor_version=0.1.2304
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,sonar-roundtrip:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=unknown
```

## Residue

- The build-verdict check of the pre-push quality gate could not read the gate row of `verify -Ppre-commit` (refusal `build_verdict_no_gate_arm`); the operator approved a recorded override for each of three heads. The gate, test compile and module tests were green on the shipped head `8e91fada`.
- The final Sonar read after the merge was undecidable (the pull request had no head revision any more). The last confirmed read before the merge, at head `8e91fada`, counted 0 new-code issues (hotspots not counted).
- `effort` was never stamped for this plan, so it is written `unknown`.
- Stacked handling: #187 went to the merge queue with its Sonar count unknown, on the operator's explicit yes; #188 with Sonar 0 confirmed. The guard test of the web app was seen failing only against planted counter-examples, not against the base commit.
- Not captured: screenshot critique for the failed-read notices (risk register filters, new scope sheet subject kinds), the English and light themes, 1024 px, and several report views; the accessibility and theming sweeps run in CI after the merge. `format:check` was already red on 56 files before this plan.
