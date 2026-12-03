envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T17:04:05Z

# Record dispatch boundaries with the step key and the true termination cause

component=plan-marshall:plan-marshall
category=bug
confidence=high
source=plan-retrospective (logging_gap_analysis, execution_context_dispatch_audit, log_analysis)

## Context

The plan wrote 23 dispatch-boundary rows (1 in 4-plan, 6 in 5-execute, 16 in 6-finalize). All 23 are keyless (no `--step-id`) and all carry unmeasured context-load columns. Two 5-execute rows carry `termination_cause=error` (582,523 tokens) although the matching returns were `escalate_ask` operator prompts (the D1 per-part source question and the ConfigurationView no-gain question). Four 6-finalize rows carry `blocked_session_restart` for automatic-review `rate_window_await` returns, where no session restart happened. The dispatch audit reports channel confidence low (3 finalize-dispatcher DISPATCH lines against 18 completions) and 9 of 9 finalize steps as no_evidence; the execute firing comparison pairs 0 of 4 execution-log rows.

## Root cause

The orchestrator's `record-dispatch-boundary` calls omit the dispatch's step key and map return shapes to causes loosely: an `escalate_ask` return falls into `error`, and a rate-window await falls into the session-restart bucket.

## Proposed action

Forward `--step-id` on every `record-dispatch-boundary` call, map an `escalate_ask` return to `blocked_user_review` (never `error`), and give a rate-window await its own mapping (for example `blocked_user_review` or a dedicated cause) instead of `blocked_session_restart`. A test over the return-shape-to-cause table would keep the mapping honest.

## Evidence

- aspect: log_analysis - dispatch_boundaries 5-execute rows 21:43Z and 07:50Z `error`; 6-finalize rows 10:01Z, 10:46Z, 12:33Z, 15:38Z `blocked_session_restart`
- aspect: execution_context_dispatch_audit - keyless_boundary_rows 1/6/16, paired_firings 0, channel confidence low
- aspect: logging_gap_analysis - DISPATCH_TERMINATION_CAUSE gaps

Dedup note: not covered by inbox messages 001-006 of this plan.
