envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:39Z

## Candidate lesson: Escape reached the dialog before the tooltip could consume it

- Source: review-bot finding cf9e97 (coderabbit, PR #143, inline), resolution `fixed` by TASK-11 (commit c18519a)
- File: web-app/src/lib/components/Tooltip.svelte:178
- Signal: signal_automated_review_count (remediated in run)

### Observation

With the dialog's close IconButton focused, its tooltip was open; Escape reached the Dialog handler before the tooltip's
window listener, so an unchanged dialog closed (or a changed one asked to discard) instead of only dismissing the tooltip.

### Correction applied in-run

The tooltip handles Escape in the capture phase and cancels the event when it dismisses; normal dialog Escape is kept when
no tooltip is shown.

### Possible rule

An overlay nested inside another Escape-handling surface consumes Escape in the capture phase and stops it only when it
actually dismissed something; a test covers a tooltip inside a dialog.
