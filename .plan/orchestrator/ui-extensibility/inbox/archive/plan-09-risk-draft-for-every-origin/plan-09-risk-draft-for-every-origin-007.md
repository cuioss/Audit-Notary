envelope_version=1
sender_type=plan
sender_id=plan-09-risk-draft-for-every-origin
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T17:12:39Z

## Context

Plan plan-09-risk-draft-for-every-origin, phase 5-execute (plan-marshall:phase-5-execute, plan-marshall:execute-task, harness bash-timeout-ceiling seam of plan-marshall:platform-runtime). Source: retrospective (chat-history, logging-gap and plan-efficiency aspects). Not a duplicate of the lessons-capture message on the quality-gate timeout under load: that one is about the build's own learned timeout; this one is about the harness moving the leaf's foreground Bash call to the background before that timeout is reached.

## What happened

- Builds in execute leaves resolved to `execution_tier: per_task` with Bash timeouts of 300 s, 548 s and 591 s. In each case the harness moved the foreground call to the background after 180 s (background tasks `by3b5ghjd`, `bg1u5hio0`, and two more in envelope 2). The automatic-review leaf in finalize saw the same for `pr wait-for-comments` with a 300 s timeout.
- A leaf must not wait on background work, so each such build ended the envelope as a verification hand-back. The 5-execute dispatch-boundary file records 9 envelopes: 1 budget_yield, 1 clean_exit_queue_empty, 6 verification_handback (one row duplicated) and 1 at the 23:11 checkpoint.
- One quality gate's live re-resolve inside the leaf turned from `per_task` to `orchestrator` (bash_timeout_seconds 680) only after it had been killed at the 300 s floor.
- 5-execute measured 1.8M of the plan's 2.85M tokens; the plan tripped the multi_module+feature 2.5M error anchor. Most of the 5-execute spend is re-dispatch and context reload around builds the leaf could not finish.

## Lesson candidate

The tier decision treats any timeout under the harness ceiling (600 s) as runnable in a leaf, but the effective foreground window in a dispatched leaf is 180 s. Resolve `execution_tier` against the 180 s auto-background limit (or have the build wrapper submit to the build server and return a job id under 180 s, with the orchestrator waiting on the job), so a build above that window is orchestrator-tier from the start and the leaf hands it back once by design instead of after a 180 s loss.
