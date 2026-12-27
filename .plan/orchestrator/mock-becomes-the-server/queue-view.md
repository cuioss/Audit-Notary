<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug mock-becomes-the-server`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug mock-becomes-the-server`, and `git add` the result. -->

# Queue view: The mock becomes the server

## START HERE

**Resume anchor**: WRITTEN 2026-12-27: the epic with 13 steps; steps 1 to 3 are staged as PLAN-01 to PLAN-03, the later ones are cut when the step before them has landed.
NEXT ACTION: the operator confirms the plan: the new module test-server, and what it means for the queue of configurable-content-implementation (epic.md, Queue annotations). Then land the ledger and emit PLAN-01: /land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-01-test-server.md. It can run beside PLAN-19 of the other epic.
AFTER PLAN-01: read its three measurements before PLAN-02 is emitted; every later step rests on the time of a reset.
TO APPROVE LATER: git-directory (step 4), git-forms (step 5), a renderer for AsciiDoc (step 6).
**Phase**: orchestrating
**Archived**: 0 rows in queue/archive/, 0 files in plans/archive/ and 0 charters in workstreams/archive/
**Queue** (staged, in order):
1. PLAN-01 (WS-01)
2. PLAN-02 (WS-01)
3. PLAN-03 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-01 | WS-01 | staged | .claude/skills/audit-notary-design/SKILL.md; .claude/skills/execute-plan/SKILL.md; .github/workflows/e2e-sweeps.yml; AGENTS.md; audit-notary/src/main/java/de/cuioss/notary/audit/security/LoginTransactions.java; audit-notary/src/main/java/de/cuioss/notary/audit/security/SessionStore.java; audit-notary/src/main/java/de/cuioss/notary/audit/web/FailureHandler.java; audit-notary/src/test/java/de/cuioss/notary/audit/web/QueryStringLogTest.java; doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc; doc/concepts/application-architecture.adoc; doc/specification/architecture-and-modules.adoc; doc/specification/testing.adoc; pom.xml; web-e2e/README.adoc; web-e2e/global-setup.js; web-e2e/pom.xml; web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java | runbook |
| 2 | PLAN-02 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/security/RightsMapper.java; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/SessionResource.java; audit-notary/src/test/; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/specification/authentication.adoc; doc/specification/configuration.adoc; doc/specification/data-protection.adoc; doc/specification/rest-api.adoc; integration-tests/scripts/seed-remotes.sh; integration-tests/src/ | runbook |
| 3 | PLAN-03 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/test/; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/testing.adoc; integration-tests/src/test/; web-app/src/lib/test/; web-e2e/tests/helpers/rail.js; web-e2e/tests/rail.spec.js; web-mock/README.adoc; web-mock/src/ | runbook |
