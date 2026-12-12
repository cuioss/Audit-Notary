envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:14:59Z

## Candidate lesson: keep result-bearing waits under the host's ~180 s foreground limit

- Source: plan-retrospective (aspects chat-history-analysis, log-analysis, status halts)
- Component: plan-marshall:automatic-review (also plan-marshall:platform-runtime bash-timeout seam)
- Category: bug
- Confidence: high

### Context

Two automatic-review firings on PR #143 ended with `result_bearing_wait_backgrounded`. The leaf issued
`ci pr wait-for-comments --timeout 180` with an explicit Bash timeout of 240000 ms, inside the 600 s ceiling, and the host
still moved the call to the background after 180 s. The step was recorded as a halt (`automatic-review: failed`). The same
host also backgrounded the 5-execute `verify:quality-gate` and `verify:coverage` builds after 180 s.

### Root cause

The host's foreground limit for a single Bash call is about 180 s in this environment, lower than the timeout the
platform-runtime seam resolves (600 s). `review_bot_buffer_seconds: 180` plus the 60 s margin can never stay in the
foreground.

### Proposed action

Make the wait slices fit the observed limit: split `wait-for-comments` into bounded re-issued calls (as `bot_completion
--wait-seconds 100` already does), or cap a single result-bearing call below 180 s. Record the observed foreground limit in
the bash-timeout seam rather than relying on the 600 s ceiling. The operator lowered the buffer to 120 s for this plan only
(decision 37feb6); check that the 180 s default was not left changed.

### Evidence

- chat-history: leaf report "The host moved the call to the background after 180 s anyway" (task bxi4p1lw0)
- status.json halts: automatic-review failed, reason "result-bearing wait-for-comments was backgrounded by the host after 180s"
- decision.log 37feb6: buffer lowered 180 -> 120 for this plan; firing with --timeout 100 then succeeded
- execute leaf: "The host moved two builds (quality-gate and coverage) to the background after 180s"
