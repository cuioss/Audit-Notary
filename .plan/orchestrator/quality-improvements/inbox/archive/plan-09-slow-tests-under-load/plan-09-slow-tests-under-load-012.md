envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:08:05Z

# Count a resumed agent's dispatch-boundary rows once, not summed

## Context

In plan-09-slow-tests-under-load the 5-execute phase recorded 11 dispatch-boundary rows. Nine of them belong to one execute agent (ac562ed98eb52ea78) that was resumed again and again, and their total_tokens rise steadily (185,655 → 269,499 → 369,187 → 387,028 → 413,349 → 503,038 → 619,563 → 667,274 → 672,025): each row is the agent's cumulative usage so far, not the spend of that dispatch. `manage-metrics generate` summed the rows into dispatch_boundary_total = 4,457,424 and, because the largest eligible measure wins, used it for the 5-execute row instead of total_tokens = 672,025. The plan total became 6.85M tokens, and three plan-efficiency budget warnings fired on that figure.

## Root cause

record-dispatch-boundary stores the usage the harness reports for the returning agent, which is cumulative across resumes of the same agent id, and the reconciliation treats every row as an independent dispatch.

## Proposed action

Key dispatch-boundary rows on the agent id when it is known, and for a run of rows with one agent id count only the increase over the previous row (or only the last row). Until then, mark the dispatch_boundary_total as over-covering when rows of one agent rise monotonically, so it cannot win the reconciliation maximum. The non-cumulative read for this plan is about 1.04M (672,025 + 182,057 + 188,749).

## Evidence

- aspect: log-analysis — dispatch_boundaries.5-execute rows 1-9 rise monotonically from 185,655 to 672,025
- aspect: plan-efficiency — metrics.md: "5-execute → dispatch_boundary_total 4,457,424 (> total_tokens 672,025)"; tokens_per_file_modified 311K, max_phase_token_share 0.65 and tokens_per_deliverable 1.14M all computed on the inflated total
- aspect: chat-history-analysis — the hand-backs come from one agent id resumed with SendMessage after each operator answer and each build hand-back
