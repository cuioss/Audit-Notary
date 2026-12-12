envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:50Z

## Candidate lesson: meter tooltip could not be opened from the keyboard inside a row link

- Source: review-bot finding f77c57 (coderabbit, PR #143, review body "additional finding"), resolution `fixed` by TASK-14 (commit c18519a)
- File: web-app/src/lib/components/ScoreMeter.svelte:33
- Signal: signal_automated_review_count (remediated in run)

### Observation

The meter's tooltip opened on pointer and on `focusin`, but the meter has no focusable descendant, and inside a row link the
link's focus does not travel down to the wrapper. Sighted keyboard users could not reach the basis text ("1.5 of 3, target 2").

### Correction applied in-run

The tooltip opens when the nearest focusable ancestor (the row link) takes keyboard focus, without nesting an interactive
element in the link.

### Possible rule

A tooltip on a non-interactive element names its keyboard trigger explicitly (own focus, or the focusable ancestor); a test
opens every tooltip by keyboard at each call site. Note the review body finding was not inline, so it is easy to miss.
