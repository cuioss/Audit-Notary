envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:06:55Z

component=plan-marshall:automatic-review
category=bug
confidence=high
source=plan-retrospective (chat-history-analysis, execution-context-dispatch-audit)

# Cap the settle-wait --timeout below the host foreground limit in automatic-review

## Context

The first automatic-review dispatch on PR #166 issued `pr wait-for-comments --timeout 180` (the `review_bot_buffer_seconds` default) with a 240000 ms Bash timeout. The host moved the call to the background at 180 s anyway. The leaf returned `error: result_bearing_call_backgrounded` with the step unmarked, so finalize had to re-dispatch. The re-dispatch and both later passes used `--timeout 60` with a 120000 ms Bash timeout and stayed in the foreground.

## Root cause

The workflow derives the settle timeout from `review_bot_buffer_seconds` without first resolving the host's effective foreground limit. A 180 s wait does not survive on this host even under a larger Bash timeout.

## Proposed action

Resolve `harness bash-timeout-ceiling` (or a measured foreground limit) before the settle wait. Clamp `--timeout` to that limit minus the margin, and loop short waits up to `review_bot_buffer_seconds` instead of issuing one long wait.

## Evidence

- aspect: chat_history_analysis: "The host moved it to background task bgm49ddrf at 180 s anyway"
- later passes: "pr wait-for-comments ran with --timeout 60 and a 120000 ms Bash timeout ... It was not backgrounded"
