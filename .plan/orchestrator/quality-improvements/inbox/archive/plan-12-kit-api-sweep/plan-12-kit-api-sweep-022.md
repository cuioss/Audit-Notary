envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:39:52Z

component=plan-marshall:platform-runtime
category=bug
source=plan-retrospective (chat-history-analysis)

# Report the real foreground Bash ceiling, not 600000 ms, on this host

## Context

In plan-12-kit-api-sweep four separate leaves (envelope 2 quality gate with a 408000 ms timeout, TASK-8 quality gate, the 11b final sweep, and both automatic-review firings with a 240000 ms timeout on `pr wait-for-comments --timeout 180`) report that the host moved a synchronous Bash call to the background after about 180 s, despite the explicit timeout. The leaves recovered by reading the completion notice or the build server, but the result-bearing call left the synchronous path the workflows rely on.

## Root cause

The `harness bash-timeout-ceiling` seam resolves 600000 ms for the Claude target, while the effective foreground limit on this host was about 180 s; the workflows size their waits and their hand-back decisions on the resolved value.

## Proposed action

Re-measure the effective foreground ceiling on the Claude target and make the seam return it (or make long calls submit through the build server and long-poll in bounded steps under that ceiling), so a leaf never depends on a call the host backgrounds.

## Evidence

- aspect: chat_history_analysis: four hand-backs report a backgrounded call after about 180 s with explicit timeouts of 240000 to 408000 ms
