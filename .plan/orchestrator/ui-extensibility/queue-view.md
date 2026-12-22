<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug ui-extensibility`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug ui-extensibility`, and `git add` the result. -->

# Queue view: UI extensibility: dialog keys, configurable content, catalog-backed choices, tags, person combobox

## START HERE

**Resume anchor**: RESTART POINT 2026-12-22, after the landings of PLAN-08 (#202, #207, #210) and PLAN-40 (#212) were analysed (landings/PLAN-08.md, landings/PLAN-40.md).
STATE: PLAN-41 is RUNNING (/land-spec, plan id 41-close-the-web-app, worktree .plan/local/worktrees/41-close-the-web-app, progress file .plan/temp/rb-41-close-the-web-app/progress.md in the main checkout); it lands in three or four parts (D2+D3, D5+D1, D4, D6). PLAN-22 is staged, last, blocked on PLAN-41.
PLACED on the operator's word (Decisions, 2026-12-22, last entry): the findings of the two landings go to PLAN-41 by the operator's paste, not by the inbox: check at its landing that the tag in the release diff, the palette's catalog read, the duplicate chip, web-mock/README.adoc:2506 and the eight Sonar keys are done. PLAN-22 took the documentation points. The review-gate gap is filed in plan-marshall's lessons-routing inbox, local there until its ledger is landed. The plan tags-on-documents is closed in its own session.
NEXT ACTION: when ALL parts of PLAN-41 are merged: analyze its landing (sender rb-41-close-the-web-app), read the CodeRabbit review BODIES by hand because review-gate does not count them, re-ground PLAN-22 and re-measure its counts, LAND THE LEDGER (a /land-spec run reads its spec from main), then emit PLAN-22.
EMIT FORM: /land-spec .plan/orchestrator/ui-extensibility/plans/PLAN-22-no-change-history.md effort=high, in a session on Fable. PLAN-22 is documentation only: CI skips Sonar, the count is unknown and the run will stop and ask before the merge, as PLAN-40 did.
A SECOND orchestrator session writes investigations/ in the shared ledger worktree: check git status there and commit only your own paths.
ONLY ON THE OPERATOR'S WORD: init and decompose of the successor epic configurable-content-implementation (configuration-format implementation with the content-language refusal, administration views, incident contract follow-ups, the validation of a missing categories entry, the test that no query string is logged, with the handler that logs the path of a failed request); routing the 76 held candidate lessons in the inbox to lessons-routing; landing the ledger.
HANDED OVER, none acted on: the operator's capture session with /audit-notary-design (PLAN-07's views, the Catalogs lens, PLAN-08's tag field, chips and open filter); the library (R1 to R7, the points of PLAN-07 on PUT /me and tags); the owner's reading of the German SAMM texts. The first release stays blocked on a clean sweep.
**Phase**: orchestrating
**Archived**: 24 rows in queue/archive/, 24 files in plans/archive/ and 9 charters in workstreams/archive/
**Running**:
- PLAN-41 (WS-05) — plan=41-close-the-web-app
**Queue** (staged, in order):
1. PLAN-22 (WS-11)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-22 | WS-11 | staged | AGENTS.md; README.md; doc/README.adoc; doc/adr/; doc/concepts/; doc/development/; doc/specification/; doc/use-cases/ | runbook |
| 2 | PLAN-41 | WS-05 | running | doc/development/screenshot-critique.adoc; web-app/scripts/dev-server.sh; web-app/src/lib/api/client.ts; web-app/src/lib/api/types.ts; web-app/src/lib/catalogs/tags.ts; web-app/src/lib/components/Combobox.svelte; web-app/src/lib/components/TagFilter.svelte; web-app/src/lib/components/shortcuts.ts; web-app/src/lib/directory/directory.ts; web-app/src/lib/documents/display.ts; web-app/src/lib/forms/CatalogPicker.svelte; web-app/src/lib/forms/DateTimeField.svelte; web-app/src/lib/forms/RenderedHtml.svelte; web-app/src/lib/forms/SchemaField.svelte; web-app/src/lib/forms/TableField.svelte; web-app/src/lib/forms/TagField.svelte; web-app/src/lib/forms/texts.ts; web-app/src/lib/templates/TriagePage.svelte; web-app/src/lib/views/configuration/CategoryOverview.svelte; web-app/src/lib/views/configuration/configuration.test.ts; web-app/src/lib/views/directory/TagFilter.svelte; web-app/src/lib/views/directory/TagsEditor.svelte; web-app/src/lib/views/documents/DocumentListColumn.svelte; web-app/src/main/resources/META-INF/audit-notary/messages/; web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties; web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties; web-e2e/tests/; web-mock/scripts/start-menu.sh; web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java; web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/TagFilter.java; web-mock/src/main/resources/scenarios/data/admin-configuration.json | runbook |
