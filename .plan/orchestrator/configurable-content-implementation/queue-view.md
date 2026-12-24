<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2026-12-24: PLAN-01 (#239) and PLAN-02 (#238) are landed and archived; PLAN-03 and PLAN-04 are emitted.
STATE: no plan is running. PLAN-03 and PLAN-04 wait for the operator's word that they run; they may run at the same time. Six more plans are staged. Scope 2.
NEXT ACTION: first check whether Java 27 can go back into CI (epic.md, Watches). On 'PLAN-03 is running' or 'PLAN-04 is running' set its row to running. When PLAN-03 lands, analyze it and emit PLAN-05, which depends on PLAN-01 and PLAN-03 and shares configurable-content.adoc with PLAN-04.
EMIT FORM: /model fable, then /land-spec <spec path> effort=high, lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts.
OPEN FOR THE OPERATOR: (1) the answers to points 172, 173, 176, 177 and 178 of rest-api.adoc, which let the SAMM tailoring (WS-05) be cut; (2) the acceptance of ADR-0008 before PLAN-10 starts; (3) where the deadline paths of AUN-IR-2 lie; (4) the capture session with /audit-notary-design; (5) the plan tags-on-documents is closed in its own session; (6) two findings for plan-marshall are not routed yet (epic.md, Watches, Tooling); (7) whether three gaps go into the runbook /land-spec (epic.md, Watches).
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
**Phase**: orchestrating
**Archived**: 2 rows in queue/archive/, 2 files in plans/archive/ and 1 charters in workstreams/archive/
**Queue** (staged, in order):
1. PLAN-03 (WS-06)
2. PLAN-04 (WS-02)
3. PLAN-05 (WS-03)
4. PLAN-06 (WS-03)
5. PLAN-07 (WS-04)
6. PLAN-08 (WS-04)
7. PLAN-09 (WS-04)
8. PLAN-10 (WS-06)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-06 | staged | doc/development/screenshot-critique.adoc; web-app/src/lib/api/types.ts; web-app/src/lib/incidents/; web-app/src/lib/views/incidents/; web-app/src/main/resources/; web-e2e/tests/helpers/incidents.js; web-e2e/tests/incidents.spec.js; web-mock/README.adoc; web-mock/src/main/java/de/cuioss/notary/audit/mock/; web-mock/src/main/resources/scenarios/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/DocumentLifecycleTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentFixtures.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentStatesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentsTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/ProfilesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/StatesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/ | runbook |
| 2 | PLAN-04 | WS-02 | staged | audit-notary/README.adoc; audit-notary/doc/LogMessages.adoc; audit-notary/src/main/java/de/cuioss/notary/audit/AuditNotaryLogMessages.java; audit-notary/src/main/java/de/cuioss/notary/audit/ConfigValidation.java; audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/main/resources/application.properties; audit-notary/src/test/; doc/concepts/configurable-content.adoc; doc/specification/configuration.adoc; doc/specification/data-protection.adoc; integration-tests/src/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/SammModelVariantsTest.java | runbook |
| 3 | PLAN-05 | WS-03 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/concepts/configurable-content.adoc; doc/concepts/visual-design.adoc; doc/concepts/web-app.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/README.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/routes.ts; web-app/src/lib/shell/; web-app/src/lib/test/; web-app/src/main/resources/; web-e2e/README.adoc; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 4 | PLAN-06 | WS-03 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java; audit-notary/src/test/java/de/cuioss/notary/audit/security/; doc/adr/; doc/concepts/; doc/specification/; doc/use-cases/; web-app/README.adoc; web-app/src/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/ | runbook |
| 5 | PLAN-07 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/routes.ts; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 6 | PLAN-08 | WS-04 | staged | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/modules/; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 7 | PLAN-09 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 8 | PLAN-10 | WS-06 | staged | doc/adr/; doc/concepts/; doc/specification/; web-app/src/; web-e2e/tests/; web-mock/ | runbook |
