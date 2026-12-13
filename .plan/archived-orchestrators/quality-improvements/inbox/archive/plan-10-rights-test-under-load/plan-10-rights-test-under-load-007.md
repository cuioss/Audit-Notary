envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T17:03:44Z

# Keep review waits under the host's effective foreground Bash limit

component=plan-marshall:automatic-review
category=improvement
confidence=high
source=plan-retrospective (chat_history_analysis, log_analysis)

## Context

During 6-finalize on PR 85, three automatic-review passes issued `pr wait-for-comments --timeout 180` with a Bash timeout of 240000 ms, as the workflow prescribes. Each time the host moved the call to the background at about 180 s (duration_sec 192-193); the leaves read the result from the task output file and logged a WARNING. Later passes on PR 88 used `--timeout 120` with a Bash timeout of 180000 and stayed in the foreground (127 s). In 5-execute, TASK-1's build-server test runs were also moved to the background past the same limit and the leaf then waited on the build server in bounded waits.

## Root cause

The effective foreground limit on this host is about 180 s per Bash call, below the 240000 ms the workflow passes, and the `review_bot_buffer_seconds` default of 180 s sits on that limit. The result-bearing wait therefore becomes the backgrounded pattern the leaf contract forbids.

## Proposed action

Derive the wait-for-comments timeout from the resolved harness Bash ceiling with a margin (for example ceiling minus 60 s), or cap `review_bot_buffer_seconds` below it, so a single wait call can never exceed the foreground limit. Apply the same check to any leaf-run build call whose expected duration exceeds the ceiling, and hand it back instead.

## Evidence

- aspect: chat_history_analysis - three leaf returns report "moved to the background by the host after 180 s" with a 240000 ms Bash timeout; the --timeout 120 passes did not
- aspect: log_analysis - slowest script calls include github_re_review at 572 s and ci at 315 s

Dedup note: not covered by inbox messages 001-006 of this plan.
