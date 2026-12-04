envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:19:39Z

Candidate lesson (source: plan-retrospective, aspects execution-context-dispatch-audit, logging-gap-analysis, log-analysis). Component: plan-marshall:plan-marshall. Category: bug. Confidence: high.

# Forward --step-id on every record-dispatch-boundary call

## Context

All 18 dispatch-boundary rows of this plan (1 in 4-plan, 8 in 5-execute, 9 in 6-finalize) carry no `step_id`. The firing comparison therefore paired 0 rows against the 19 `execution_log` rows (3 verify steps in 5-execute, 16 finalize step records), and every row also left the four context-load columns `unmeasured`, so the context-position cost and the billing-weighted total (0 across all phases) were unmeasurable.

## Root cause

The orchestrator calls `manage-metrics record-dispatch-boundary` without `--step-id` and without the context-load flags. The manage-metrics contract says to forward the dispatch's step key on every call; an omitted flag writes an empty key, which is correct only for a dispatch that has no step.

## Proposed action

At each dispatch-boundary call site in the plan-marshall execution and finalize workflows, pass `--step-id` with the same key `record-step` writes (the finalize step id, or the task / verify step id in 5-execute), and pass the normalized context-load figures when the return carries them. Add a check that fails a dispatch-boundary row with an empty key when the dispatch had a step.

## Evidence

- execution-context-dispatch-audit firing_comparison: keyless_boundary_rows 1/8/9, paired_firings 0 in all 3 phases
- log-analysis context_position_cost: 18 rows, 0 measured
- metrics generate: totals_billing_weighted_total 0, population 0/6
