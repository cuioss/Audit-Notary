envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:02:45Z

# Candidate lesson: conditional write declared as write-replace (deliverable 2)

- Source signal: Q-Gate finding 664ab0, phase 3-outline, severity warning, resolution accepted
- Component: plan-marshall:phase-3-outline
- File: web-app/src/lib/views/threats/ThreatTable.svelte

## Observation

Deliverable 2 listed ThreatTable.svelte under Affected files as (write-replace), although its change-per-file text said the component changes only if the D1/D2 measurement names it as the cost. A declared write that is expected not to happen becomes a plan-time declared-set closure gap and an implementation profile with no expected work.

## Outcome in this run

Operator accepted. TASK-2 later closed with its only step skipped (ThreatTable.svelte unchanged).

## Possible rule

When a file is changed only conditionally on a measurement, declare it as a file to survey and widen it to the mutate list only once the measurement names it (the survey/mutate split deliverable 6 already used).
