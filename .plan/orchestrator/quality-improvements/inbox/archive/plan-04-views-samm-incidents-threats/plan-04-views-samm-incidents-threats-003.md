envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:11:15Z

# Candidate lesson: each review loop-back re-ran simplify, the whole-tree pre-push gate and CI

Source signal: automatic-review (two review rounds on PR #98, each followed by a loop-back to 5-execute).

## Records (decision log, record-step lines)

Round 0 (first pass): finalize-step-simplify 22:10:51 (109988 tokens), pre-push-quality-gate 22:28:18, push 22:28:37, create-pr 22:29:41, ci-verify 22:36:54 (HEAD 8aac15a), automatic-review 22:39:59.
Loop-back 1 (22:44:48, TASK-15) -> 5-execute verify:quality-gate 09:41:27 (239 s), then again: simplify 09:43:37 (57156 tokens), pre-push-quality-gate 09:54:05, push, ci-verify 10:01:37 (HEAD 988b22a), automatic-review 10:04:17.
Loop-back 2 (10:07:36, TASK-16) -> 5-execute verify:quality-gate 10:21:28 (336 s) and 10:25:00 (188 s), then again: simplify 10:26:53 (45143 tokens), pre-push-quality-gate 10:37:50, push, ci-verify 10:45:35 (HEAD d339842), automatic-review 10:50:45.

The work log shows the pre-push gate of each round ran four to five Maven builds through the build server (e.g. 10:26:57 to 10:37:39 for round 2), right after the 5-execute final quality sweep had passed on the same HEAD ("Final quality sweep: pass (HEAD d339842 ...)", 10:25:02).

## Observation (cause per the dispatcher)

Per the dispatcher, `verdict_currency` classifies finalize steps that declare no `verdict_inputs` as invalidated on any HEAD change (fail-closed), so every head-dependent step re-fires on each loop-back. A fix commit of 3 to 6 files in `web-app/src/lib/views/samm` re-ran the whole-tree gate twice (5-execute sweep, then pre-push) plus simplify and CI.

## Possible rule (for the orchestrator to judge)

Declare `verdict_inputs` for the head-dependent finalize steps (at least simplify and pre-push-quality-gate), or let the pre-push gate reuse a passing 5-execute final quality sweep on the identical HEAD and tree, so a loop-back pays for one whole-tree build instead of two.
