envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:52:44Z

## Candidate lesson: Stop the host backgrounding result-bearing Bash calls at 180s

Source: plan-retrospective (aspects chat-history-analysis, logging-gap-analysis, log-analysis).
Component: plan-marshall:platform-runtime (harness bash-timeout-ceiling seam). Category: bug. Confidence: high.

## Context

In three dispatches of this plan the host moved a synchronous Bash call to the background after about 180 s,
although the call carried an explicit timeout above that: the automatic-review settle wait (`pr wait-for-comments
--timeout 180`, Bash timeout 240000 ms), the execute-exit quality-gate and coverage builds, and the TASK-7 Maven
build. The automatic-review dispatch returned `error: result_bearing_wait_backgrounded` and its 228,065 tokens
bought nothing (the phase's whole `error_total_tokens`); later iterations worked only after dropping every wait to
60 s.

## Root cause

The effective per-call ceiling on this host is lower than the 600000 ms the seam resolves for the Claude target,
so callers size waits and build timeouts against a ceiling that does not hold.

## Proposed action

Measure or configure the real backgrounding threshold and have `harness bash-timeout-ceiling` return it; size
result-bearing waits (review-bot settle, build-server wait) as ceiling minus margin from that value, and route
builds that cannot fit through the orchestrator-tier await path instead of a leaf's foreground call.

## Evidence

- logging-gap-analysis: 6-finalize `error_total_tokens` 228065 on the backgrounded automatic-review wait
- chat-history-analysis: execute reports "builds ran past 180 s, so the shell moved them to the background"
