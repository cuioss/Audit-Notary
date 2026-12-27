<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2026-12-27: PLAN-01 to 05, 11, 12, 17, 18 and 20 are landed, analyzed and archived. PLAN-10 and PLAN-13 are transferred to the epic mock-becomes-the-server and archived.
STATE: PLAN-19 is emitted; the row goes to running only when the operator says so. PLAN-07 to 09 and 14 to 16 are parked (epic.md, Queue annotations). Scope 3 (operator, 2026-12-25).
NEXT ACTION: PLAN-19: /land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-19-catalog-references-in-the-path-form.md. About 300 files in four parts; only PLAN-01 of mock-becomes-the-server runs beside it. Analyze it when all four parts have landed; then PLAN-06.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
OPEN FOR THE OPERATOR, before ADR-0008 part 4: who holds the signing key without a path restriction (ADR-0008, Open Points), and whether the seven wording minors of PLAN-11's landing are corrected.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
**Phase**: orchestrating
**Archived**: 12 rows in queue/archive/, 12 files in plans/archive/ and 3 charters in workstreams/archive/
**Parked**:
- PLAN-07 (WS-04)
- PLAN-08 (WS-04)
- PLAN-09 (WS-04)
- PLAN-14 (WS-05)
- PLAN-15 (WS-05)
- PLAN-16 (WS-05)
**Queue** (staged, in order):
1. PLAN-06 (WS-03)
2. PLAN-19 (WS-07)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-06 | WS-03 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/SharedNames.java; audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java; audit-notary/src/test/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/security/; doc/adr/; doc/concepts/; doc/specification/; doc/use-cases/; web-app/README.adoc; web-app/src/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/ | runbook |
| 2 | PLAN-07 | WS-04 | parked | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/documents/LeaveGuard.svelte; web-app/src/lib/forms/; web-app/src/lib/routes.ts; web-app/src/lib/views/AppRouter.svelte; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 3 | PLAN-08 | WS-04 | parked | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/forms/; web-app/src/lib/modules/; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 4 | PLAN-09 | WS-04 | parked | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/config/; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 5 | PLAN-14 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/samm/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 6 | PLAN-15 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/samm/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 7 | PLAN-16 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/reports/; web-app/src/lib/samm/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 8 | PLAN-19 | WS-07 | staged | doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/; doc/specification/; web-app/README.adoc; web-app/src/lib/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
