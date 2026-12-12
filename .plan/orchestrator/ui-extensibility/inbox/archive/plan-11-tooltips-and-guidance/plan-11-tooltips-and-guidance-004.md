envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:34Z

## Candidate lesson: seal kept one dismissal value, so dismissing a second practice revived the first

- Source: review-bot finding 601be0 (coderabbit, PR #143, inline), resolution `fixed` by TASK-10 (commit c18519a)
- File: web-app/src/lib/components/MaturitySeal.svelte:254
- Signal: signal_automated_review_count (remediated in run)

### Observation

With focus on practice A, dismiss A, hover practice B, dismiss B: the single dismissal value was replaced by B, so when B's
grace expired the tooltip of A reappeared without renewed interest in A.

### Correction applied in-run

A dismissal per practice, cleared when that practice receives renewed interest.

### Possible rule

Tooltip dismissal state on a multi-target component is keyed per target, not held as one value; tests cover dismiss A then
dismiss B.
