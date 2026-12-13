envelope_version=1
sender_type=plan
sender_id=plan-03-views-documents-directory
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T13:53:27Z

component=plan-marshall:plan-marshall
category=improvement
title=Pass --step-id and the worked duration on every record-dispatch-boundary call
confidence=high

# Pass --step-id and the worked duration on every record-dispatch-boundary call

## Context

In plan-03-views-documents-directory all 17 dispatch-boundary rows (4-plan, 5-execute, 6-finalize) were written without --step-id and without context-load columns. The execution-context dispatch audit paired 0 of 30 execution-log rows, and 23 of 30 record-step rows carry unmeasured tokens. The 5-execute row reports 5m6s worked time while its 8 boundary rows sum to about 3h01m of duration_ms, so the plan-efficiency per-task ratio is only a floor.

## Root cause

The orchestrator's record-dispatch-boundary calls omit the step key, and the execute phase's worked duration is not accumulated from the dispatch returns, so the two row ledgers cannot be joined and the phase aggregate under-counts execute.

## Proposed action

At every phase dispatch return in plan-marshall/workflow (execution.md and the finalize dispatcher), forward --step-id with the dispatch's step key and accumulate --duration-ms into the phase accumulator; add a reconcile-ledgers check that flags a phase whose worked figure is below its boundary duration sum.

## Evidence

- aspect: execution_context_dispatch_audit - firing_comparison keyless_boundary_rows 1/8/8, paired_firings 0
- aspect: logging_gap_analysis - context-load unmeasured on 17/17 rows
- aspect: plan_efficiency - 5-execute worked 5m6s vs about 3h dispatch time; tokens reconciled to the boundary sum 1.63M over row total 357K
