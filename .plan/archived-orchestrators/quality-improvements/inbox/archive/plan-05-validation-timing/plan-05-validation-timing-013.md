envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:18:39Z

Candidate lesson (source: plan-retrospective, aspects chat-history, request-result-alignment, decision log). Component: plan-marshall:phase-3-outline. Category: improvement. Confidence: high.

# Before changing when a shared component reports state, list who gates on that report

## Context

The plan changed when `SchemaForm` shows a browser error (after the field is left). `RecipeWizardSheet` disables its Next button from the error count it receives through `SchemaForm`'s `onchange`. Leaving a field reported no change, so Next stayed enabled after an invalid input and `views/threats/wizard.test.ts:420` failed. This surfaced only in 5-execute as an escalation; the operator chose a forms-kit fix (TASK-9: `leave()` now calls `onchange` with the unchanged value), and the orchestrator added an acceptance condition "passes without being edited" that the TASK-9 leaf showed to be impossible (the test never leaves the field), so it was dropped and the test was edited under TASK-5.

## Root cause

The outline's consumer analysis covered the interface implementers (`FormContext` providers, see inbox message 001) but not the callback consumers that derive state from what the component reports. A timing change alters the stream of reports, so every consumer that counts or gates on it is affected even when no type changes.

## Proposed action

When a deliverable changes the timing or frequency of a shared component's callbacks (`onchange`, events, emitted state), the outline enumerates the consumers that derive state from those callbacks and names, per consumer, whether the new timing changes what they show. A fix task authored by the orchestrator states only conditions the operator chose; a condition like "passes without being edited" is checked against the failing test before it is written into the task.

## Evidence

- decision.log 21:59:40Z: escalation on wizard.test.ts:420 (RecipeWizardSheet formErrors lags)
- decision.log 22:37:47Z and 22:38:21Z: TASK-9 condition infeasible, dropped (authored by the orchestrator, not the operator)
- decision.log 22:41:35Z: consumer review done only during TASK-9
