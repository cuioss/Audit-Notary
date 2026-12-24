# PLAN-08: The configuration view of a module at `/settings/content/<element>`

epic: configurable-content-implementation
workstream: WS-04

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

Each module has parts, settings, catalogs and a display that an installation sets. AUN-WEB-13 gives each module one view, the only place where they
are edited; the Catalogs lens already shows a module catalog read-only and links to the configuration page for want of it. This plan builds the frame
of an element's view and the generic view of a module, for all four modules. SAMM's tailoring is a section of its own that waits for the owner's
answers (WS-05); until then SAMM's view shows it read-only.

## Deliverables

1. **The mock's answers.** `GET` and `PUT /api/v1/admin/configuration/content/{element}` for the four modules, as their rows state: `value`, `schema`, `files`, `owner`,
   `warnings`, `head`, `readOnly`, and the refusals of the save. The history and the difference with `element` answer for each module, not for `samm` alone.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The frame of an element's view.** The page with the crumb below *Content*, the names of the files it writes, their history and differences by reuse of the
   configuration page's, the owner, the warnings, the sentence on the second writer, and the save of PLAN-07. A module without a file yet, one that is off and
   an unknown element each have their answer.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The generic view of a module.** Generated from the registry: the display descriptor, each part with the states `used`, `shown` and `off`, the settings and the
   catalogs with their entries. A state that another part forbids is not offered, and the view says why. An entry of a catalog is switched off and never
   removed. SAMM's view shows the pinned versions, their language variants and the tailoring read-only.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The link of the Catalogs lens.** A module catalog links to its module's view (`EntryListColumn.svelte:127-135`), for a user who may open it; for another user the text
   says who sets it.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
5. **The tests and the pages.** Unit tests of the generated form for the four modules and of each rule between parts; end-to-end tests of a part switched off, a catalog entry
   renamed in both languages and an overtaken save; the sweeps' rows; the pages state what is built.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: module-tester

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
- **Size:** about 90 files. Above 100: the mock with its rows and the frame first, then the module views.

## Owner's Choices

1. SAMM's tailoring is shown read-only until the owner has answered the points 172, 173 and 176 to 178 of the register (WS-05).
2. The review intervals of a threat model are no setting (concept, _Open Questions_).

## Done when

- Each of the four modules opens its view, and a save of one writes its own file only.
- A part that another part in use relies on cannot be switched off in the view, and the mock refuses the same change with the code of the register.
- The history of each view lists the commits of its file only.
- Without `administer-configuration` the views and their links are not offered, and the address gives the answer of the register.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the mock answers `history?element=` and `diff?…&element=` for `samm` and `test-note` only (`admin-configuration-history-element-*.json`), read at `fe938f4f`.
  - verdict: corroborated | checked_at: 4fe2140efb2c581512dfc56b31b2e8eab548ebbd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: config-admin.json:282-342: samm and test-note, and nope for the refusal
- OBSERVED: the four `module-*.json` of the mock hold the content of the module files.
  - verdict: corroborated | checked_at: 4fe2140efb2c581512dfc56b31b2e8eab548ebbd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: the four module-*.json hold display, parts, settings, catalogs and labels
- HYPOTHESIS: the schema form of the web app draws the parts and the catalog entries without a new kind of field — confirm at `web-app/src/lib/forms/schema.ts`.
  - verdict: unverifiable | checked_at: 4fe2140efb2c581512dfc56b31b2e8eab548ebbd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: not settled by reading; the run confirms it at forms/schema.ts

## Expected Surface

- OBSERVED: `web-mock/src/main/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- HYPOTHESIS: `web-app/src/lib/views/content/` (new or to be confirmed before the edit)
- HYPOTHESIS: `web-app/src/lib/modules/` (new or to be confirmed before the edit)
- OBSERVED: `web-app/src/lib/configuration/`
- OBSERVED: `web-app/src/lib/views/catalogs/EntryListColumn.svelte`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `web-app/src/main/resources/`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-07
- Overlaps with: PLAN-09, which uses the frame.
- Adjacent to: SAMM's tailoring section (WS-05).

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-08-view-of-a-module.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
