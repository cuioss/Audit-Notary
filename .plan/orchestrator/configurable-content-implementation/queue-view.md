<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2026-12-25: PLAN-01 (#239) and PLAN-02 (#238) are landed and archived; PLAN-03 and PLAN-04 are running. Java 27 is back in CI (#245).
STATE: PLAN-03 (branch feature/03-incidents-follow-the-contract) and PLAN-04 (branch feature/04-server-reads-the-configuration-format) run, both from 50100c62. Their pull requests are open: #247 (PLAN-03) and #246 (PLAN-04). At 13:32 CodeRabbit had reviewed #246 and refused #247 for its rate limit. Six more plans are staged. Scope 2, no free slot.
NEXT ACTION: on a landing, analyze it. When PLAN-03 lands, emit PLAN-05, which depends on PLAN-01 and PLAN-03 and shares configurable-content.adoc with PLAN-04. build / build (27) is green at #246 and at #247; read it on main after the first merge (epic.md, Watches).
EMIT FORM: /land-spec <spec path>, without a model and without an effort (operator, 2026-12-25), lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts. The ledger pull request carries skip-bot-review.
HANDLE-OPEN 2026-12-25: eight items decided (epic.md, Decisions). Being put to the operator one per turn, in this order: ADR-0008 (answered: accepted), the SAMM tailoring (answered: all five recommendations), AUN-IR-2 (answered: in the parts), the capture session (answered: into PLAN-08), the two plan-marshall findings (answered: both filed), the small behaviours of the lenses. Named follow-ups, not staged: the mark gdr-catalogs with the provisional rows; the documentation pull request that corrects ADR-0008 to R6 as built and sets it to Accepted, and that moves the fields of AUN-IR-1 to -3 into the parts; the plans of WS-05; the deliverable of PLAN-08 for the owed screenshot critiques.
OPEN FOR THE OPERATOR: (1) settled 2026-12-25: the five points of the SAMM tailoring are answered, WS-05 can be cut; (2) settled 2026-12-25: ADR-0008 is accepted; (3) settled 2026-12-25: the deadline paths of AUN-IR-2 lie in the parts; (4) settled 2026-12-25: the owed screenshot critiques go into PLAN-08; (5) the plan tags-on-documents is closed in its own session; (6) settled 2026-12-25: both findings for plan-marshall are filed.
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
**Phase**: orchestrating
**Archived**: 2 rows in queue/archive/, 2 files in plans/archive/ and 1 charters in workstreams/archive/
**Running**:
- PLAN-03 (WS-06) — plan=03-incidents-follow-the-contract
- PLAN-04 (WS-02) — plan=04-server-reads-the-configuration-format
**Queue** (staged, in order):
1. PLAN-05 (WS-03)
2. PLAN-06 (WS-03)
3. PLAN-07 (WS-04)
4. PLAN-08 (WS-04)
5. PLAN-09 (WS-04)
6. PLAN-10 (WS-06)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-06 | running | doc/development/screenshot-critique.adoc; web-app/src/lib/api/types.ts; web-app/src/lib/incidents/; web-app/src/lib/views/incidents/; web-app/src/main/resources/; web-e2e/tests/helpers/incidents.js; web-e2e/tests/incidents.spec.js; web-mock/README.adoc; web-mock/src/main/java/de/cuioss/notary/audit/mock/; web-mock/src/main/resources/scenarios/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/DocumentLifecycleTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentFixtures.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentStatesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentsTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/ProfilesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/StatesTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/ | runbook |
| 2 | PLAN-04 | WS-02 | running | audit-notary/README.adoc; audit-notary/doc/LogMessages.adoc; audit-notary/src/main/java/de/cuioss/notary/audit/AuditNotaryLogMessages.java; audit-notary/src/main/java/de/cuioss/notary/audit/ConfigValidation.java; audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/main/resources/application.properties; audit-notary/src/test/; doc/concepts/configurable-content.adoc; doc/specification/configuration.adoc; doc/specification/data-protection.adoc; integration-tests/src/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/SammModelVariantsTest.java | runbook |
| 3 | PLAN-05 | WS-03 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/concepts/configurable-content.adoc; doc/concepts/visual-design.adoc; doc/concepts/web-app.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/README.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/routes.ts; web-app/src/lib/shell/; web-app/src/lib/test/; web-app/src/main/resources/; web-e2e/README.adoc; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 4 | PLAN-06 | WS-03 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java; audit-notary/src/test/java/de/cuioss/notary/audit/security/; doc/adr/; doc/concepts/; doc/specification/; doc/use-cases/; web-app/README.adoc; web-app/src/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/ | runbook |
| 5 | PLAN-07 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/routes.ts; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 6 | PLAN-08 | WS-04 | staged | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/modules/; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 7 | PLAN-09 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 8 | PLAN-10 | WS-06 | staged | doc/adr/; doc/concepts/; doc/specification/; web-app/src/; web-e2e/tests/; web-mock/ | runbook |
