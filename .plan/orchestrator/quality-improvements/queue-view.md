<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug quality-improvements`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug quality-improvements`, and `git add` the result. -->

# Queue view: Quality improvements

## START HERE

**Resume anchor**: PLAN-01 and PLAN-02 SHIPPED and archived (landings/PLAN-01.md, landings/PLAN-02.md). Running: PLAN-10 (execute). Emitted for the one free slot (scope 2): PLAN-05 (operator chose it, 2026-12-03; 1 shared HYPOTHESIS file with PLAN-10, no overlap prompt) — record launched when the operator confirms the launch. PLAN-03 and PLAN-04 are unblocked but share 2 files each with PLAN-10 (overlap prompt required) and wait for the next slot. Open for the operator: Sonar CRITICAL period.ts:81 (PLAN-02) and MINOR announcer.svelte.ts:46 (PLAN-01 #82), the unanswered CodeRabbit thread on #82 (Dialog.svelte:80) and #87 body finding, one small fix-plan for the PLAN-01/02 residue, screenshot critique, port isolation for local e2e. When PLAN-10 or PLAN-05 ships: /plan-orchestrator analyze slug=quality-improvements. 45 local lessons await the lessons verb.
**Phase**: orchestrating
**Archived**: 6 rows in queue/archive/, 6 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-10 (WS-03) — plan=plan-10-rights-test-under-load
**Queue** (staged, in order):
1. PLAN-03 (WS-02)
2. PLAN-04 (WS-02)
3. PLAN-05 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-02 | staged | web-app/src/lib/views/DueView.svelte; web-app/src/lib/views/NotFoundView.svelte; web-app/src/lib/views/WelcomeView.svelte; web-app/src/lib/views/access/; web-app/src/lib/views/catalogs/; web-app/src/lib/views/categories/; web-app/src/lib/views/configuration/; web-app/src/lib/views/directory/; web-app/src/lib/views/documents/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/ | plan-marshall |
| 2 | PLAN-04 | WS-02 | staged | doc/specification/rest-api.adoc; web-app/src/lib/api/; web-app/src/lib/views/incidents/; web-app/src/lib/views/isms/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/lib/views/threats/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/; web-mock/src/main/resources/scenarios/data/ | plan-marshall |
| 3 | PLAN-05 | WS-01 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/specification/web-app.adoc; web-app/src/lib/forms/RowEditor.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/SchemaForm.svelte; web-app/src/lib/forms/SchemaForm.test.ts; web-app/src/lib/forms/table.test.ts | plan-marshall |
| 4 | PLAN-10 | WS-03 | running | doc/concepts/web-app.adoc; doc/development/README.adoc; doc/specification/rest-api.adoc; web-app/README.adoc; web-app/src/lib/forms/RowEditor.svelte; web-app/src/lib/forms/TableField.svelte; web-app/src/lib/forms/validate.ts; web-app/src/lib/views/configuration/ConfigurationView.svelte; web-app/src/lib/views/configuration/configuration.test.ts; web-app/src/lib/views/threats/sheet.test.ts; web-app/vite.config.ts | plan-marshall |
