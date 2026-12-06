envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T22:30:00Z

# Candidate lesson: pass --step-id on every record-dispatch-boundary call

**Source signal:** plan-retrospective of plan-13-screenshot-critique (aspects: execution-context dispatch audit, log analysis, logging gaps).
**Component (suggested):** plan-marshall:plan-marshall (orchestrator dispatch sites) and plan-marshall:phase-6-finalize (finalize dispatcher).
**Category:** bug. **Confidence:** high.
**Not a duplicate of:** 005-010.

## Context

The plan recorded 10 dispatch-boundary rows (1 in 4-plan, 3 in 5-execute, 6 in 6-finalize). None carries a step key,
and all four context-load columns (input, output, cache_read, cache_creation) are `unmeasured` on every row. The
execution log on the other side has 14 rows with step ids. The retrospective could therefore pair no firing in any
phase (paired_firings 0 of 3 phases), could not compute the context-position cost, and rated the dispatch channel's
confidence low.

## Root cause

The callers of `manage-metrics record-dispatch-boundary` omit `--step-id` (and the four context-load flags), although
the verb documents that the key should be forwarded on every call so the reconciliation joins on it instead of a time
window.

## Proposed action

Forward `--step-id` (the same key `record-step` writes) from every dispatch site that calls
`record-dispatch-boundary`, and the four context-load figures when the return carries them. A cheap guard: have the
verb warn when a 6-finalize row is written without a step key, since every finalize dispatch has one.

## Evidence

- check-dispatch-audit firing_comparison: keyless_boundary_rows 1/3/6 in 4-plan/5-execute/6-finalize; paired_firings
  0; 6-finalize unpaired_execution 13.
- analyze-logs dispatch_boundaries: unmeasured_columns lists all four context-load columns on all 10 rows;
  context_position_cost measured_rows 0 of 10.
- channel_completeness: confidence low (ratio 0.429).
