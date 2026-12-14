envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:40:06Z

component=plan-marshall:automatic-review
category=bug
source_signal=plan_retrospective
source_record=automatic-review iteration 3 returned result_bearing_wait_backgrounded (plan-14-samm-model-in-german)

# Cap the leaf's wait-for-comments timeout below the host backgrounding limit

## Context

In finalize of plan-14-samm-model-in-german, automatic-review iteration 3 ran `ci pr wait-for-comments --pr-number 155 --timeout 180` (the 180 s `review_bot_buffer_seconds` default) inside a dispatched leaf with a Bash timeout of 300000 ms. The host moved the call to the background at 180 s, so the leaf never received the result and returned `error: result_bearing_wait_backgrounded`. A re-dispatch with `--timeout 90` and a 150 s Bash timeout ran in the foreground and finished.

## Root cause

The step derives the wait's `--timeout` from `review_bot_buffer_seconds` without capping it at the host's foreground limit for a dispatched leaf, and a longer Bash `timeout` parameter does not stop the host from backgrounding the call.

## Proposed action

Cap the `wait-for-comments` `--timeout` in the automatic-review leaf at the resolved per-call foreground ceiling minus a margin (resolved through the platform-runtime harness seam), and loop the bounded wait when the configured buffer is longer, instead of one long call.

## Evidence

- aspect: chat_history_analysis — iteration 3 error `result_bearing_wait_backgrounded`, background task left running; re-run at `--timeout 90` succeeded
- aspect: execution-context-dispatch-audit — automatic-review fired 3 times (firing_count 3) at finalize
