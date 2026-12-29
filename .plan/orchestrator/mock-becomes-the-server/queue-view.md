<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug mock-becomes-the-server`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug mock-becomes-the-server`, and `git add` the result. -->

# Queue view: The mock becomes the server

## START HERE

**Resume anchor**: RESTART POINT 2026-12-29: PLAN-01 (the test server, #289), PLAN-02 (the rights per content element, #297), PLAN-04 (the placement map, #286), PLAN-05 (the checks on main cover the server, #307) and PLAN-06 (the eleven minor defects, #312) are landed, analyzed and archived. PLAN-07 (a release asks for the native integration tests) is running since 2026-12-29, confirmed by the operator, its spec corrected after #315 moved a step of /land-spec into references/ci-after-merge.md; it depends on nothing and is needed before the first release.
NEXT ACTION: analyze the landing of PLAN-07. Emit PLAN-03 with next once #313, the last part of PLAN-06 of configurable-content-implementation (the ISMS, part 4c), has landed. PLAN-03 was held back by the operator on 2026-12-29: 21 shared paths, and that plan changes the mock. Its claims were checked at 951e752f, before #311, #312 and #315: check them again before the emit. It shares doc/development/README.adoc and doc/specification/testing.adoc with PLAN-07, so ask the operator when both would run. When PLAN-03 has landed, cut step 4 into specs.
OPEN FOR THE OPERATOR: nothing.
EMIT FORM: /land-spec <spec path>, without a model and without an effort, lane runbook; the ledger is landed on main before a plan starts, its pull request carries skip-bot-review.
APPROVED by the owner 2026-12-29: git-directory and git-forms, with snakeyaml-engine and dev.harrel:json-schema, to enter the build in step 4. TO APPROVE LATER: a renderer for AsciiDoc (step 6).
A SECOND orchestrator session may write in the shared ledger worktree: commit only your own paths.
**Phase**: orchestrating
**Archived**: 5 rows in queue/archive/, 5 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-07 (WS-01)
**Queue** (staged, in order):
1. PLAN-03 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/test/; doc/UseCases.adoc; doc/adr/0001-Authentication_is_delegated_to_Token_Sheriff_with_a_server-side_session_for_the_web_app.adoc; doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc; doc/adr/0006-The_configuration_lives_in_a_configuration_repository_written_by_the_application.adoc; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/application-architecture.adoc; doc/concepts/authentication-and-identity.adoc; doc/concepts/category-isms.adoc; doc/concepts/mcp-server.adoc; doc/development/README.adoc; doc/specification/configuration.adoc; doc/specification/mcp-server.adoc; doc/specification/rest-api.adoc; doc/specification/testing.adoc; integration-tests/src/test/; test-server/README.adoc; test-server/config/; test-server/src/; web-app/src/lib/test/; web-e2e/playwright.config.js; web-e2e/pom.xml; web-e2e/tests/helpers/rail.js; web-e2e/tests/rail.spec.js; web-mock/README.adoc; web-mock/src/ | runbook |
| 2 | PLAN-07 | WS-01 | running | .claude/skills/land-spec/SKILL.md; .claude/skills/land-spec/references/ci-after-merge.md; .claude/skills/release/SKILL.md; AGENTS.md; doc/development/README.adoc; doc/development/releasing.adoc; doc/specification/testing.adoc | runbook |
