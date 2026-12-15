envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:21:24Z

## Context

Retrospective of plan-20-leftovers (component: plan-marshall:manage-metrics). The plan looped back once from 6-finalize to 5-execute (fix task TASK-9). Before the loop-back, 6-finalize had been waiting about 6 hours overnight in automatic-review for a CodeRabbit account-scope review quota. metrics.md then reports 5-execute with wall 9h11m and idle 8h15m (start 21:39:05, end 06:50:35, two closes), while 6-finalize shows worked 9m0s and no end time.

## Observation

When a phase is re-entered, its wall and idle time cover the whole span from the first start to the last end. That span includes the time the plan spent in the next phase, here the overnight review wait in 6-finalize. The cost lands on the wrong phase, and 6-finalize's own wait is not shown. A retrospective that reads the per-phase table blames execute for a finalize wait.

## Proposal

Category: bug. For a re-entered phase, sum the wall time per entry/close interval instead of taking first-start to last-end. The time between a close and the next re-entry belongs to the phase that was active then. Keep the phase-6 end time when the plan merges.
