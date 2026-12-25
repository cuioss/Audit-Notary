<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2026-12-25: PLAN-01 (#239) and PLAN-02 (#238) and PLAN-04 are landed and archived; PLAN-03 is running. Java 27 is back in CI (#245).
STATE: PLAN-04 (#246, fd41d6e1) is landed, analyzed and archived. PLAN-03 (branch feature/03-incidents-follow-the-contract, #247) runs, open and reviewed by CodeRabbit. PLAN-11 runs since 2026-12-25 (operator). PLAN-17 is staged for a third slot (scope 3 since 2026-12-25, operator); eleven more plans are staged and each waits for PLAN-03.
NEXT ACTION: PLAN-17 is emitted; its row stays staged until the operator says that it runs. Analyze PLAN-03, PLAN-11 and PLAN-17 as each lands. Emit PLAN-05 when both have landed: it depends on PLAN-03 and shares rest-api.adoc with PLAN-11 and PLAN-17.
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
HANDLE-OPEN 2026-12-25 is complete: eight items decided by the orchestrator, six by the operator (epic.md, Decisions).
FOLLOW-UPS of handle-open are written and staged (operator, 2026-12-25): deliverable 6 in PLAN-05 and in PLAN-08; PLAN-11 (documents), PLAN-12 (the library's keyword), PLAN-13 to PLAN-16 (SAMM tailoring, after PLAN-08).
The ledger landed with #250; PLAN-05 and PLAN-08 with their sixth deliverable and PLAN-11 to PLAN-16 are on main.
OPEN FOR THE OPERATOR: whether the missing texts of the violation codes go into PLAN-07 and KIND_REQUIRED into PLAN-09 (epic.md, Watches).
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
**Phase**: orchestrating
**Archived**: 3 rows in queue/archive/, 3 files in plans/archive/ and 1 charters in workstreams/archive/
**Running**:
- PLAN-03 (WS-06) — plan=03-incidents-follow-the-contract
- PLAN-11 (WS-06)
**Queue** (staged, in order):
1. PLAN-05 (WS-03)
2. PLAN-06 (WS-03)
3. PLAN-07 (WS-04)
4. PLAN-08 (WS-04)
5. PLAN-09 (WS-04)
6. PLAN-10 (WS-06)
7. PLAN-12 (WS-07)
8. PLAN-13 (WS-05)
9. PLAN-14 (WS-05)
10. PLAN-15 (WS-05)
11. PLAN-16 (WS-05)
12. PLAN-17 (WS-02)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-06 | running | doc/development/screenshot-critique.adoc; web-app/src/lib/api/types.ts; web-app/src/lib/incidents/; web-app/src/lib/views/incidents/; web-app/src/main/resources/; web-e2e/tests/helpers/incidents.js; web-e2e/tests/incidents.spec.js; web-mock/README.adoc; web-mock/src/main/java/de/cuioss/notary/audit/mock/; web-mock/src/main/resources/scenarios/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/DocumentLifecycleTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentFixtures.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentStatesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentsTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/ProfilesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/StatesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/ | runbook |
| 2 | PLAN-05 | WS-03 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/concepts/configurable-content.adoc; doc/concepts/visual-design.adoc; doc/concepts/web-app.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/README.adoc; web-app/src/lib/api/; web-app/src/lib/components/TagsUnread.svelte; web-app/src/lib/components/TagsUnread.test.ts; web-app/src/lib/modules/; web-app/src/lib/routes.ts; web-app/src/lib/shell/; web-app/src/lib/test/; web-app/src/lib/views/catalogs/CatalogsView.svelte; web-app/src/lib/views/documents/; web-app/src/lib/views/incidents/; web-app/src/lib/views/isms/; web-app/src/lib/views/samm/SammView.svelte; web-app/src/lib/views/threats/; web-app/src/main/resources/; web-e2e/README.adoc; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 3 | PLAN-06 | WS-03 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java; audit-notary/src/test/java/de/cuioss/notary/audit/security/; doc/adr/; doc/concepts/; doc/specification/; doc/use-cases/; web-app/README.adoc; web-app/src/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/ | runbook |
| 4 | PLAN-07 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/routes.ts; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 5 | PLAN-08 | WS-04 | staged | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/forms/; web-app/src/lib/modules/; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 6 | PLAN-09 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 7 | PLAN-10 | WS-06 | staged | doc/adr/; doc/concepts/; doc/specification/; web-app/src/; web-e2e/tests/; web-mock/ | runbook |
| 8 | PLAN-11 | WS-06 | running | doc/adr/0007-Code_holds_what_the_logic_relies_on_and_the_configuration_holds_the_complete_structure.adoc; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/category-incident-reports.adoc; doc/concepts/data-protection-and-repository-layout.adoc; doc/specification/architecture-and-modules.adoc; doc/specification/category-incident-reports.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc | runbook |
| 9 | PLAN-12 | WS-07 | staged | .claude/skills/audit-notary-design/references/lenses.md; doc/concepts/choices-and-catalogs.adoc; doc/concepts/service-catalog.adoc; doc/concepts/staged-documents.adoc; doc/concepts/web-app.adoc; doc/specification/category-incident-reports.adoc; doc/specification/category-samm.adoc; doc/specification/data-protection.adoc; doc/specification/directory.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/forms/; web-app/src/lib/views/documents/pieces.test.ts; web-app/src/lib/views/documents/release.test.ts; web-mock/README.adoc; web-mock/src/main/resources/scenarios/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ | runbook |
| 10 | PLAN-13 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 11 | PLAN-14 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/samm/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 12 | PLAN-15 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/samm/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 13 | PLAN-16 | WS-05 | staged | doc/concepts/category-samm.adoc; doc/development/screenshot-critique.adoc; doc/specification/category-samm.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/04-samm.adoc; web-app/src/lib/api/; web-app/src/lib/reports/; web-app/src/lib/samm/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/main/resources/; web-e2e/tests/ | runbook |
| 14 | PLAN-17 | WS-02 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/test/java/de/cuioss/notary/audit/config/; audit-notary/src/test/resources/config/modules/; doc/concepts/configurable-content.adoc; doc/specification/rest-api.adoc; integration-tests/src/main/docker/audit-notary-config/modules/ | runbook |
