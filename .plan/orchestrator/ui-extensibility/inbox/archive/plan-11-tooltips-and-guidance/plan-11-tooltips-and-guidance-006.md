envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:36Z

## Candidate lesson: coincident chart points hid all but the last series from the tooltip

- Source: review-bot finding 7e4600 (coderabbit, PR #143, inline), resolution `fixed` by TASK-12 (commit c18519a)
- File: web-app/src/lib/components/SeriesChart.svelte:263
- Signal: signal_automated_review_count (remediated in run)

### Observation

When two business functions have the same score for an assessment, their hit circles overlap and the later circle receives
all pointer events, so the earlier series could not show its tooltip (input from SammTrendView).

### Correction applied in-run

One tooltip lists every series at the pointed position.

### Possible rule

Per-point hit targets in a multi-series chart must handle coincident points; the tooltip is keyed on the position, and a
test covers equal values across series.
