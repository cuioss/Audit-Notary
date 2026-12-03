envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:02:53Z

# Candidate lesson: conditional writes declared as write-replace (deliverable 5)

- Source signal: Q-Gate finding 2543cc, phase 3-outline, severity warning, resolution accepted
- Component: plan-marshall:phase-3-outline
- Files: web-e2e/tests/documents.spec.js, incidents.spec.js, samm.spec.js

## Observation

Deliverable 5 listed three Playwright specs as (write-replace), although its change-per-file text said a spec whose test never fails alone is not edited, and the outline's own hypothesis (load, not races) predicted none would be edited. Three expected-not-to-happen writes become plan-time closure gaps and a module_testing profile with no expected change. The measurement runs themselves need a verification step, not a write step.

## Outcome in this run

Operator accepted; TASK-6 edited a spec only when its test failed alone. Same class as finding 664ab0 (deliverable 2) in the same outline - a second occurrence within one plan.

## Possible rule

Discovery-gated edits belong in Files to survey; widen to Files expected to mutate only when the evidence names the file.
