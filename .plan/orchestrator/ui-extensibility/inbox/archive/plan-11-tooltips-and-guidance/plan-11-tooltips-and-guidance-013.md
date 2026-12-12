envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:54Z

## Candidate lesson: tooltip placement effect tracked the anchor getter, not the element it returns

- Source: review-bot finding a83517 (coderabbit, PR #143, inline, third review round), resolution `fixed` by TASK-16 (commit ea90b58)
- File: web-app/src/lib/components/Tooltip.svelte:218
- Signal: signal_automated_review_count (remediated in run)

### Observation

SeriesChart passes a stable anchor getter. The placement effect only did `void anchor` (the getter reference) and called the
getter later in `tick().then(place)`, outside dependency tracking, so moving between chart points with identical tooltip text
inside the grace period kept the old position.

### Correction applied in-run

The anchor is resolved synchronously inside the effect before the measurement is scheduled; a regression test was added.

### Possible rule

In a Svelte 5 `$effect`, a value read only inside an async continuation is not a dependency; resolve getters synchronously in
the effect body. Third review round on the same component: Tooltip.svelte accumulated five review findings, a signal that
the component's interaction states were under-tested before the PR.
