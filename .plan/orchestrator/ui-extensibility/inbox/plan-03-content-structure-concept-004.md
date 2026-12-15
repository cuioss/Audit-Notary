envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:55:42Z

# `ci-verify` treats GitHub's transient `unknown` merge state as needing triage

## Observation

Right after a push, GitHub reports the pull request's merge state as `unknown` while it computes mergeability. `ci-verify` returned `needs_triage` (`ci_merge_state_unreadable`) once on that state. A re-run a little later was green with no change.

## Effect

One extra triage round for a state that resolves without any action.

## Suggested direction

`ci-verify` should re-read the merge state a few times, with a bounded wait, while it is `unknown`. It should report `ci_merge_state_unreadable` only when the state stays `unknown` past that wait.

## Source

plan-03-content-structure-concept, phase 6-finalize (ci-verify, PR #164).
