envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T14:00:16Z

id=pending
component=plan-marshall:phase-6-finalize
category=improvement
created=2026-12-03
bundle=plan-marshall

# Record dispatch boundaries and token usage for finalize dispatches

## Context

Finalize was the most dispatch-heavy phase of this plan: three simplify firings, three pre-push gate and ci-verify firings, review-fix agents for PRs #82, #84 and #87, build-runner triage and lessons-capture. Yet the plan has no `work/metrics-dispatch-boundaries-6-finalize.toon`, every 6-finalize `execution_log` row reads `total_tokens=unmeasured`, and `metrics.md` shows 6-finalize tokens as `unknown`. The dispatch audit classifies all 9 terminal finalize steps as `no_evidence` and grades channel confidence `low` (3 finalize `[DISPATCH]` lines against 16 completions).

## Root cause

The finalize dispatcher does not call `record-dispatch-boundary` or forward the `<usage>` figures to `record-step` / `accumulate-agent-usage` after each dispatched step returns, and the review-fix agents for out-of-pipeline PRs are dispatched with no step key at all.

## Proposed action

After every finalize dispatch return, record one boundary row (with `--step-id`) and forward the reported tokens to `accumulate-agent-usage --phase 6-finalize` and to the step's `record-step` row, so the phase total and the per-step costs are measured.

## Evidence

- aspect: logging_gap_analysis - no 6-finalize boundary file; execution rows unmeasured
- aspect: execution_context_dispatch_audit - dispatch_coverage 0 dispatched / 0 inline / 9 no_evidence; firing_comparison 6-finalize not_evaluated
- aspect: plan_efficiency - 6-finalize tokens unknown, totals are a floor
