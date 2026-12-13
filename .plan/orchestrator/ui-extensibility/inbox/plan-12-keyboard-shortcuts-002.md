envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:19:51Z

## Context

Source: Q-Gate finding ec2bde, phase 4-plan, module_mapping_validator, test/impl module mismatch for deliverable 8 (resolution taken_into_account).

module_testing TASK-11 declared web-e2e/tests/configuration.spec.js (module audit-notary-web-e2e-maven) while its sibling implementation TASK-10 declared web-app/src/lib/components/Tooltip.svelte (module audit-notary-web-app-npm). doc/developer/test-impl-mapping.adoc had a row web-e2e/tests/ -> web-app/src/lib/views/ but none for web-app/src/lib/components/.

## Resolution in run

The operator chose to add a mapping row (web-e2e/tests/ -> web-app/src/lib/components/) to doc/developer/test-impl-mapping.adoc; TASK-13 carried the edit in its description because the outline was frozen and the file was outside the step list.

## Candidate lesson

An end-to-end spec is the natural proof of the browser behaviour of a kit component, so the mapping table should cover web-e2e/tests/ against web-app/src/lib/components/ (now done). More general: when a plan proves a kit component through an end-to-end spec, check test-impl-mapping.adoc at outline time rather than letting the 4-plan validator stop the run for an operator decision.
