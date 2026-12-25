envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:53:21Z

# Record 5-execute agent usage per dispatch so the phase row is not a 6x floor

Component: plan-marshall:phase-5-execute (category bug, confidence high, source: plan-retrospective)

## Context

The 5-execute metrics row records total_tokens 366857, while its own ten dispatch-boundary rows sum to 2253213, so
`generate` had to reconcile the row to the boundary total. The plan directory holds no
`work/metrics-accumulator-5-execute.toon`, the row carries no worked duration, and its 5h58m wall span (three closes,
the phase was re-entered after the e2e loop-back) is therefore rendered entirely as idle. The 1-init row is
`unknown` as well.

## Root cause

After each execute dispatch returned, the orchestrator recorded the dispatch boundary but did not call
`manage-metrics accumulate-agent-usage --phase 5-execute`; only the leaf's own metrics capture at the phase
transition (133868 tokens) reached the row.

## Proposed action

Make the execute dispatch loop call `accumulate-agent-usage` with the same figures it passes to
`record-dispatch-boundary`, in one step, so the phase row and the boundary ledger agree and the worked time is kept.

## Evidence

- aspect: plan_efficiency - 5-execute total_tokens 366857 vs dispatch_boundary_total 2253213; worked unrecorded
- aspect: log_analysis - dispatch_boundaries 5-execute: 10 rows with total_tokens, tool_uses and duration_ms
- metrics.md - "Tokens reconciled ... 5-execute -> dispatch_boundary_total 2,253,213 (> total_tokens 366,857)"
