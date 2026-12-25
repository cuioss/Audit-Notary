envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:47:48Z

## Candidate lesson: test-impl mapping had no row for web-app/src/routes

Source: Q-Gate finding 405970 (4-plan, module_mapping_validator, resolved taken_into_account).
Component: doc/developer/test-impl-mapping.adoc; web-app/src/routes/+layout.svelte.

Task 2 (module_testing) declared tests under web-app/src/lib/ (module audit-notary-web-app-maven) for an
implementation in web-app/src/routes/+layout.svelte (module audit-notary-web-app-npm). The one mapping row
for web-app/src/lib/ requires the implementation under web-app/src/lib/, so the pair was uncovered. The
operator chose to add a row "test web-app/src/lib/ -> implementation web-app/src/routes/" (same reason as
the existing row: one source tree registered as two modules); it was added as a step of TASK-6.

Observation: any plan that changes a SvelteKit route file and tests it from src/lib hit this gap until now.
The row now exists; later plans of the epic that touch web-app/src/routes should no longer trip the validator.
