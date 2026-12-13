envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:08:17Z

# Let the orchestrator re-attach to a queued build-server job without a leaf round-trip

## Context

In plan-09-slow-tests-under-load six of the eleven 5-execute dispatches ended in verification_handback. In most of them the leaf had submitted a short, per-task build (a filtered Vitest run of one to seven files, 7 to 18 s of test time) to the build server, the job was still queued when the leaf's 300 s bounded wait ran out, and the leaf handed the job id back. The orchestrator then waited on the job and resumed the leaf, which re-read its context each time. 5-execute took 10h9m wall for 3m41s worked, and the resumed agent's usage climbed to 672K tokens.

## Root cause

The build server's queue was long on a shared machine, and the only exit from a queued job inside a leaf is a hand-back, so a queue delay costs a full dispatch round-trip rather than a longer wait.

## Proposed action

Give the orchestrator a documented re-attach path that waits on the returned job id and feeds the result into the next step without resuming the leaf when the leaf's remaining work is only "close the step on green". Alternatively, let a per-task build whose queue position is known wait for a longer bounded time inside the leaf before handing back. Record the queue time separately from the run time in the work log so the cost of the queue is visible.

## Evidence

- aspect: logging-gap-analysis — 5-execute termination causes: 6 verification_handback of 11 rows
- aspect: chat-history-analysis — hand-backs cite jobs 542725f9, 7932ff6d, f437d869 and ce36bca1 "still queued after 300 s"
- aspect: plan-efficiency — 5-execute wall 36,570 s against 222 s worked; idle 10h5m
- aspect: llm-to-script-opportunities — re-attach verb candidate, repetition count 6
