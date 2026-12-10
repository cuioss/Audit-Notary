envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:29:48Z

# Candidate lesson: Record usage and a dispatch boundary after every execute and finalize leaf return

- Source: plan-retrospective (asciidoc-preview-tables), aspects plan_efficiency, logging_gap_analysis, log_analysis
- Component: `plan-marshall:plan-marshall`
- Category: improvement
- Confidence: high

## Context

The metrics for this plan are a floor in three places. 5-execute has no `metrics-accumulator-5-execute.toon`, so its
row carries no worked time or tool uses and `total_tokens` 337,412 while its 8 dispatch-boundary rows sum to
1,597,474. 6-finalize has exactly 1 dispatch-boundary row although the session shows at least 7 finalize leaf returns
(simplify twice, automatic-review three times, triage, lessons-capture). Billing (cost) is empty on every phase.

## Root cause

The orchestrator does not call `manage-metrics accumulate-agent-usage` and `record-dispatch-boundary` after every leaf
return in 5-execute and 6-finalize; some returns (notably the resumed fix-task envelopes and most finalize steps) were
never recorded.

## Proposed action

Make the post-return bookkeeping in the execute and finalize dispatch loops one mandatory call pair (or one fused
verb) that runs on every leaf return, including hand-backs and re-entries after a session resume.

## Evidence

- plan_efficiency: tokens reconciled from dispatch_boundary_total 1,597,474 over total_tokens 337,412 for 5-execute; worked time measured on 4 of 6 phases
- logging_gap_analysis: 6-finalize boundary ledger 1 row vs at least 7 finalize leaf returns
- log_analysis: context_position_cost measured_rows 0 of 10 (all context-load columns unmeasured)
