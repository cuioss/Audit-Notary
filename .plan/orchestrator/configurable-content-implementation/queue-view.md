<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2026-12-26: PLAN-01, 02, 03, 04, 11, 12 (#265), 17 and 18 are landed, analyzed and archived. WS-01 and WS-02 have no open plan.
STATE: PLAN-05 runs (operator, 2026-12-26), branch feature/05-rail-from-the-configuration, from 4d654a2c. PLAN-20 (x-person to gdr-person, about 26 files) is emitted and may run beside it; mark it running on the operator's word. Scope 3 (operator, 2026-12-25); nothing else is ready.
NEXT ACTION: analyze PLAN-05 and PLAN-20 as they land, land the ledger, and emit PLAN-19 when both have landed. PLAN-19 changes about 300 files in four parts and runs alone.
ORDER: PLAN-05 and PLAN-20, PLAN-19, PLAN-06, PLAN-07, PLAN-08, PLAN-09, then PLAN-10 and PLAN-13 to PLAN-16; one at a time, because each changes the web app or the mock.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
OPEN FOR THE OPERATOR: who holds the signing key without a path restriction (ADR-0008, Open Points), before part 4 is planned; whether the seven wording minors of PLAN-11's landing are corrected before part 4 is built from that text; the two questions on the own entry and the prefill (epic.md, Watches).
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
**Phase**: orchestrating
**Archived**: 8 rows in queue/archive/, 8 files in plans/archive/ and 2 charters in workstreams/archive/
**Running**:
- PLAN-05 (WS-03)
**Queue** (staged, in order):
1. PLAN-06 (WS-03)
2. PLAN-07 (WS-04)
3. PLAN-08 (WS-04)
4. PLAN-09 (WS-04)
5. PLAN-10 (WS-06)
6. PLAN-13 (WS-05)
7. PLAN-14 (WS-05)
8. PLAN-15 (WS-05)
9. PLAN-16 (WS-05)
10. PLAN-19 (WS-07)
11. PLAN-20 (WS-07)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-05 | WS-03 | running | .claude/skills/audit-notary-design/SKILL.md; doc/concepts/configurable-content.adoc; doc/concepts/visual-design.adoc; doc/concepts/web-app.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/README.adoc; web-app/src/lib/api/; web-app/src/lib/components/TagsUnread.svelte; web-app/src/lib/components/TagsUnread.test.ts; web-app/src/lib/modules/; web-app/src/lib/routes.ts; web-app/src/lib/shell/; web-app/src/lib/test/; web-app/src/lib/views/catalogs/CatalogsView.svelte; web-app/src/lib/views/documents/; web-app/src/lib/views/incidents/; web-app/src/lib/views/isms/; web-app/src/lib/views/samm/SammView.svelte; web-app/src/lib/views/threats/; web-app/src/main/resources/; web-e2e/README.adoc; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 2 | PLAN-06 | WS-03 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/SharedNames.java; audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java; audit-notary/src/test/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/security/; doc/adr/; doc/concepts/; doc/specification/; doc/use-cases/; web-app/README.adoc; web-app/src/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/ | runbook |
| 3 | PLAN-07 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/forms/; web-app/src/lib/routes.ts; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 4 | PLAN-08 | WS-04 | staged | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/forms/; web-app/src/lib/modules/; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 5 | PLAN-09 | WS-04 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/config/; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 6 | PLAN-10 | WS-06 | staged | doc/adr/; doc/concepts/; doc/specification/; web-app/src/; web-e2e/tests/; web-mock/ | runbook |
| 7 | PLAN-13 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 8 | PLAN-14 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/samm/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 9 | PLAN-15 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/samm/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 10 | PLAN-16 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/reports/; web-app/src/lib/samm/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 11 | PLAN-19 | WS-07 | staged | doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/; doc/specification/; web-app/README.adoc; web-app/src/lib/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 12 | PLAN-20 | WS-07 | staged | doc/concepts/choices-and-catalogs.adoc; doc/concepts/staged-documents.adoc; doc/specification/architecture-and-modules.adoc; doc/specification/data-protection.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/forms/schema.test.ts; web-app/src/lib/forms/schema.ts; web-mock/src/main/resources/scenarios/data/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ProfilesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/SchemaKeywordsTest.java | runbook |
