<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug quality-improvements`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug quality-improvements`, and `git add` the result. -->

# Queue view: Quality improvements

## START HERE

**Resume anchor**: PLAN-01, PLAN-02 and PLAN-10 SHIPPED and archived (landings/). Nothing is running. Emitted (2 slots, scope 2): PLAN-05 validation-timing (operator's choice, now also carries RowEditor.firstField and a read-back of the rights-test figures) and PLAN-03 views-documents-directory (queue order; disjoint from PLAN-05, no overlap prompt); the rows stay staged until the operator confirms each launch (auto_emit false). PLAN-04 waits for a slot: it shares both message catalogues and web-e2e/ with PLAN-03 (3 files, operator prompt) and both run the e2e target, which the ports Watch says not to pair. PLAN-11 residue-collector is staged and collects the open findings of the landings (PLAN-01, 02, 10 so far); append each later landing's open findings to its Collected Issues; emit it after PLAN-03/04/05 land. Open for the operator on the provider: reply to and resolve the #82 CodeRabbit thread, dispose the #87 review-body finding. CodeRabbit's account quota held #85 up for hours: watch the next PRs. 50 local lessons await the lessons verb. epic.md is 52,614 bytes: consider condense. When a plan ships: /plan-orchestrator analyze slug=quality-improvements.
**Phase**: orchestrating
**Archived**: 7 rows in queue/archive/, 7 files in plans/archive/ and 1 charters in workstreams/archive/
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
| 4 | PLAN-11 | WS-01 | staged | doc/development/README.adoc; doc/specification/rest-api.adoc; web-app/.stylelintrc.json; web-app/src/lib/categories/editor.test.ts; web-app/src/lib/components/Dialog.svelte; web-app/src/lib/components/SaveState.svelte; web-app/src/lib/components/TrendLine.svelte; web-app/src/lib/components/components.test.ts; web-app/src/lib/configuration/editor.test.ts; web-app/src/lib/configuration/period.test.ts; web-app/src/lib/configuration/period.ts; web-app/src/lib/documents/display.ts; web-app/src/lib/focus.test.ts; web-app/src/lib/focus.ts; web-app/src/lib/format.ts; web-app/src/lib/forms/dateTime.test.ts; web-app/src/lib/forms/dateTime.ts; web-app/src/lib/i18n/index.test.ts; web-app/src/lib/i18n/index.ts; web-app/src/lib/incidents/model.test.ts; web-app/src/lib/incidents/model.ts; web-app/src/lib/reports/reports.test.ts; web-app/src/lib/shell/announcer.svelte.ts; web-app/src/lib/shell/shell.test.ts; web-app/src/lib/views/SettingsView.svelte; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-app/src/styles/base.css; web-app/src/styles/stylelint.test.ts; web-app/src/styles/tokens.css | plan-marshall |
