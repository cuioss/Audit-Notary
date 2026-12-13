envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:47:10Z

# Candidate lesson: dispatch boundaries recorded without --step-id, so the token ledgers cannot be joined

Source: plan-retrospective (execution-context-dispatch-audit, logging-gap-analysis, plan-efficiency), components
`plan-marshall:plan-marshall` (orchestrator dispatch sites) and `plan-marshall:manage-metrics`.

## Observation

22 of 23 `record-dispatch-boundary` rows carry no `step_id` (4-plan 1/1, 5-execute 8/8, 6-finalize 13/14). The
`firing_comparison` therefore paired 1 of 37 execution-log rows (only `lessons-capture`), and every other row is
`unpaired`. All 23 rows also leave the four context-load columns `unmeasured`, and `Billing (cost)` has 0 of 6 phases.
The 5-execute row shows the cost of this: its `total_tokens` is 678,289 while its dispatch-boundary sum is 2,022,187,
and `generate` picked the boundary sum as the larger eligible measure, with "coverage undecidable" on every phase.
The finalize dispatch channel is sparse (7 finalize `[DISPATCH]` lines against 21 completions, confidence low), so four
steps (branch-cleanup, ci-verify, pre-push-quality-gate, push) cannot be classified as dispatched or inline.

## Candidate rule

The orchestrator should pass `--step-id` on every `record-dispatch-boundary` call (the step key of the dispatch it just
returned from), and the recorder could default it from the dispatcher's own `[DISPATCH]` line for the same envelope. Without
the key, the reconciliation between the execution log and the boundary ledger falls back to time windows and the
per-phase token figure cannot be trusted.
