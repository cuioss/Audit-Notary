# PLAN-13: The mock serves, saves and scores the SAMM tailoring

epic: configurable-content-implementation
workstream: WS-05

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

An installation leaves out business functions and security practices of SAMM (`category-samm.adoc`, _Tailoring_). The mock's module file leaves Threat Assessment out already, and nothing reads it. This plan
writes the owner's answers of 2026-12-25 into the register and lets the mock serve the tailoring, save it with SAMM's configuration and carry it in every score response, so that the views of PLAN-14 to PLAN-16 have
something to draw.

## Deliverables

1. **The register follows the owner's answers.** Point 172: `GET /api/v1/samm/tailoring` reports each security practice's own switch (`off`) apart from the exclusion its business function causes, so that
   switching the function on again restores the switches; the member's name is chosen here and the rule "a function that is `off` has every practice `off`" goes. Point 173: the row
   `PUT /api/v1/admin/modules/samm/tailoring` goes; the tailoring is saved as `settings.tailoring` of `PUT /api/v1/admin/configuration/content/samm`. Points 176 to 178 are stated as decided: the target of a
   left-out practice stays, hidden and counted 0; the gap list does not list the practice; the tailoring recorded at the release decides for a released assessment; a risk keeps its `origin` and is not marked. The
   specification, the concept and UC-SAMM-8 say the same.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **The tailoring is read and saved.** The mock answers `GET /api/v1/samm/tailoring` from its module file, for `read` on `samm-assessments` or `administer-configuration`. The save of SAMM's configuration takes a changed
   `settings.tailoring`; `readOnly` no longer lists it. A function without a practice in use is saved and gives the warning `FUNCTION_EMPTY`, as on the server. Refusals: an id the version does not have, a missing entry, a version that is not pinned.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **The scores carry it.** The scope, the assessment, the trend, `GET /api/v1/reports/samm-trend`, the comparison and the summary of the reports carry `maximum`, `tailoring` and `tailoringDiffers` as their rows
   state, and the figures follow the rule of AUN-SAMM-5: a left-out practice counts 0 in the averages. States: a practice left out, a business function left out, a tailoring changed while an assessment is open, two released assessments
   with different tailorings, an installation with everything in use.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
4. **The tests.** One test computes every score, maximum and difference of the served responses from the answers, the model and the tailoring, and compares them unrounded. Tests of each refusal and of the
   open assessment that follows a save while the released one stays.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: module-tester

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- The lens SAMM must stay correct with the new figures: it draws no maximum and no notice yet, and shows a left-out practice as unanswered with 0 until PLAN-15. If a view states something false meanwhile,
  the default state of the mock has everything in use and the tailored states are profiles of their own.
- **Size:** about 75 files, most of them data of the mock. Above 100: the register and the tailoring's requests first, then the scores.

## Owner's Choices

1. The points 172, 173 and 176 to 178 are decided as deliverable 1 states them (2026-12-25).
2. The mark of a practice that is left out by its function is named here; the proposal is `excluded: true` beside `off`.

## Done when

- `GET /api/v1/samm/tailoring` answers a function that is off with the own switch of each of its practices unchanged.
- No page names `PUT /api/v1/admin/modules/samm/tailoring`, and the points 172, 173 and 176 to 178 are no longer listed for the owner.
- With Threat Assessment left out, the maximum of Design is 2.0 and the overall maximum 2.8, unrounded.
- The test that computes the scores fails at the base of the branch and passes at the head.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `module-samm.json` marks `ta` of `v2.2.0` with `"off": true`, and no file of the mock holds `tailoringDiffers`, read at `cd9ad125`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: module-samm.json:52, practice ta off true; no tailoringDiffers in web-mock
- OBSERVED: the points and the questions for the owner are in `rest-api.adoc`, _Decided provisionally for the SAMM tailoring_, read at `cd9ad125`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: rest-api.adoc:9545 and the points after it
- OBSERVED: the server validates `settings.tailoring` of the module file (`ModuleFileReader.java`) and has no SAMM request, read at `cd9ad125`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: ModuleFileReader.java:133 and :158; no SAMM request among the resources of audit-notary/src/main
- OBSERVED: the server reads `off` of a function and of each practice apart from each other, so the format holds point 172 already; a function that is off, or whose practices are all off, gives the warning
  `FUNCTION_EMPTY` (`ModuleFileReader.function`), read at `cd9ad125`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: ModuleFileReader.java:201; ViolationCode.java:83, a warning

## Expected Surface

- OBSERVED: `web-mock/src/main/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/use-cases/04-samm.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-08
- Overlaps with: PLAN-09, PLAN-10 and PLAN-12 in the mock and in `rest-api.adoc`.
- Adjacent to: the scores on the server (`ScoreCalculator`), which are not built; the mock serves them.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-13-tailoring-in-the-mock.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
