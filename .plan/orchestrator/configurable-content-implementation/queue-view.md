<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2026-12-30: PLAN-01 to 06, 11, 12, 17 to 20 are landed, analyzed and archived. PLAN-10 and PLAN-13 are transferred to the epic mock-becomes-the-server and archived.
STATE: PLAN-21 (the seven minors of PLAN-06) runs since 2026-12-30, on the word of the operator; PLAN-03 of mock-becomes-the-server starts after it has landed (operator). PLAN-07 to 09 are parked until step 12 of mock-becomes-the-server, PLAN-14 to 16 until its step 7. All claims were checked at 86f40a9b. Scope 3 (operator, 2026-12-25).
NEXT ACTION: analyze the landing of PLAN-21 when it reports, then emit PLAN-22 (staged; documents only; its passages are found by their words, because PLAN-21 moves the lines). Until then nothing is emitted. The parked plans are read again against the test server before they are emitted.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
OPEN FOR THE OPERATOR: whether the pages also name two further causes of a held branch, a tree above the bound and a branch the library cannot check (GDR-STORE-26 of the library); out of scope of PLAN-22 as staged.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
**Phase**: orchestrating
**Archived**: 14 rows in queue/archive/, 14 files in plans/archive/ and 3 charters in workstreams/archive/
**Running**:
- PLAN-21 (WS-03)
**Parked**:
- PLAN-07 (WS-04)
- PLAN-08 (WS-04)
- PLAN-09 (WS-04)
- PLAN-14 (WS-05)
- PLAN-15 (WS-05)
- PLAN-16 (WS-05)
**Queue** (staged, in order):
1. PLAN-22 (WS-06)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-07 | WS-04 | parked | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/categories/model.ts; web-app/src/lib/configuration/; web-app/src/lib/documents/LeaveGuard.svelte; web-app/src/lib/forms/; web-app/src/lib/routes.ts; web-app/src/lib/views/AppRouter.svelte; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-app/src/test/return-cases.json; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 2 | PLAN-08 | WS-04 | parked | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/forms/; web-app/src/lib/modules/; web-app/src/lib/routes.ts; web-app/src/lib/views/AppRouter.svelte; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-app/src/test/return-cases.json; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 3 | PLAN-09 | WS-04 | parked | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/config/; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/configuration/model.ts; web-app/src/lib/documents/categories.ts; web-app/src/lib/stores/rail.ts; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/lib/views/documents/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 4 | PLAN-14 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/samm/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 5 | PLAN-15 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/samm/; web-app/src/lib/stores/app.ts; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 6 | PLAN-16 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/reports/; web-app/src/lib/samm/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 7 | PLAN-21 | WS-03 | running | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/configurable-content.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/; web-app/src/main/resources/META-INF/audit-notary/canonical-addresses.json; web-app/src/test/return-cases.json; web-e2e/tests/; web-mock/README.adoc; web-mock/src/ | runbook |
| 8 | PLAN-22 | WS-06 | staged | doc/adr/0007-Code_holds_what_the_logic_relies_on_and_the_configuration_holds_the_complete_structure.adoc; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/deployment.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc | runbook |
