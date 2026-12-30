# PLAN-15: The assessment asks and scores the parts in use

epic: configurable-content-implementation
workstream: WS-05

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The lens SAMM asks every question of the model. This plan lets it follow the tailoring (AUN-SAMM-5, AUN-SAMM-8): a part left out is neither shown nor asked, the scores count it as 0 and stand beside the maximum achievable, and a
released assessment keeps the tailoring it recorded.

## Deliverables

1. **The form.** The practice list, the sheet and the progress show the security practices in use only. Saved answers of a left-out practice are never sent as removed; they are there again when it is switched on. An assessment with
   no practice in use says so.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
2. **The change while an assessment is open.** On `configuration-applied` the sheet reads the tailoring again and follows it. An unsaved answer of a practice that has just been left out is not lost without a word: the page says what happened, and the
   focus goes to the next practice in use when the open one is gone.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The scores.** `scores.ts` counts a left-out practice 0 in the business function and overall averages and computes the maximum achievable; every place that shows one of the two scores shows its maximum. A practice score does not change.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The release.** The release view names the parts left out, which the release records; a released assessment is shown with its recorded tailoring, whatever is in force. The targets of a scope neither show nor ask the target of a left-out
   practice and keep it.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
5. **The tests and the pages.** Unit tests of the scores against the figures of the server, unrounded; end-to-end tests of a practice left out while its sheet is open, of its answers after it is switched on again, and of a release; the sweeps' rows; the pages
   state what is built.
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
- **Rights are per content element** (AUN-AUTH-2, #297): an entry of `rights` names a content element, `configuration` or `catalogs`, never a repository. A right on SAMM is one on the element `samm`.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 55 files.

## Owner's Choices

1. The target of a left-out practice stays, hidden and counted 0 (point 176, 2026-12-25).
2. The release asks for no completeness (AUN-SAMM-4); the tailoring adds no such check.

## Done when

- No question, target or progress figure of a left-out practice is on a page of an open assessment.
- Leaving a practice out and switching it on again shows its saved answers unchanged.
- The live scores and maxima of the sheet equal those of the server for every state of the archived PLAN-13, which step 7 of `mock-becomes-the-server` takes over.
- A released assessment shows the same scores before and after a change of the tailoring.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `web-app/src/lib/samm/scores.ts` averages every practice of the model and knows no tailoring, read at `cd9ad125`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: samm/scores.ts averages every practice and function of the model, with no tailoring input
- OBSERVED: the handler of `configuration-applied` does not read an open sheet again (`rest-api.adoc`, _The Tailoring_), read at `cd9ad125`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: stores/app.ts:96-102 clears the models and reads session and status again, not the sheet
- HYPOTHESIS: a save of the sheet sends one practice and not the whole assessment, so hidden answers are not touched; confirm at `controller.svelte.ts` and `PracticeSheet.svelte`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: PracticeSheet.svelte:206-212 sets the part, controller.svelte.ts:527-529 and :609-617 send that one part with the changed fields only

## Expected Surface

- OBSERVED: `web-app/src/lib/samm/`
- OBSERVED: `web-app/src/lib/stores/app.ts`
- OBSERVED: `web-app/src/lib/views/samm/`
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

- Depends on: PLAN-08
- Waits for: step 7 of the epic `mock-becomes-the-server`, which serves, saves and scores the tailoring in the application, in the place of the mock
- Overlaps with: PLAN-14 and PLAN-16; the three run one after the other.
- Adjacent to: the scores on the server (`ScoreCalculator`), which step 7 of `mock-becomes-the-server` builds.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-15-assessment-follows-the-tailoring.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
