envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=landing
created=2026-12-09T21:55:33Z

## What landed

dialog-save-shortcut shipped as #131 (merged).

```landing-facts
schema=landing-facts/1
plan_id=dialog-save-shortcut
epic=ui-extensibility
pr=#131
merge_state=merged
cleanup_owed=false
deliverables_total=8
deliverables_done=8
total_tokens=29139243
total_wall_seconds=39361.0
harness=claude
model=claude-opus-5-5
effort=low
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=0
review_body_findings_total=3
review_body_findings_handled=3
sonar_open_new_issues=n/a
```

## Residue

- The `steps` list holds the steps recorded when this landing was written. `emit-landing` and `archive-plan` record after it, so they are not in the list.
- `sonar_open_new_issues=n/a`: `sonar-roundtrip` is a candidate step but was not composed into this plan's manifest, so no Sonar read ran.
- The review counts are read at the provider and the findings ledger, not from a step fact: all 6 review threads of #131 are resolved, and the 3 review-body findings (1 sourcery, 2 coderabbit) all carry a resolution (`fixed` or `taken_into_account`).
- The runtime stamp could not be refreshed (`refresh-runtime-stamp` returned `refreshed: false`, reason `model_unknown`), so `model` and `effort` are the start-time self-reported values. The operator switched the session model to Sonnet 5.5 at the start of the run (`/model`), so the stamped model may not match the model that did the work.
- `total_tokens` covers both captured sessions (608969fb and 0f02f07c); `record-metrics` was re-recorded after a second `enrich` pass, which raised the figure from 20.4M to 29.1M. The second session was still running when this was measured, so the figure is a floor.
- The duplicated save-key predicate in `Dialog.svelte` and `AppShell.svelte` remains. The simplify pass reverted its candidate edit because `review_commitments reconcile` found a conflict with earlier review dispositions (243059, 45eaa7). It is listed as a follow-up in the PR.
- `marshal.json` is stale (0.1.2183 against the installed 0.1.2266); `/marshall-steward` reconciles it.
