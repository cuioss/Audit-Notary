envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:42:04Z

# Candidate lesson: script failure on workflow-integration-git git-workflow (detail not extracted)

Source: script-failure cluster, notation `plan-marshall:workflow-integration-git:git-workflow`, marker class
`[ERROR] ... script_failure` (signal-scan: 12 script_failure lines across 6 notations, 0 `[FAILED]`, 0 no-progress
reclassifications).

## Detail

The failing call's detail line was not extracted: the plan work log is 2357 entries (378 KB) and this step could read
only its first 600 entries within its budget, where no git-workflow failure appears. The record is in the plan's work
log as an `[ERROR] (plan-marshall:execute-script:...) script_failure notation=plan-marshall:workflow-integration-git:git-workflow`
line after 2026-11-30, most likely in the commit, push or finalize steps.

## Candidate rule

Not classified here. The orchestrator-side pickup should read that log line for the failure_kind and the rejected
argument before judging it.
