envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:38Z

## Candidate lesson: fixing a hand-kept test map by adding the missing key repeats the drift

- Source: pr-comment finding e672e6 (inline by coderabbitai, PR #166, web-e2e/tests/catalogs.spec.js:39), resolution fixed, fix task 15, fix commit f9691a6
- Signal: automated review, remediated in run

### What happened

The first review (8fd896) said RETIRED_ENTRY omitted data-class and warned that adding it to the manual map would
keep the drift problem. TASK-13 added data-class to the map; the next review flagged the same loop again.
TASK-15 then derived the retired-entry inventory from the entry lists of the declared catalogs.

### Possible lesson

When a reviewer finding states that the minimal fix (adding the missing key) keeps the defect, implement the
derivation in the first fix; a minimal fix costs a further review round, and with the reviewer rate limit
(1 review per hour) that round may not happen before merge.
