# PLAN-05: The rail, the phone bar, the palette and the go-to keys read one list from the configuration

epic: configurable-content-implementation
workstream: WS-03

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The web app holds its lenses as constants (`LENSES` in `routes.ts`, `RAIL_GROUPS` in `shell/nav.ts`) and gathers every document category under one
entry, *Documents*. This plan serves the list from the configuration (`GET /api/v1/rail`) in the mock and lets the four places read it, so
that a module that is switched off has no entry and each document category has its own. The addresses stay as they are; PLAN-06 changes them.

## Deliverables

1. **The mock serves the rail.** `rail` is part of the value of every configuration the mock serves, complete, beside the schema that has it already;
   `GET /api/v1/rail` answers groups, entries, display and address as its row says, from the configuration, the module files, the document
   categories and the rights of the profile. States: a module off, a document category with a place of its own, one that no group lists, a group
   without an entry, a user who may read one element only, an icon outside the set.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The module registry of the web app.** One entry per module: its view, the grammar of its addresses, its parts and settings, its
   configuration view. The shell finds a module's view through it.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **One list, four readers.** `NavRail`, `BottomBar`, `CommandPalette` and the go-to keys read one store of the list, with the fixed lenses at their fixed places; the
   first four entries stand in the phone bar. The store reads again on `configuration-applied` and when the session is read again. While the
   first read is under way, and when it failed, the fixed lenses are there and the failure is said once. An entry draws the name, the icon and the
   description of its descriptor as `configurable-content.adoc`, _Rail, Phone Bar and Search_, states.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The tests.** Unit tests of the store and of the four readers for each state; end-to-end tests of the rail, the phone bar, the palette and the keys with
   a module off and a document category placed among the modules; the axe rows of the sweeps for a rail with a long name in both languages.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. **The pages.** The row of the request, `web-app.adoc` (AUN-WEB-3, AUN-WEB-9), `configurable-content.adoc` (what is built), `visual-design.adoc`, the
   design skill and the READMEs of the three modules. The catalogue keys `lens.*` of the modules go when nothing reads them.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
6. **The failures of a lens.** Three behaviours of the lenses change (owner, 2026-12-25). A lens shows every read that failed, each with its own sentence and
   the name or id of what it could not read; today seven views collect their failures and show the first or a chosen one (`CatalogsView`, `DocumentsView`, `IncidentsView`,
   `IsmsView`, `RisksView`, `SammView`, `ThreatModelsView`). One *Try again* repeats the reads that failed. A retry that fails again with the same text is announced again, as
   `CatalogsView` and `ProfileView` do already. `TagsUnread` gets the place the focus goes to from the column that draws it, and no longer looks for its list in the DOM.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, pm-dev-frontend:jest-testing
   - Persona: implementer

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request. When the count passes it, the cut is the one _Size_ names, one part merged after the other.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every change to the look or the interaction goes through `/audit-notary-design`: its rules, its accessibility checklist and its
  screenshot critique, recorded in `doc/development/screenshot-critique.adoc`. Every text exists in English and German.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 100 files: 80 for deliverables 1 to 5 and 20 for deliverable 6. Count before the first commit. Above 100, deliverable 6 is a pull request of its own and
  is merged first; it shares no file with the mock. If the rest is still above 100: the mock with its rows, then the web app.

## Owner's Choices

1. The rules of the rail are those of the concept: the fixed places, the default place of an entry no group lists, the first four in the phone bar.
2. The document categories keep the address `/categories/{category}` until PLAN-06.

## Done when

- A state of the mock with the threat models switched off shows no entry for them in the rail, the phone bar, the palette and the go-to keys, and their address opens the answer for an unknown address.
- Each generic document category has an entry of its own; the entry *Documents* is gone.
- Neither `LENSES` nor `RAIL_GROUPS` names a module.
- After `configuration-applied` the four places show the new order without a reload.
- With two reads of one lens failing, both failures are on the page, in each of the seven views; a read that succeeds takes its own sentence away and no other.
- A second failure with the same text reaches the live region again, in each of the seven views, and the focus stays on the act.
- `TagsUnread.svelte` holds no `querySelector` and no walk over `parentElement`; after a retry that succeeds the focus goes where it goes at `cd9ad125`.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the row `GET /api/v1/rail` is `PROVISIONAL` and "not answered by the mock or the application yet" (`rest-api.adoc:170-196`), read at `fe938f4f`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: rest-api.adoc:178-200, PROVISIONAL and not answered by the mock or the application; no /rail in web-mock/src or audit-notary/src/main
- OBSERVED: `admin-configuration.json` has `rail` in its schema and not in its `value`; the four `module-*.json` hold `display`, `parts`, `settings`, `catalogs` and `labels`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: rail is in the schema and not among the 12 keys of the value; the four module-*.json hold module, display, parts, settings, catalogs, labels
- OBSERVED: the lens of the incident reports has the id `incidents`, and the module the id `incident-reports`; the registry maps them until PLAN-06.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: routes.ts:15 and api/types.ts:77 say incidents; module-incident-reports.json:2 says incident-reports
- OBSERVED: seven lens views keep `failures` per read and derive one `failure` from it, and `TagsUnread.svelte` finds its list with `parentElement` and `querySelector`, read at `cd9ad125`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: failures and one derived failure in seven views; TagsUnread.svelte:41-60 walks the DOM
- OBSERVED: `TagsUnread` is drawn by five columns: `DocumentListColumn`, `YearColumn`, `DocumentsColumn`, `RiskListColumn` and `ServiceColumn`, read at `cd9ad125`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: DocumentListColumn:227, YearColumn:147, DocumentsColumn:174, RiskListColumn:297, ServiceColumn:128

## Expected Surface

- OBSERVED: `web-mock/src/main/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/shell/`
- OBSERVED: `web-app/src/lib/routes.ts`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `web-app/src/lib/test/`
- OBSERVED: `web-app/src/main/resources/`
- OBSERVED: `web-app/src/lib/components/TagsUnread.svelte`
- OBSERVED: `web-app/src/lib/components/TagsUnread.test.ts`
- OBSERVED: `web-app/src/lib/views/catalogs/CatalogsView.svelte`
- OBSERVED: `web-app/src/lib/views/documents/`
- OBSERVED: `web-app/src/lib/views/incidents/`
- OBSERVED: `web-app/src/lib/views/isms/`
- OBSERVED: `web-app/src/lib/views/samm/SammView.svelte`
- OBSERVED: `web-app/src/lib/views/threats/`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- OBSERVED: `web-app/README.adoc`
- HYPOTHESIS: `web-app/src/lib/modules/` (new or to be confirmed before the edit)
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`

## Dependencies and Sequencing

- Depends on: PLAN-01, PLAN-03
- Overlaps with: PLAN-04 in `configurable-content.adoc`; every later plan of the web app.
- Adjacent to: the request on the server, which waits for the rights and the session of Token Sheriff.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-05-rail-from-the-configuration.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
