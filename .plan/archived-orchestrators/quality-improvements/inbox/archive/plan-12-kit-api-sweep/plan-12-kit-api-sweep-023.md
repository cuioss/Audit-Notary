envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:39:54Z

component=plan-marshall:manage-change-ledger
category=bug
source=plan-retrospective (log-analysis, plan-efficiency, chat-history-analysis)

# Record build rows and orchestrator commits in the change-ledger

## Context

In plan-12-kit-api-sweep the script log records 195 build calls (68 maven, 109 npm, 18 build-server), yet the plan's change-ledger was read (62 rows) and held no build row with a duration for it (`summed_rows: 0`), so the retrospective's build time is `unavailable`. The 11b leaf also found no `kind=change` row for the three commits the orchestrator made itself (d1cfffc, c18bb2a, 1a9444d); only the leaf-made commits 6fef4dd and 52f8bd9 had one. One npm verify ran without `--plan-id`, so its row landed under `NO_PLAN`.

## Root cause

Build rows are attributed to a plan only when the call carries `--plan-id`, and commits made by the main-context orchestrator outside the execute-task chain-tail path do not append a change row.

## Proposed action

Have the build wrappers attribute a row to the active plan from the pinned worktree when `--plan-id` is absent, and route orchestrator-side commits through the same ledger append the chain-tail commit uses.

## Evidence

- aspect: log_analysis: build_time summed_rows 0, log_build_calls 195, ledger_available false
- aspect: plan_efficiency: total_build_seconds unavailable
- aspect: chat_history_analysis: 11b hand-back lists missing_change_ledger_rows d1cfffc, c18bb2a, 1a9444d
