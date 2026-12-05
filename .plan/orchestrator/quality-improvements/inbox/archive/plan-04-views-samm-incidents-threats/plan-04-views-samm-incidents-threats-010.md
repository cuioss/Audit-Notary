envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:16:45Z

# Stop leaf build calls from being moved to the background at the 180s harness limit

component=plan-marshall:execute-task
category=bug
confidence=medium

## Context

In three execute envelopes of this plan the leaf's build call ran past about 180 seconds and the harness moved it to the background. Envelope 3 handed back "Step 10b compile is unconfirmed ... moved to the background before it finished, and I did not wait on it" (job bxotgsokm). Envelope 4 reported "Two calls went past the harness's 180s limit and were moved to the background" and re-attached with `build_server wait`; its first return was an interim "waiting on its own background work" notification. Envelope 5 handed back with a web-app test job still `running` after 300 s.

## Root cause

The leaf contract requires a synchronous Bash call with an explicit timeout (600000 ms on Claude), but the build calls were issued without it, or the build-server client's own bounded wait returned `running` first. Either way the result arrives after the leaf decided what to report, so a compile check was skipped and the orchestrator had to re-run it.

## Proposed action

In execute-task's verification step, state the timeout the leaf must pass on every build call (read from the resolved command's `bash_timeout_seconds`, never the default), and when the build-server client returns `running`, make the leaf block on `build_server wait` before closing the step rather than handing back an unconfirmed result. Add a retrospective check that counts "moved to the background" hand-backs.

## Evidence

- aspect: chat_history_analysis: envelopes 3, 4 and 5 hand-backs (D4 compile unconfirmed, two calls backgrounded, job 0e8090a3... still running)
- aspect: log_analysis: build-maven max call 1,270,470 ms and 177 calls at or over the 30 s ceiling; build-server queue waits up to 6 minutes
- aspect: plan_efficiency: 5-execute idle 18h16m of an 18h43m wall span while builds were handed back
