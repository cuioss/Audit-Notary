envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:08:49Z

## Candidate lesson: a component's prop-contract change missed a second test file asserting the same component

- Source: Q-Gate finding 2d47e8 (phase 4-plan, scope_criterion_validator under_coverage for deliverable 2, resolved `fixed`)
- File: web-app/src/lib/components/display.test.ts
- Signal: signal_qgate_pending_count

### Observation

Deliverable 2 changed the MaturitySeal prop contract (new per-lobe, hub and legend tooltip props). Its affected files listed
`charts.test.ts` but not `display.test.ts`, which has its own `describe('MaturitySeal')` with SealFunction/SealPractice
fixtures and assertions on the lobe aria-label, hub text and legend. `display.test.ts` appeared only in deliverable 3, bounded
to IconButton native-title assertions, so no task owned the seal fixtures there.

### Correction applied in-run

`display.test.ts` was added as a write-replace step of TASK-4; TASK-6 explicitly leaves the MaturitySeal describe to TASK-4.

### Possible rule

When a deliverable changes a component's props, the outline searches all test files for the component name (not only the
test file next to the chart code) and assigns each to the deliverable that changes the contract.
