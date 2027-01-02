# PLAN-16: The trend, the comparison and the gaps follow the tailoring

epic: configurable-content-implementation
workstream: WS-05

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

Two assessments may have been taken with different tailorings. They are compared on one scale, and the reader is told (AUN-SAMM-5). This plan brings the maximum and the notice into the reports and takes the parts left out from the gaps.

## Deliverables

1. **The trend and the comparison.** Both show the maximum achievable of each point and side and, when `tailoringDiffers` is not empty, a notice that names the security practices. A practice left out on one side has no score and no difference
   there, and the page says why. A chart shows the same in its table.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
2. **The gaps and the summary.** The gap list has no left-out practice and offers no risk for one; for a released assessment its recorded tailoring decides. A risk made from an earlier gap keeps its origin and its link. The card of the
   reports and the overview of the lens show the maximum beside the score.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The tests and the pages.** Unit tests of the notice, of a practice without a side and of the gaps; end-to-end tests of a comparison and a trend with different tailorings; the sweeps' rows; the concept states that the tailoring is built in the web app and
   its _Implementation Order_ goes.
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
- **Addresses:** an assessment stands at `/samm/scope/<scope>/assessment/<assessment>`, both ids ULIDs; a link to a practice is `samm/scope/<scope>/assessment/<assessment>/practice/<id>` (PLAN-06, #301 and #327). Addresses are written with `formatAddress`. The tests take addresses from `web-e2e/tests/helpers/samm.js` and the ids of the scope Payments from `samm-ids.js` there, `web-app/src/lib/test/sammIds.ts` and `SammIds.java`.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 40 files.

## Owner's Choices

1. The gap list does not list a left-out practice, and a risk of a practice left out later is not marked (points 177 and 178, 2026-12-25).

## Done when

- A comparison and a trend over different tailorings name every practice whose tailoring differs, and none when they are equal.
- The gap list of a released assessment is the same before and after a change of the tailoring.
- `category-samm.adoc` has no part of the tailoring left that the web app does not show; what the server still owes is named.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the views are `SammCompareView.svelte`, `SammTrendView.svelte` and `GapsSection.svelte`, read at `cd9ad125`.
  - verdict: corroborated | checked_at: 44a8af38b1fd22a35a09d1111b1c8094ffeabb39 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: views/reports/SammCompareView.svelte, SammTrendView.svelte and views/samm/GapsSection.svelte exist
- OBSERVED: only assessments of different model versions are refused by the comparison (`MODEL_VERSIONS_DIFFER`), read at `cd9ad125`.
  - verdict: corroborated | checked_at: 44a8af38b1fd22a35a09d1111b1c8094ffeabb39 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: api/errors.ts:175 and SammCompareView.svelte:152 know only the refusal for the model version

## Expected Surface

- OBSERVED: `web-app/src/lib/reports/`
- OBSERVED: `web-app/src/lib/views/reports/`
- OBSERVED: `web-app/src/lib/views/samm/`
- OBSERVED: `web-app/src/lib/samm/`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `web-app/src/main/resources/`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/use-cases/04-samm.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-15
- Waits for: step 7 of the epic `mock-becomes-the-server`, as PLAN-15 does
- Overlaps with: PLAN-14 and PLAN-15 in the catalogue and the pages.
- Adjacent to: the scores on the server (`ScoreCalculator`), which step 7 of `mock-becomes-the-server` builds.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-16-reports-follow-the-tailoring.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
