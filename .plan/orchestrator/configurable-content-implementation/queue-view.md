<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug configurable-content-implementation`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug configurable-content-implementation`, and `git add` the result. -->

# Queue view: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

## START HERE

**Resume anchor**: RESTART POINT 2026-12-24: the epic was created and decomposed on the operator's word; it took every open defect, watch and hand-over of ui-extensibility, which is closed.
STATE: PLAN-01 and PLAN-02 are running (operator, 2026-12-24), eight plans are staged. Both slots are taken (scope 2).
NEXT ACTION: when one lands, analyze it (sender rb-01-leftovers-of-ui-extensibility or rb-02-no-query-string-in-a-log), then emit PLAN-03 after PLAN-01, PLAN-04 after PLAN-02, each after its cross-check.
EMIT FORM: /model fable, then /land-spec <spec path> effort=high, lane runbook, until further notice. /land-spec reads the spec from main, so the ledger is landed before a plan starts.
OPEN FOR THE OPERATOR: (1) the answers to points 172, 173, 176, 177 and 178 of rest-api.adoc, which let the SAMM tailoring (WS-05) be cut; (2) the acceptance of ADR-0008 before PLAN-10 starts; (3) where the deadline paths of AUN-IR-2 lie; (4) the capture session with /audit-notary-design; (5) the plan tags-on-documents is closed in its own session; (6) two findings for plan-marshall are not routed yet (epic.md, Watches, Tooling).
NOT STAGED, with what each waits for: the table in epic.md, Queue annotations.
A SECOND orchestrator session may write in the shared ledger worktree: check git status there and commit only your own paths.
**Phase**: orchestrating
**Archived**: 0 rows in queue/archive/, 0 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-01 (WS-01) — plan=01-leftovers-of-ui-extensibility
- PLAN-02 (WS-02) — plan=02-no-query-string-in-a-log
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
| 1 | PLAN-01 | WS-01 | running | .claude/skills/e2e-sweep-findings/SKILL.md; .claude/skills/land-spec/SKILL.md; .claude/skills/release/SKILL.md; .github/workflows/e2e-sweeps.yml; doc/adr/; doc/concepts/authentication-and-identity.adoc; doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/concepts/data-protection-and-repository-layout.adoc; doc/concepts/terms.adoc; doc/concepts/visual-design.adoc; doc/development/README.adoc; doc/resources/brand/image-provenance.adoc; doc/specification/authentication.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/types.ts; web-app/src/lib/catalogs/catalogs.ts; web-app/src/lib/forms/schema.ts; web-app/src/lib/incidents/model.ts; web-app/src/lib/shell/ConfirmationNotice.svelte; web-app/src/lib/views/catalogs/EntrySheet.svelte; web-app/src/lib/views/incidents/IncidentsView.svelte; web-app/src/lib/views/isms/; web-app/src/lib/views/samm/; web-e2e/scripts/run-shards.js; web-e2e/tests/incidents.spec.js; web-e2e/tests/mobile.spec.js; web-e2e/tests/navigation.spec.js; web-e2e/tests/theme-readability.spec.js; web-e2e/tests/threat-models.spec.js; web-mock/README.adoc; web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java | runbook |
| 2 | PLAN-02 | WS-02 | running | audit-notary/src/main/java/de/cuioss/notary/audit/AuditNotaryLogMessages.java; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/main/resources/; audit-notary/src/test/java/de/cuioss/notary/audit/; doc/specification/data-protection.adoc; integration-tests/src/ | runbook |
| 3 | PLAN-03 | WS-06 | staged | web-app/src/lib/api/types.ts; web-app/src/lib/incidents/; web-app/src/lib/views/incidents/; web-app/src/main/resources/; web-e2e/tests/helpers/incidents.js; web-e2e/tests/incidents.spec.js; web-mock/README.adoc; web-mock/src/main/java/de/cuioss/notary/audit/mock/; web-mock/src/main/resources/scenarios/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ | runbook |
| 4 | PLAN-04 | WS-02 | staged | audit-notary/README.adoc; audit-notary/src/main/java/de/cuioss/notary/audit/AuditNotaryLogMessages.java; audit-notary/src/main/java/de/cuioss/notary/audit/ConfigValidation.java; audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/test/; doc/concepts/configurable-content.adoc; doc/specification/configuration.adoc; integration-tests/src/; web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java; web-mock/src/test/java/de/cuioss/notary/audit/mock/SammModelVariantsTest.java | runbook |
| 5 | PLAN-05 | WS-03 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/concepts/configurable-content.adoc; doc/concepts/visual-design.adoc; doc/concepts/web-app.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/README.adoc; web-app/src/lib/api/; web-app/src/lib/modules/; web-app/src/lib/routes.ts; web-app/src/lib/shell/; web-app/src/lib/test/; web-app/src/main/resources/; web-e2e/README.adoc; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 6 | PLAN-06 | WS-03 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java; audit-notary/src/test/java/de/cuioss/notary/audit/security/; doc/adr/; doc/concepts/; doc/specification/; doc/use-cases/; web-app/README.adoc; web-app/src/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/ | runbook |
| 7 | PLAN-07 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; doc/use-cases/10-operations.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/routes.ts; web-app/src/lib/views/configuration/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 8 | PLAN-08 | WS-04 | staged | doc/concepts/category-samm.adoc; doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; web-app/src/lib/api/; web-app/src/lib/configuration/; web-app/src/lib/modules/; web-app/src/lib/views/catalogs/EntryListColumn.svelte; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 9 | PLAN-09 | WS-04 | staged | doc/concepts/configurable-content.adoc; doc/development/screenshot-critique.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/web-app.adoc; doc/use-cases/09-categories.adoc; web-app/src/lib/api/; web-app/src/lib/categories/; web-app/src/lib/views/categories/; web-app/src/lib/views/content/; web-app/src/main/resources/; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/; web-mock/src/test/ | runbook |
| 10 | PLAN-10 | WS-06 | staged | doc/adr/; doc/concepts/; doc/specification/; web-app/src/; web-e2e/tests/; web-mock/ | runbook |
