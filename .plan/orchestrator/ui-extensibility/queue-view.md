<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug ui-extensibility`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug ui-extensibility`, and `git add` the result. -->

# Queue view: UI extensibility: dialog keys, configurable content, catalog-backed choices, tags, person combobox

## START HERE

**Resume anchor**: RESTART POINT 2026-12-22, after the switch of the next plans to /land-spec on Fable (Decisions, 2026-12-22, last entry).
STATE: PLAN-08 (tags-on-documents) is RUNNING in finalize: part 1 #202 merged as 5f36d774, part 2 #207 open, part 3 (branch feature/tags-on-documents-3-lists-docs) not pushed. STAGED on the lane runbook: PLAN-40 (documents and land-pr.sh, 5 deliverables), PLAN-41 (web app, mock and tests, 6 deliverables, sweeps last), PLAN-22 last. All three specs are adapted to /land-spec, the owner's choices are settled in them, no question is open. Nothing is emitted: all three depend on PLAN-08.
NEXT ACTION: when all three parts of PLAN-08 are merged, analyze the landing, compare it with PLAN-07's tag pieces and PLAN-41 deliverables 3 and 4 (part 1 already added describeTag in catalogs/tags.ts and de-duplicates held tags in TagField), re-ground PLAN-40 and PLAN-41, re-run corpus spec-skills per plan, LAND THE LEDGER (the run reads the spec from main), then emit PLAN-40 and PLAN-41 side by side (they share one file).
EMIT FORM, not /plan-marshall and not /plan-marshall-runbook-lane: /land-spec .plan/orchestrator/ui-extensibility/plans/<spec>.md effort=high, in a session on Fable. At a launch confirmed by the operator set the row to running and stamp plan_marshall_plan_id rb-<NN>-<slug>. A landing arrives in the inbox from that sender.
INV-01 F1/F2 are reconciled with PLAN-41: no conflict. A SECOND orchestrator session holds the staging of INV-01 and INV-03, PAUSED at the operator's word, and a session writes investigations/results/workflow in the shared ledger worktree: check git status there before writing epic.md or plans.
ONLY ON THE OPERATOR'S WORD: init and decompose of the successor epic configurable-content-implementation (configuration-format implementation with the content-language refusal, administration views, incident contract follow-ups, the validation of a missing categories entry, the test that no query string is logged); routing the 76 held candidate lessons in the inbox to lessons-routing.
HANDED OVER, none acted on: the operator's capture session with /audit-notary-design after PLAN-08 (PLAN-07's four views and the Catalogs lens); the library (R1 to R7, the points of PLAN-07 on PUT /me and tags); the owner's reading of the German SAMM texts. The first release stays blocked on a clean sweep.
restart-check: not_ready only because PLAN-08 runs and the 76 held lessons are queued.
**Phase**: orchestrating
**Archived**: 23 rows in queue/archive/, 23 files in plans/archive/ and 9 charters in workstreams/archive/
**Queue** (staged, in order):
1. PLAN-22 (WS-11)
2. PLAN-40 (WS-11)
3. PLAN-41 (WS-05)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-22 | WS-11 | staged | AGENTS.md; README.md; doc/README.adoc; doc/adr/; doc/concepts/; doc/development/; doc/specification/; doc/use-cases/ | runbook |
| 2 | PLAN-40 | WS-11 | staged | .claude/skills/execute-plan/SKILL.md; .claude/skills/execute-plan/scripts/land-pr.sh; doc/concepts/configurable-content.adoc; doc/concepts/terms.adoc; doc/concepts/visual-design.adoc; doc/development/screenshot-critique.adoc; doc/specification/architecture-and-modules.adoc; doc/specification/category-incident-reports.adoc; doc/specification/configuration.adoc; doc/specification/data-protection.adoc; doc/specification/directory.adoc; doc/specification/rest-api.adoc; doc/specification/testing.adoc; doc/specification/web-app.adoc | runbook |
| 3 | PLAN-41 | WS-05 | staged | doc/development/screenshot-critique.adoc; web-app/scripts/dev-server.sh; web-app/src/lib/api/client.ts; web-app/src/lib/api/types.ts; web-app/src/lib/catalogs/tags.ts; web-app/src/lib/components/Combobox.svelte; web-app/src/lib/components/TagFilter.svelte; web-app/src/lib/components/shortcuts.ts; web-app/src/lib/directory/directory.ts; web-app/src/lib/documents/display.ts; web-app/src/lib/forms/CatalogPicker.svelte; web-app/src/lib/forms/DateTimeField.svelte; web-app/src/lib/forms/RenderedHtml.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/TableField.svelte; web-app/src/lib/forms/TagField.svelte; web-app/src/lib/forms/texts.ts; web-app/src/lib/templates/TriagePage.svelte; web-app/src/lib/views/configuration/CategoryOverview.svelte; web-app/src/lib/views/configuration/configuration.test.ts; web-app/src/lib/views/directory/TagFilter.svelte; web-app/src/lib/views/directory/TagsEditor.svelte; web-app/src/lib/views/documents/DocumentListColumn.svelte; web-app/src/main/resources/META-INF/audit-notary/messages/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/tests/; web-mock/scripts/start-menu.sh; web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java; web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/TagFilter.java; web-mock/src/main/resources/scenarios/data/admin-configuration.json | runbook |
