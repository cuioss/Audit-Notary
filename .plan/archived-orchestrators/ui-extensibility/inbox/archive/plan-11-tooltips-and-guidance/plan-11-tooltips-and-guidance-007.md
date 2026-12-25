envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:38Z

## Candidate lesson: tooltip clamp could not keep a tooltip taller than the window inside it

- Source: review-bot finding 1b5573 (coderabbit, PR #143, inline), resolution `fixed` by TASK-11 (commit c18519a)
- File: web-app/src/lib/components/Tooltip.svelte:43
- Signal: signal_automated_review_count (remediated in run)

### Observation

The vertical position clamp assumed the tooltip fits in `viewport.height - 16`; the CSS limited width but not height, so a
multi-line practice tooltip in a short or zoomed window extended past the viewport.

### Correction applied in-run

A viewport-based height limit with internal scrolling, applied before the measurement.

### Possible rule

A positioned overlay limits both dimensions to the viewport before clamping its position. (Follow-up finding 172535 shows
the scrolling property itself needs a Baseline-widely-available fallback.)
