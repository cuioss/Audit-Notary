<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug quality-improvements`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug quality-improvements`, and `git add` the result. -->

# Queue view: Quality improvements

## START HERE

**Resume anchor**: PLAN-06 (plan id plan-06-build-pipeline-duration; build and test duration incl. deliverable 6, the slow Vitest files) RUNNING since 2026-11-30, in phase 4-plan when last read. PLAN-01 and PLAN-02 stay PARKED (their worktrees and branches are kept) until PLAN-06 lands: then run /plan-orchestrator analyze slug=quality-improvements for its landing, and resume both onto it; PLAN-03/04 need both, PLAN-05 needs PLAN-01. Operator-owned inside PLAN-06: the CI lever answers (deliverable 5); .github/project.yml needs the owner's approval first. Open: full e2e baseline on main (Watches); owner decisions 165, 168, 169/170, mock masking.
**Phase**: orchestrating
**Archived**: 0 rows in queue/archive/, 0 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-06 (WS-03) — plan=plan-06-build-pipeline-duration
**Parked**:
- PLAN-01 (WS-01) — plan=quality-improvements-plan-01-shared-kit
- PLAN-02 (WS-01) — plan=plan-02-logic-modules
**Queue** (staged, in order):
1. PLAN-03 (WS-02)
2. PLAN-04 (WS-02)
3. PLAN-05 (WS-01)
- PLAN-07 (WS-03) — status: superseded

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-01 | WS-01 | parked | .claude/skills/audit-notary-design/SKILL.md; doc/concepts/visual-design.adoc; web-app/.stylelintrc.json; web-app/src/lib/brand/MascotFigure.svelte; web-app/src/lib/components/; web-app/src/lib/documents/LeaveGuard.svelte; web-app/src/lib/focus.ts; web-app/src/lib/forms/AsciiDocField.svelte; web-app/src/lib/forms/AsciiDocView.svelte; web-app/src/lib/forms/CatalogPicker.svelte; web-app/src/lib/forms/DataTable.svelte; web-app/src/lib/forms/DocumentRefField.svelte; web-app/src/lib/forms/PersonPicker.svelte; web-app/src/lib/forms/ReadValue.svelte; web-app/src/lib/forms/ResolvedValue.svelte; web-app/src/lib/forms/SafeNodes.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/SchemaForm.svelte; web-app/src/lib/forms/TableField.svelte; web-app/src/lib/forms/sanitize.ts; web-app/src/lib/shell/; web-app/src/lib/stepup/StepUpDialog.svelte; web-app/src/lib/templates/; web-app/src/lib/views/SettingsView.svelte; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-app/src/routes/+layout.svelte; web-app/src/styles/; web-e2e/ | plan-marshall |
| 2 | PLAN-02 | WS-01 | parked | web-app/src/lib/api/client.ts; web-app/src/lib/categories/editor.svelte.ts; web-app/src/lib/configuration/editor.svelte.ts; web-app/src/lib/configuration/period.ts; web-app/src/lib/directory/directory.ts; web-app/src/lib/documents/saveLabel.ts; web-app/src/lib/forms/DateTimeField.svelte; web-app/src/lib/forms/PersonPicker.svelte; web-app/src/lib/forms/ReadValue.svelte; web-app/src/lib/forms/dateTime.ts; web-app/src/lib/i18n/format.ts; web-app/src/lib/i18n/index.ts; web-app/src/lib/incidents/model.ts; web-app/src/lib/reports/chart.ts; web-app/src/lib/reports/reports.ts; web-app/src/lib/theme.ts; web-app/src/lib/threats/wizard.svelte.ts; web-app/src/lib/views/documents/CategoryListColumn.svelte; web-app/src/lib/views/documents/DocumentSheet.svelte; web-app/src/lib/views/documents/ReleaseFlow.svelte; web-app/src/lib/views/incidents/IncidentSheet.svelte; web-app/src/lib/views/threats/RecipeWizardSheet.svelte; web-app/src/lib/views/threats/ThreatModelSheet.svelte; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties | plan-marshall |
| 3 | PLAN-03 | WS-02 | staged | web-app/src/lib/views/DueView.svelte; web-app/src/lib/views/NotFoundView.svelte; web-app/src/lib/views/WelcomeView.svelte; web-app/src/lib/views/access/; web-app/src/lib/views/catalogs/; web-app/src/lib/views/categories/; web-app/src/lib/views/configuration/; web-app/src/lib/views/directory/; web-app/src/lib/views/documents/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/ | plan-marshall |
| 4 | PLAN-04 | WS-02 | staged | doc/specification/rest-api.adoc; web-app/src/lib/api/; web-app/src/lib/views/incidents/; web-app/src/lib/views/isms/; web-app/src/lib/views/reports/; web-app/src/lib/views/samm/; web-app/src/lib/views/threats/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/; web-mock/src/main/resources/scenarios/data/ | plan-marshall |
| 5 | PLAN-05 | WS-01 | staged | .claude/skills/audit-notary-design/SKILL.md; doc/specification/web-app.adoc; web-app/src/lib/forms/RowEditor.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/SchemaForm.svelte; web-app/src/lib/forms/SchemaForm.test.ts; web-app/src/lib/forms/table.test.ts | plan-marshall |
| 6 | PLAN-06 | WS-03 | running | .github/project.yml; .github/workflows/integration-tests.yml; .github/workflows/maven.yml; .mvn/maven.config; audit-notary/pom.xml; doc/concepts/web-app.adoc; doc/development/README.adoc; doc/specification/rest-api.adoc; integration-tests/pom.xml; pom.xml; web-app/package.json; web-app/pom.xml; web-app/src/lib/components/; web-app/src/lib/forms/; web-app/src/lib/views/; web-app/src/setupTests.ts; web-app/vite.config.ts; web-mock/pom.xml | plan-marshall |
