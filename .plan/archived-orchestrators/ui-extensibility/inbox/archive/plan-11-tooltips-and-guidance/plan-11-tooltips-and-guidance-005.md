envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:35Z

## Candidate lesson: hub tooltip described the overall score while the hub showed a focused practice's score

- Source: review-bot finding 3aa5ba (coderabbit, PR #143, inline), resolution `fixed` by TASK-10 (commit c18519a)
- File: web-app/src/lib/components/MaturitySeal.svelte:359
- Signal: signal_automated_review_count (remediated in run)

### Observation

With keyboard focus kept on a practice and the pointer on the hub, the hub displayed that practice's score while its
tooltip described the overall score: the tooltip text and the visible figure disagreed.

### Correction applied in-run

The hub shows the overall figure while the pointer is on it.

### Possible rule

A tooltip's text is derived from the same state that selects the visible figure; when pointer and keyboard focus select
different subjects, the test suite covers the combined state.
