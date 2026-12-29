# PLAN-08: The configuration view of a module at `/settings/content/<element>`

epic: configurable-content-implementation
workstream: WS-04

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

Each module has parts, settings, catalogs and a display that an installation sets. AUN-WEB-13 gives each module one view, the only place where they
are edited; the Catalogs lens already shows a module catalog read-only and links to the configuration page for want of it. This plan builds the frame
of an element's view and the generic view of a module, for all four modules. SAMM's tailoring is edited by the plans of WS-05,
which follow this one; until then SAMM's view shows it read-only.

## Deliverables

1. **The mock's answers.** `GET` and `PUT /api/v1/admin/configuration/content/{element}` for the four modules, as their rows state: `value`, `schema`, `files`, `owner`,
   `warnings`, `head`, `readOnly`, and the refusals of the save. The history and the difference with `element` answer for each module, not for `samm` alone.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The frame of an element's view.** The page with the crumb below *Content*, the names of the files it writes, their history and differences by reuse of the
   configuration page's, the owner, the warnings, the sentence on the second writer, and the save of PLAN-07. A module without a file yet, one that is off and
   an unknown element each have their answer. `/settings/content/<element>` is listed in `canonical-addresses.json`, with a case in `return-cases.json` (AUN-WEB-3, _The Rule of the Form_).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The generic view of a module.** Generated from the registry: the display descriptor, each part with the states `used`, `shown` and `off`, the settings and the
   catalogs with their entries. A state that another part forbids is not offered, and the view says why. An entry of a catalog is switched off and never
   removed. SAMM's view shows the pinned versions, their language variants and the tailoring read-only.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The link of the Catalogs lens.** A module catalog links to its module's view (`EntryListColumn.svelte`, `CONFIGURATION_ADDRESS`, which leads to the configuration page today), for a user who may open it; for another user the text
   says who sets it.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
5. **The tests and the pages.** Unit tests of the generated form for the four modules and of each rule between parts; end-to-end tests of a part switched off, a catalog entry
   renamed in both languages and an overtaken save; the sweeps' rows; the pages state what is built.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: module-tester
6. **The owed screenshot critiques.** `doc/development/screenshot-critique.adoc` names three parts of the pickers as not seen, and two more parts have no critique (owner,
   2026-12-25). Two sweep rows come first, because no row opens these lists: the grouped list of a catalog picker over several catalogs (_Depends on_ of the service catalog) and the open
   person picker. Then one run captures and judges: the open list of a catalog picker, of one catalog and grouped; a field that holds a retired entry; the open person picker,
   also narrowed by a tag; the tag field in a document form; the Catalogs lens with the link of deliverable 4. A defect the run finds is fixed here when it is small, and handed on
   by the landing message otherwise.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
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
- **Rights are per content element** (AUN-AUTH-2, #297): an entry of `rights` names a content element, `configuration` or `catalogs`, never a repository. The views and their links ask `canConfigure` of PLAN-07, and the Catalogs lens asks for `administer-catalogs` on `catalogs`.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 95 files, the critiques included. Above 100: the mock with its rows and the frame first, then the module views with the critiques.

## Owner's Choices

1. SAMM's tailoring is shown read-only here; its switches are PLAN-14. The save of this view is the request that step 7 of `mock-becomes-the-server` extends (PLAN-13, transferred), so `settings.tailoring` is part of `value` and is listed in
   `readOnly` until then.
2. The review intervals of a threat model are no setting (concept, _Open Questions_).

## Done when

- Each of the four modules opens its view, and a save of one writes its own file only.
- A part that another part in use relies on cannot be switched off in the view, and the mock refuses the same change with the code of the register.
- The history of each view lists the commits of its file only.
- Without `administer-configuration` the views and their links are not offered, and the address gives the answer of the register.
- `screenshot-critique.adoc` holds a capture and an answer for each of the five owed parts, at 1440, 1024 and 390 px, light and dark, English and German; none of its rows says _Not seen_ for them.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the mock answers `history?element=` and `diff?…&element=` for `samm` and `test-note` only (`admin-configuration-history-element-*.json`), read at `fe938f4f`.
  - verdict: corroborated | checked_at: 1af61934bf7f4738b8b4927abcabd38c495dda28 | by: configurable-content-implementation/next | rescoped: n/a | evidence: history fixtures exist for samm and test-note only
- OBSERVED: the four `module-*.json` of the mock hold the content of the module files.
  - verdict: corroborated | checked_at: b8dc4c323d7a3d846ada8949f7a3f95684e1a25e | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: data/module-samm, -threat-models, -incident-reports and -isms.json hold display, parts, settings and catalogs; LabelsTest.java:43-46
- HYPOTHESIS: the schema form of the web app draws the parts and the catalog entries without a new kind of field — confirm at `web-app/src/lib/forms/schema.ts`.
  - verdict: unverifiable | checked_at: b8dc4c323d7a3d846ada8949f7a3f95684e1a25e | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: schema.ts:13-27 has table and section, table columns drop nested sections (:540-543); whether that suffices is for the run
- OBSERVED: the open catalog picker, the held retired entry and the person picker are marked _Not seen_ in `screenshot-critique.adoc`, _The Pickers and the Person Tags_, and
  `sweep-views.js` opens the list of the owner team only, read at `cd9ad125`.
  - verdict: corroborated | checked_at: b8dc4c323d7a3d846ada8949f7a3f95684e1a25e | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: screenshot-critique.adoc:200-233 marks the three parts Not seen; sweep-views.js:91-97 and :424-432 open the owner team list only

## Expected Surface

- OBSERVED: `web-mock/src/main/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- HYPOTHESIS: `web-app/src/lib/views/content/` (new or to be confirmed before the edit)
- OBSERVED: `web-app/src/lib/modules/`
- OBSERVED: `web-app/src/lib/configuration/`
- OBSERVED: `web-app/src/lib/views/catalogs/EntryListColumn.svelte`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `web-app/src/lib/routes.ts`
- OBSERVED: `web-app/src/lib/views/AppRouter.svelte`
- OBSERVED: `web-app/src/test/return-cases.json`
- HYPOTHESIS: `web-app/src/lib/forms/` (only for a defect the critique finds)
- OBSERVED: `web-app/src/main/resources/`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-07
- Waits for: step 12 of the epic `mock-becomes-the-server`, which serves these requests in the application; deliverable 1 is read again against it
- Overlaps with: PLAN-09, which uses the frame.
- Adjacent to: SAMM's tailoring section (WS-05).

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-08-view-of-a-module.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
