envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:53:03Z

## Candidate lesson: Key dispatch-boundary rows with the same step_id the execution log uses

Source: plan-retrospective (aspects execution-context-dispatch-audit, logging-gap-analysis).
Component: plan-marshall:plan-marshall (callers of `manage-metrics record-dispatch-boundary`). Category: bug.
Confidence: high.

## Context

The firing comparison of this plan paired 1 of 12 finalize boundary rows with the execution log (create-pr only)
and 0 of 7 execute rows. Finalize boundary rows carry `step_id` `plan-marshall:automatic-review` while the
execution log records `automatic-review`; 4 finalize rows and all 3 execute rows (`verification_handback`) carry no
`step_id` at all. One phase-5-execute dispatch (the TASK-8 re-entry after the review loop-back) has a `[DISPATCH]`
line but no boundary row.

## Root cause

The boundary recorder takes `--step-id` from whatever notation the caller holds, with no normalisation to the
`record-step` key, and the execute dispatch path omits the key (and on re-entry, the row).

## Proposed action

Pass the `record-step` step key verbatim on every `record-dispatch-boundary` call (normalise a bundle-prefixed step
to its manifest id), give execute dispatches a stable key such as the envelope or task id, and record a boundary
row on every execute re-entry. Add a guard in `reconcile-ledgers` that reports a key present in one ledger only in
its prefixed or bare form.

## Evidence

- execution-context-dispatch-audit: firing_comparison 6-finalize paired_firings 1, keyless_boundary_rows 4; 5-execute paired 0
- logging-gap-analysis: 4 phase-5-execute dispatch resolves against 3 boundary rows
