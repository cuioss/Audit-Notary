# PLAN-14: The tailoring section of SAMM's configuration view

epic: configurable-content-implementation
workstream: WS-05

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

SAMM's view at `/settings/content/samm` shows the tailoring read-only. This plan makes it a section with a switch for each business function and security practice, saved with the rest of the view.

## Deliverables

1. **The section.** The business functions in the model's order, each with its security practices and a switch for each, as `configurable-content.adoc`, _SAMM's configuration view_, and its wireframe draw it. Switching a function off
   leaves its practices out and keeps their own switches, which are there again when it is switched on. With more than one pinned version a choice above the section selects the version; the default version is chosen.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
2. **What a change means.** The maximum achievable per business function and overall follows each switch before the save. A text says that a part left out counts as not performed, and that open assessments follow the change at once while released
   ones keep their tailoring.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The save.** The section is saved with the view, in the one act of PLAN-07, with its refusals: overtaken, no change, step-up, a violation named at its switch. The warning `FUNCTION_EMPTY` stands at its business function and refuses nothing. A user who may not change it sees it read-only.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The tests and the pages.** Unit tests of the switches, the versions and the maximum; end-to-end tests of a practice and a function switched off and on again, and of an overtaken save; the sweeps' rows; the concept, `web-app.adoc` and UC-SAMM-8 state
   what is built.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: module-tester

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every change to the look or the interaction goes through `/audit-notary-design`: its rules, its accessibility checklist and its
  screenshot critique, recorded in `doc/development/screenshot-critique.adoc`. Every text exists in English and German.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- **Rights are per content element** (AUN-AUTH-2, #297): an entry of `rights` names a content element, `configuration` or `catalogs`, never a repository. The section is changed with `administer-configuration` (`canConfigure` of PLAN-07).
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 35 files.

## Owner's Choices

1. The section has no save of its own (point 173, 2026-12-25).
2. The names of the parts are those of the model in the content language, as the concept says.

## Done when

- A function switched off and on again has the same practices left out as before, also after a save and a reload between the two.
- The maximum the section shows before the save equals the one the server answers after it.
- The section is operable by keyboard alone, and each switch names its part and its state to a screen reader.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the section and its texts are described in `category-samm.adoc`, _The Tailoring in SAMM's Configuration View_, and drawn in `doc/resources/diagrams/admin-module-view-samm.svg`, read at `cd9ad125`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: category-samm.adoc:218 describes the section and admin-module-view-samm.svg:162 draws it
- HYPOTHESIS: the generic view of PLAN-08 has a place for a section of a module's own; confirm at `web-app/src/lib/modules/` after its landing.
  - verdict: unverifiable | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: PLAN-08 has not landed: lib/modules holds the lens components, the grammars and registry.ts, no configuration view

## Expected Surface

- HYPOTHESIS: `web-app/src/lib/views/content/` (built by PLAN-07 and PLAN-08)
- OBSERVED: `web-app/src/lib/modules/`
- OBSERVED: `web-app/src/lib/samm/`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `web-app/src/main/resources/`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/use-cases/04-samm.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-08
- Waits for: step 7 of the epic `mock-becomes-the-server`, which serves, saves and scores the tailoring in the application, in the place of the mock
- Overlaps with: PLAN-15 in `web-app/src/lib/samm/`, the catalogue and the pages; PLAN-09 in the frame of the view.
- Adjacent to: the scores on the server (`ScoreCalculator`), which step 7 of `mock-becomes-the-server` builds.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-14-tailoring-section.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
