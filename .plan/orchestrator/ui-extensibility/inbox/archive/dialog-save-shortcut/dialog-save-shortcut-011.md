envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:53:10Z

# Harness backgrounds Bash builds after about 180 s despite a 600000 ms timeout

Component: plan-marshall:platform-runtime (category bug, confidence high, source: plan-retrospective)

## Context

Five dispatched leaves of this plan (execute envelopes and automatic-review, twice) reported that the host moved a
synchronous Bash call to the background after about 180 s, although they passed the resolved ceiling (600000 ms for
builds, 240000 ms for `pr wait-for-comments`). The leaves then either re-attached through a bounded
`build_server wait` or handed the still-running job back to the orchestrator, which is why execute needed 8
dispatches. No result was lost, but the leaf contract "synchronous Bash is the wait" did not hold.

## Root cause

The `harness bash-timeout-ceiling` seam assumes the harness honours the passed timeout up to the ceiling; on this
Claude Code version the harness auto-backgrounds long calls well below it.

## Proposed action

Re-measure the effective synchronous ceiling on the Claude target and make the seam return it, so build calls are
bounded (for example a build-server submit plus a bounded wait under the real ceiling) instead of being backgrounded
by the host. Document the observed behaviour with its source.

## Evidence

- aspect: chat_history_analysis - leaves: "moved to the background by the host after about 180 s although I passed a 240000 ms Bash timeout"; "the harness moved it to the background after 180s even though the timeout was 600000ms"
- aspect: log_analysis - 5-execute dispatch boundaries: 7 verification_handback of 10
- aspect: plan_efficiency - 5-execute wall 5h58m with worked time unrecorded
