<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug mock-becomes-the-server`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug mock-becomes-the-server`, and `git add` the result. -->

# Queue view: The mock becomes the server

## START HERE

**Resume anchor**: RESTART POINT 2026-12-27 (evening): PLAN-04 (the placement map) landed as #286 and is archived; landings/PLAN-04.md. PLAN-01 (test server) runs. Nothing is emittable: PLAN-02 depends on PLAN-01, PLAN-03 on PLAN-02.
NEXT ACTION: wait for the landing of PLAN-01 and analyze it. It landed second, so check that the test server configuration has its placement map (the message in inbox/to/rb-01-test-server says so) and that it took the change of LoginServiceTest from main. Read its three measurements before PLAN-02 is emitted; every later step rests on the time of a reset. Then emit PLAN-02, then PLAN-03.
OWNER, OPEN: four minor defects in the placement validation (landings/PLAN-04.md, L3-1 to L3-4), no plan carries them; whether a document type switched off by exclude-kinds is refused as a key of placement.
PLAN-02 gained the correction of the pages that still call the map not built (its deliverable 4; surface plus directory.adoc).
EMIT FORM: /land-spec <spec path>, without a model and without an effort, lane runbook; the ledger is landed on main before a plan starts, its pull request carries skip-bot-review.
TO APPROVE LATER: git-directory (step 4), git-forms (step 5), a renderer for AsciiDoc (step 6).
**Phase**: orchestrating
**Archived**: 1 rows in queue/archive/, 1 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-01 (WS-01)
**Queue** (staged, in order):
1. PLAN-02 (WS-01)
2. PLAN-03 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-01 | WS-01 | running | .claude/skills/audit-notary-design/SKILL.md; .claude/skills/execute-plan/SKILL.md; .github/workflows/e2e-sweeps.yml; AGENTS.md; audit-notary/src/main/java/de/cuioss/notary/audit/security/LoginTransactions.java; audit-notary/src/main/java/de/cuioss/notary/audit/security/SessionStore.java; audit-notary/src/main/java/de/cuioss/notary/audit/web/FailureHandler.java; audit-notary/src/test/java/de/cuioss/notary/audit/web/QueryStringLogTest.java; doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc; doc/concepts/application-architecture.adoc; doc/specification/architecture-and-modules.adoc; doc/specification/testing.adoc; pom.xml; web-e2e/README.adoc; web-e2e/global-setup.js; web-e2e/pom.xml; web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java | runbook |
| 2 | PLAN-02 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/security/RightsMapper.java; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/SessionResource.java; audit-notary/src/test/; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/specification/authentication.adoc; doc/specification/configuration.adoc; doc/specification/data-protection.adoc; doc/specification/directory.adoc; doc/specification/rest-api.adoc; integration-tests/scripts/seed-remotes.sh; integration-tests/src/ | runbook |
| 3 | PLAN-03 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/test/; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/testing.adoc; integration-tests/src/test/; web-app/src/lib/test/; web-e2e/tests/helpers/rail.js; web-e2e/tests/rail.spec.js; web-mock/README.adoc; web-mock/src/ | runbook |
