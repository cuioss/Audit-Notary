envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:47:41Z

## Candidate lesson: outline stated a wrong occurrence count for a change site

Source: Q-Gate finding da40d1 (3-outline, triage, info, resolved accepted).
Component: web-e2e/tests/access.spec.js (solution outline, deliverable 3).

The outline's change note said access.spec.js holds "five reads" of `getByTestId('user-name')`; the file
held four (lines 38, 128, 303, 329; `architecture search` match_count 4). Accepted as info only: TASK-5
read the file itself and its success criterion ("no spec reads user-name any more") was unaffected.

Observation: an occurrence count written into an outline from memory can drift from the file. Possible
corrective: take counts in an outline from the `architecture search --content` match_count, or state the
criterion (none left) without a count.
