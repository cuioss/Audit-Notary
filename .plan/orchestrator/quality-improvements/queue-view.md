<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug quality-improvements`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug quality-improvements`, and `git add` the result. -->

# Queue view: Quality improvements

## START HERE

**Resume anchor**: PLAN-01 and PLAN-02 SHIPPED and archived. Running: PLAN-10 (execute); the operator waits for it to land before the next emit. Next emit: PLAN-05 (chosen by the operator; now also carries RowEditor.firstField), then PLAN-03, PLAN-04 (each shares 2 files with PLAN-10, so the overlap prompt applies while it runs). PLAN-11 residue-collector is STAGED: it collects the open findings of PLAN-01/02 (Sonar S3776 period.ts:81 and S7755 announcer.svelte.ts:46, the #82 CodeRabbit thread, announcer/SaveState/focusAfter, five logic defects, missing tests and lint self-tests); at each later landing (PLAN-10, 05, 03, 04) append that landing's open findings to its Collected Issues section and surface (Step 5b fold), emit it after PLAN-03/04/05/10 land. Open for the operator on the provider: reply to and resolve the #82 thread, dispose the #87 review-body finding. 45 local lessons await the lessons verb. When PLAN-10 ships: /plan-orchestrator analyze slug=quality-improvements.
**Phase**: orchestrating
**Archived**: 6 rows in queue/archive/, 6 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-10 (WS-03) — plan=plan-10-rights-test-under-load
**Queue** (staged, in order):
1. PLAN-03 (WS-02)
2. PLAN-04 (WS-02)
3. PLAN-05 (WS-01)
4. PLAN-11 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-02 | staged | web-app/src/lib/views/DueView.svelte; web-app/src/lib/views/NotFoundView.svelte; web-app/src/lib/views/WelcomeView.svelte; web-app/src/lib/views/access/; web-app/src/lib/views/catalogs/; web-app/src/lib/views/categories/; web-app/src/lib/views/configuration/; web-app/src/lib/views/directory/; web-app/src/lib/views/documents/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/ | plan-marshall |
| 2 | PLAN-04 | WS-02 | staged | doc/specification/rest-api.adoc; web-app/src/lib/api/; web-app/src/lib/views/incidents/; web-app/src/lib/views/isms/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/lib/views/threats/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/; web-mock/src/main/resources/scenarios/data/ | plan-marshall |
| 3 | PLAN-05 | WS-01 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/specification/web-app.adoc; web-app/src/lib/forms/RowEditor.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/SchemaForm.svelte; web-app/src/lib/forms/SchemaForm.test.ts; web-app/src/lib/forms/table.test.ts | plan-marshall |
| 4 | PLAN-10 | WS-03 | running | doc/concepts/web-app.adoc; doc/development/README.adoc; doc/specification/rest-api.adoc; web-app/README.adoc; web-app/src/lib/forms/RowEditor.svelte; web-app/src/lib/forms/TableField.svelte; web-app/src/lib/forms/validate.ts; web-app/src/lib/views/configuration/ConfigurationView.svelte; web-app/src/lib/views/configuration/configuration.test.ts; web-app/src/lib/views/threats/sheet.test.ts; web-app/vite.config.ts | plan-marshall |
| 5 | PLAN-11 | WS-01 | staged | web-app/.stylelintrc.json; web-app/src/lib/categories/editor.test.ts; web-app/src/lib/components/Dialog.svelte; web-app/src/lib/components/SaveState.svelte; web-app/src/lib/components/TrendLine.svelte; web-app/src/lib/components/components.test.ts; web-app/src/lib/configuration/editor.test.ts; web-app/src/lib/configuration/period.test.ts; web-app/src/lib/configuration/period.ts; web-app/src/lib/documents/display.ts; web-app/src/lib/focus.test.ts; web-app/src/lib/focus.ts; web-app/src/lib/format.ts; web-app/src/lib/forms/dateTime.test.ts; web-app/src/lib/forms/dateTime.ts; web-app/src/lib/i18n/index.test.ts; web-app/src/lib/i18n/index.ts; web-app/src/lib/incidents/model.test.ts; web-app/src/lib/incidents/model.ts; web-app/src/lib/reports/reports.test.ts; web-app/src/lib/shell/announcer.svelte.ts; web-app/src/lib/shell/shell.test.ts; web-app/src/lib/views/SettingsView.svelte; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-app/src/styles/base.css; web-app/src/styles/stylelint.test.ts; web-app/src/styles/tokens.css | plan-marshall |
