envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:15:02Z

## Candidate lesson: record a dispatch-boundary row for loop-back execute work and failed finalize firings

- Source: plan-retrospective (aspects logging-gap-analysis, execution-context-dispatch-audit, log-analysis)
- Component: plan-marshall:plan-marshall (execution and finalize dispatch workflow), plan-marshall:manage-metrics
- Category: bug
- Confidence: high

### Context

The dispatch-boundary record of this plan holds 17 rows. The last 5-execute row is 2026-12-11T16:41, so the three
finalize loop-backs into 5-execute (2026-12-11T17:42 and 19:53, 2026-12-12T14:36) that ran fix tasks TASK-10..16 left no
row. The two automatic-review firings that failed (2026-12-12T12:39 and 12:43) were recorded by `record-step` as
`outcome=error` (the first with 253563 tokens) but wrote no `error`-cause boundary row, so `error_total_tokens` reads 0.
All 17 rows carry no `step_id` and all four context-load columns are unmeasured; `firing_comparison` pairs 1 of 56
execution-log rows.

### Root cause

The boundary record is written only on the main dispatch paths; the loop-back execute path and the failed-firing path do
not call `record-dispatch-boundary`, and no caller forwards `--step-id`.

### Proposed action

Call `record-dispatch-boundary` (with `--step-id`) after every phase dispatch return, including loop-back execute
re-entries and failed finalize firings (cause `error`), so wasted and retryable spend is attributable.

### Evidence

- logging-gap-analysis: 3 unrecorded execute re-entries, 2 failed firings without an error row
- execution-context-dispatch-audit: keyless_boundary_rows 6/6 (5-execute), 7/10 (6-finalize); paired_firings 1
- log-analysis: context_position_cost measured_rows 0 of 17
