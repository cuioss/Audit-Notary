envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:27Z

## Candidate lesson: test-impl-mapping lacked the cross-module rows web-e2e to web-mock and web-e2e to web-app forms

Source signal: Q-Gate findings, phase 4-plan (plan tags-on-persons), module_mapping_validator, both taken into account.

Records:
- aa982a: module_testing task 4 declares web-e2e/tests/catalogs.spec.js (audit-notary-web-e2e-maven), whose hand list mirrors web-mock/src/main/resources/scenarios/data/catalogs-declared.json (audit-notary-web-mock); doc/developer/test-impl-mapping.adoc had no row web-e2e/tests/ x web-mock/src/main/resources/scenarios/.
- 6f8184: tasks 11 and 12 declare e2e specs and helpers that drive web-app/src/lib/forms/CatalogPicker.svelte; the mapping had e2e rows only for web-app/src/lib/views/ and web-app/src/lib/components/, none for web-app/src/lib/forms/.

What happened: both rows were added as part of the plan (deliverables 1 and 6), at the cost of a 4-plan re-entry.

Why transmit: the mapping is project-wide; sibling plans that touch forms or mock scenarios from e2e would have hit the same gap. Now that the rows exist, the lesson is mostly that the mapping was incomplete for the web-e2e module.
