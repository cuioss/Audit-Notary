envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:49Z

## Candidate lesson: table alternative omitted the target due date that the seal tooltip states

- Source: review-bot finding 37f9ad (coderabbit, PR #143, inline), resolution `fixed` by TASK-13 (commit c18519a)
- File: web-app/src/lib/views/samm/AssessmentSheet.svelte:330
- Signal: signal_automated_review_count (remediated in run)

### Observation

`practiceFigures` puts a dated target's due date into the seal tooltip, but the sheet's table alternative rendered only the
target value, so the table promised in doc/concepts/visual-design.adoc as the equivalent of the chart lacked a fact the chart
showed.

### Correction applied in-run

The due date is rendered beside a dated target in the table.

### Possible rule

When one shared function feeds both a chart's tooltip and its table alternative, a test asserts every field of the tooltip
also appears in the table (equivalence test, not only the seal-equals-table score).
