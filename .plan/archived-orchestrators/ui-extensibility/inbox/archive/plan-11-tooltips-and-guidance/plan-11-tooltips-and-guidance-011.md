envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:51Z

## Candidate lesson: focus-follow tooltip missed a holder that was already keyboard-focused when it attached

- Source: review-bot finding 9e1056 (coderabbit, PR #143, inline, second review round), resolution `fixed` by TASK-15 (commit e1d00bd)
- File: web-app/src/lib/components/Tooltip.svelte:180
- Signal: signal_automated_review_count (remediated in run)

### Observation

The fix for f77c57 attached focus listeners to the holder (row link). When a list refresh inserted the ScoreMeter into an
already keyboard-focused keyed row (ScopeListColumn, SammView refresh), the listeners missed the existing focus and the
tooltip stayed hidden until the user refocused the row.

### Correction applied in-run

The focus-follow attachment initialises its state from the holder's current keyboard focus and keeps the listeners for
later changes.

### Possible rule

Event-driven state initialises from the current DOM state at attach time; the remediation of one review finding introduced
this second one, so a fix for a review finding gets the same edge-case test discipline as the original change.
