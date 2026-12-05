envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:10:40Z

# Candidate lesson: review bot found 10 state-transition defects in web-app views that per-finding tests did not cover

Source signal: automatic-review (pr-comment findings resolved `fixed` in this run, PR #98).

## Records

Round 1 (reviewed head 8aac15a, fixed by TASK-15, commit 988b22a):
- cc1393 ReleaseFlow.svelte:326 - the new retry called `reload()`, which did nothing when the category list had failed to load (category unset).
- 55b5b7 SammReleaseView.svelte:95 - a missing address kept the previous scope, so the breadcrumb showed the previous release.
- 4d7701 SammReleaseView.svelte:279 - the comparison of release A stayed visible under release B's labels while B loaded.
- 5c0b7c ScopeSheet.svelte:298 - both retry buttons were removed from the page when the retry started, so keyboard focus fell to the page.
- b2b563 TargetsEditor.svelte:75 - the pending due-date flag kept its last value after a remount or replaced roadmap, leaving save disabled.
- 24c127 review body - in addition, ThreatTable.svelte:521: a non-canonical STRIDE kind could check a canonical box.

Round 2 (reviewed head 988b22a, fixed by TASK-16, commit d339842):
- b1208e SammReleaseView.svelte:97 - a 404 of the model, assessment or diff read was shown as "Address not found" and lost the retry.
- 61640e ScopeSheet.svelte:132 - `modelRetrying` was not reset for a scope without a model version, so a pending retry could move focus into the next scope.
- 9d0542 TargetsEditor.svelte:88 - a read-only round trip kept a stale pending date.
- fe3ab3 TargetsEditor.svelte:92 - the pending marker was cleared without resetting the date input; a removed target with an empty due date kept its pending record.

## Observation

The plan's test rule was one test per finding, observed red before the fix. All ten defects are about **transitions**, not the end state of a finding: a retry while the failed read is pending, an address change while data is loaded, remount, readonly on and off, an external update of the props, a 404 from a later read in the same `try`. The per-finding tests covered the initial state ("covers only an initially missing address", 55b5b7).

Round 2 found defects in the code that the round-1 fixes had added (the `reportIncomplete` effect in TargetsEditor, the `modelRetrying` flag in ScopeSheet). Each review round cost one loop-back (see the separate candidate on re-run finalize steps).

## Possible rule (for the orchestrator to judge)

When a view gains a retry, a pending flag or a "not found" branch, test the transitions as well as the end state: retry while pending (focus stays in the section), address or prop change while loaded (no stale data shown), remount, readonly round trip, and which read's 404 counts as "not found". A fix that adds a state flag needs the same transition tests, otherwise the next review round finds the flag's own defects.
