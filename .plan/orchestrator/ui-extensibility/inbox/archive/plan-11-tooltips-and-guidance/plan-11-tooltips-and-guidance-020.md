envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:15:05Z

## Candidate lesson: details of the five script-failure clusters lessons-capture could not read

- Source: plan-retrospective (aspect script-failure-analysis), follow-up to lessons-capture inbox message 16
- Component: plan-marshall (several scripts, see below)
- Category: anti-pattern
- Confidence: high

### Context

lessons-capture listed five failing notations without detail because it could not read the work log. The
`script-failure-analysis` aspect read `script-execution.log` directly (12 failures, 9 unique):

- `plan-marshall:build-npm:npm resolve-test-scope` -- argparse rejection, exit 2 (2026-12-11T13:58:47Z)
- `plan-marshall:manage-status:manage-status step-status` -- argparse rejection, exit 2 (2026-12-11T19:37:09Z)
- `plan-marshall:manage-execution-manifest:manage-execution-manifest record-step` -- argparse rejection, a required flag
  missing, exit 2 (2026-12-11T19:51:09Z)
- `plan-marshall:manage-status:manage-status transition` -- script-internal error, exit 1 (2026-12-12T15:03:51Z)
- `plan-marshall:plan-orchestrator:orchestrator inbox` -- argparse rejection, exit 2 (2026-12-12T15:05:00Z)
- `plan-marshall:manage-build-server:build_server` -- invalid notation: the third part must be the script name
  (`manage_build_server`), not a subcommand; the retry then passed `build_server` as a verb and was rejected (2026-12-12T15:25)

### Root cause

Mostly invented or misplaced verbs and flags at call sites (the "never invent script subcommands" class); one is an
internal error in `manage-status transition` that needs its own look.

### Proposed action

Check each call site's invocation against the script's canonical block. Look at the `manage-status transition` exit 1 at
2026-12-12T15:03:51Z, which coincides with the third loop-back re-entry auto-override (decision 39c8ab).

### Evidence

- script-failure-analysis: total_failures 12, unique_failures 9, stderr excerpts per cluster
