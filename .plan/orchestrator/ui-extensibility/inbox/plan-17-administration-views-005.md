envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T09:33:37Z

## Candidate lesson: the scope-creep check fired again after the operator had approved the widening

Source: Q-Gate findings of phase 5-execute, plan-17-administration-views. Signal: Q-Gate (accepted findings a80f0e, a72b58).

### What happened

The operator approved widening the plan beyond its declared scope (TASK-13 mock, test and label work, then the fix tasks 14 to 19 from review). The declared footprint was not updated to match, so the phase-5 scope-creep check kept reporting the same residual set:

- a80f0e - 32 files outside the declared scope (threshold 5), raised at TASK-18, which itself only touched doc/specification/rest-api.adoc; accepted as the approved widening.
- a72b58 - 35 files outside the declared scope, raised at TASK-20, which touched five declared files; accepted as "the widening already accepted as a80f0e".

Both findings were triaged by hand and carried no new information. The residual set (web-mock scenarios and tests, web-app label keys and SchemaForm, web-e2e helpers, ADR-0005 and ADR-0008) was the same both times.

### Candidate rule

When the operator approves a scope widening, record the widened paths in the plan's declared footprint at that moment, so the scope-creep check measures only new drift. A repeat finding whose residual set is a subset of an already accepted one is a sign the declaration was not updated.

### Where it applies

Plans whose scope grows in execute (operator-approved tasks or review fix tasks); the phase-5 scope_creep_check and the plan's declared footprint.
