envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:16:33Z

# Keep the per-return metrics accumulator in step with the dispatch-boundary rows

component=plan-marshall:manage-metrics
category=bug
confidence=high

## Context

For this plan the phase accumulators hold far less than the dispatch-boundary rows of the same phase: 5-execute 345,933 tokens in `work/metrics-accumulator-5-execute.toon` against 2,519,314 summed over its 9 boundary rows (7.3x), and 6-finalize 556,081 against 1,165,264 over 8 rows. `generate` hides the gap by taking the largest eligible measure, so `metrics.md` shows the boundary figure and the accumulator shortfall is visible only in a footnote.

## Root cause

`accumulate-agent-usage` and `record-dispatch-boundary` are two separate call sites after each return. The boundary row was written for every return; the accumulator was not (or was fed a smaller figure, for example an interim `<usage>` from a leaf that returned while waiting on its own background build and re-delivered later).

## Proposed action

Write both from one call: let `record-dispatch-boundary` also add its totals to the phase accumulator (or have the orchestrator workflow call one fused verb), and have `generate` emit a warning field when the accumulator is below the boundary sum by more than a set ratio, instead of only choosing the larger.

## Evidence

- aspect: plan_efficiency: Tokens reconciled note in metrics.md, 5-execute dispatch_boundary_total 2,519,314 > total_tokens 345,933; 6-finalize 1,165,264 > 556,081
- aspect: chat_history_analysis: envelope 4 returned an interim "waiting on its own background work" notification (320,232 tokens) and then its final report (322,905 tokens) for one dispatch
- aspect: execution-context-dispatch-audit: firing_comparison paired 0 boundary rows (all keyless), so the two ledgers cannot be reconciled per dispatch either
