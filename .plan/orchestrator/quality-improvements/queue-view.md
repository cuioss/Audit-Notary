<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug quality-improvements`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug quality-improvements`, and `git add` the result. -->

# Queue view: Quality improvements

## START HERE

**Resume anchor**: PLAN-02 SHIPPED 2026-12-03 as #81 (c64b46e), reconciled and archived; landings/PLAN-02.md. Open: the Sonar CRITICAL at period.ts:81, five minor layer-3 defects and the layer-2 gaps of PLAN-02 await the operator (one small fix-plan on the operator's word). Running: PLAN-10 (execute). PLAN-01 is PARKED in the ledger but a session shows it in 6-finalize: record it running on the operator's word, then /plan-orchestrator analyze when it lands. Nothing emittable: PLAN-03 and PLAN-04 wait for PLAN-01, PLAN-05 waits for PLAN-01. PLAN-03/04/05 now require a numeric Sonar read and an observed red run. Ledger PR #80 merged (d8b6bc3, resynced); this analysis rides the next land. 37 local lessons await the lessons verb.
**Phase**: orchestrating
**Archived**: 5 rows in queue/archive/, 5 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-10 (WS-03) — plan=plan-10-rights-test-under-load
**Parked**:
- PLAN-01 (WS-01) — plan=quality-improvements-plan-01-shared-kit
**Queue** (staged, in order):
1. PLAN-03 (WS-02)
2. PLAN-04 (WS-02)
3. PLAN-05 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-01 | WS-01 | parked | .claude/skills/audit-notary-design/SKILL.md; doc/concepts/visual-design.adoc; web-app/.stylelintrc.json; web-app/src/lib/brand/MascotFigure.svelte; web-app/src/lib/components/; web-app/src/lib/documents/LeaveGuard.svelte; web-app/src/lib/focus.ts; web-app/src/lib/forms/AsciiDocField.svelte; web-app/src/lib/forms/AsciiDocView.svelte; web-app/src/lib/forms/CatalogPicker.svelte; web-app/src/lib/forms/DataTable.svelte; web-app/src/lib/forms/DocumentRefField.svelte; web-app/src/lib/forms/PersonPicker.svelte; web-app/src/lib/forms/ReadValue.svelte; web-app/src/lib/forms/ResolvedValue.svelte; web-app/src/lib/forms/SafeNodes.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/SchemaForm.svelte; web-app/src/lib/forms/TableField.svelte; web-app/src/lib/forms/sanitize.ts; web-app/src/lib/shell/; web-app/src/lib/stepup/StepUpDialog.svelte; web-app/src/lib/templates/; web-app/src/lib/views/SettingsView.svelte; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-app/src/routes/+layout.svelte; web-app/src/styles/; web-e2e/ | plan-marshall |
| 2 | PLAN-03 | WS-02 | staged | web-app/src/lib/views/DueView.svelte; web-app/src/lib/views/NotFoundView.svelte; web-app/src/lib/views/WelcomeView.svelte; web-app/src/lib/views/access/; web-app/src/lib/views/catalogs/; web-app/src/lib/views/categories/; web-app/src/lib/views/configuration/; web-app/src/lib/views/directory/; web-app/src/lib/views/documents/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/ | plan-marshall |
| 3 | PLAN-04 | WS-02 | staged | doc/specification/rest-api.adoc; web-app/src/lib/api/; web-app/src/lib/views/incidents/; web-app/src/lib/views/isms/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/lib/views/threats/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/; web-mock/src/main/resources/scenarios/data/ | plan-marshall |
| 4 | PLAN-05 | WS-01 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/specification/web-app.adoc; web-app/src/lib/forms/RowEditor.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/SchemaForm.svelte; web-app/src/lib/forms/SchemaForm.test.ts; web-app/src/lib/forms/table.test.ts | plan-marshall |
| 5 | PLAN-10 | WS-03 | running | doc/concepts/web-app.adoc; doc/development/README.adoc; doc/specification/rest-api.adoc; web-app/README.adoc; web-app/src/lib/forms/RowEditor.svelte; web-app/src/lib/forms/TableField.svelte; web-app/src/lib/forms/validate.ts; web-app/src/lib/views/configuration/ConfigurationView.svelte; web-app/src/lib/views/configuration/configuration.test.ts; web-app/src/lib/views/threats/sheet.test.ts; web-app/vite.config.ts | plan-marshall |
