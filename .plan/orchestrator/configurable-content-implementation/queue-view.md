<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2027-01-02: PLAN-01 to 06, 11, 12, 17 to 22 are landed, analyzed and archived. The steps 4 to 13 of mock-becomes-the-server, which is closed, belong to this epic (epic.md, The Steps of the Server; WS-08).
STATE: PLAN-23 and PLAN-24 are staged, share no file and wait for nothing. PLAN-07 to 09 are parked until step 12, PLAN-14 to 16 until step 7. Scope 3.
NEXT ACTION: the ledger lands on main, then PLAN-23 and PLAN-24 are emitted. With the owner's answer below the plan of the catalogs is written, the first of step 4, and compared with PLAN-24 before it is emitted.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
OPEN FOR THE OPERATOR: where the catalogs live (epic.md, Open Defects, the first): a repository of their own, or a path, which the library has to learn.
WHEN ADR-0008 PART 4 IS PLANNED: its first deliverable corrects the two open defects on the frozen repository with the minors of landings/PLAN-22.md; a read by the id of a commit the stop holds back is refused with 404 NOT_FOUND.
**Phase**: orchestrating
**Archived**: 16 rows in queue/archive/, 16 files in plans/archive/ and 5 charters in workstreams/archive/
**Parked**:
- PLAN-07 (WS-04)
- PLAN-08 (WS-04)
- PLAN-09 (WS-04)
- PLAN-14 (WS-05)
- PLAN-15 (WS-05)
- PLAN-16 (WS-05)
**Queue** (staged, in order):
1. PLAN-23 (WS-08)
2. PLAN-24 (WS-08)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-07 | WS-04 | parked | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/categories/model.ts; web-app/src/lib/configuration/; web-app/src/lib/documents/LeaveGuard.svelte; web-app/src/lib/forms/; web-app/src/lib/routes.ts; web-app/src/lib/views/AppRouter.svelte; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-app/src/test/return-cases.json; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 2 | PLAN-08 | WS-04 | parked | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/forms/; web-app/src/lib/modules/; web-app/src/lib/routes.ts; web-app/src/lib/views/AppRouter.svelte; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-app/src/test/return-cases.json; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 3 | PLAN-09 | WS-04 | parked | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/config/; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/configuration/model.ts; web-app/src/lib/documents/categories.ts; web-app/src/lib/stores/rail.ts; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/lib/views/documents/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 4 | PLAN-14 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/samm/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 5 | PLAN-15 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/samm/; web-app/src/lib/stores/app.ts; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 6 | PLAN-16 | WS-05 | parked | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/reports/; web-app/src/lib/samm/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 7 | PLAN-23 | WS-08 | staged | doc/development/README.adoc; doc/specification/architecture-and-modules.adoc; doc/specification/category-incident-reports.adoc; doc/specification/category-isms.adoc; doc/use-cases/09-categories.adoc; pom.xml | runbook |
| 8 | PLAN-24 | WS-08 | staged | audit-notary/README.adoc; audit-notary/src/; doc/specification/category-samm.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; integration-tests/src/; web-app/src/lib/samm/scores.test.ts; web-app/src/test/ | runbook |
