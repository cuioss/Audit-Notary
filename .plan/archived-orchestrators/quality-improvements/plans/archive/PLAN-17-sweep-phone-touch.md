# PLAN-17: The 390 px pass of the accessibility sweep runs with touch emulation

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-17-sweep-phone-touch.md` and is queued as one row file, `queue/PLAN-17.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-06, handle-open item 5, proposal 1; owner point 165, revisited now that the sweeps
> read clean on `713ba5a`): "run the 390 px pass of the sweep with touch emulation, in the same `sweeps` project".

## Objective

The accessibility sweep checks every view at 390 px (nothing scrolls sideways, every control is a 44 px target, axe passes)
in the `sweeps` project, which uses `Desktop Chrome`: the viewport is narrow but the pointer is fine and hover works. The app
has rules that apply only to a coarse pointer (`web-app/src/styles/tokens.css:416`, the phone token block under
`(max-width: 767px), (pointer: coarse)`; `web-app/src/lib/components/AnswerScale.svelte:211`, `@media (hover: none) and
(pointer: coarse)`), and the one that names the pointer alone is never seen by the sweep. This plan makes that pass run with
a touch context, over the same rows, with no new test and no more run time.

## Deliverables

1. **The phone describe of the accessibility sweep runs with touch emulation.**
   - `web-e2e/tests/a11y-sweep.spec.js`, the `describe` "the phone, 390 px": its `test.use` gets `hasTouch: true` and
     `isMobile: true` beside `viewport: PHONE_VIEWPORT`, so that `(pointer: coarse)` and `(hover: none)` match and the
     meta viewport is honored. The rows, their titles, the three checks of the pass and the helpers do not change; no other
     `describe` of the file changes.
   - The plan runs ONLY that describe locally, on its own ports
     (`npx playwright test --project=sweeps -g "the phone, 390 px"` through the lane's resolved e2e command, with the
     `AUDIT_NOTARY_*` ports of `web-e2e/README.adoc` § Ports) and reads the result row by row. If the pass is clean, the
     plan ships. If a row fails because of the touch context, the plan does NOT fix the view and does NOT merge: it
     reports each failing row (view, check, the first lines of the error, the file the read points at) to the orchestrator
     as one finding message per cause and stops with the pull request open, because a merge would turn the next sweep run
     on `main` red on purpose-built evidence nobody has judged. A row that fails for a reason of the emulation itself (a
     helper that moves the mouse, a locator that needs a click instead of a tap) is a defect of the sweep and is fixed in
     the spec, in that file only, with the reason in the PR body.
   - Done when (holds at the merge commit): the phone describe of the sweep has the two options and passes locally in the
     `sweeps` project; the number of tests in the file is unchanged; the sweep target's other describes, its rows and its
     artifact are untouched.
   - Skills: none
   - Persona: module-tester
2. **The README says what the 390 px pass emulates.**
   - `web-e2e/README.adoc`, the row of `a11y-sweep.spec.js` (the sweep's passes, and the sentence at line 557 that names the
     phone at 390 px): the phone pass runs with `hasTouch` and `isMobile`, in the `sweeps` project (`Desktop Chrome`), at
     390 × 844 — not in the `phone` project (`Pixel 7`, 412 px wide), which runs `mobile.spec.js` only. One or two sentences,
     in the page's voice; the statement is checked against the spec as changed and against
     https://playwright.dev/docs/api/class-testoptions[Playwright: TestOptions] (`hasTouch`, `isMobile`), cited in the page.
   - Done when: the page and the spec agree (listed in the PR body: statement, where the spec carries it); the AsciiDoc
     validation and link check of `pm-documents:ref-asciidoc` report no new finding on the file.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- The plan changes `web-e2e/tests/a11y-sweep.spec.js` and `web-e2e/README.adoc`, nothing else: no view, no component, no style, no
  other test, no workflow, no dependency, NOT `.github/project.yml`, no change to `playwright.config.js` (the project
  stays `sweeps`/`Desktop Chrome`).
- A touch finding is reported, never absorbed: the plan neither widens a tolerance nor skips a row to make the pass green.
- Load the documentation skills BEFORE the README edit (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`) and `plan-marshall:persona-module-tester`
  for the spec. Every statement about Playwright keeps the documentation page it was checked against.
- One pull request, under 100 files (the plan changes two). Branch `chore/sweep-phone-touch`. The commit trailer is the one
  the lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the operator's rule of 2026-12-06, handle-open item 3):** the review bots stay on (no `skip-bot-review`).
  Every CodeRabbit comment is answered and resolved as `AGENTS.md` (Git Workflow, step 5) says; a review-body finding is
  disposed through the lane's `review-gate --disposition`. When `review-gate` answers `merge_allowed: true` with
  `all_handled`, `coderabbit` has reviewed THE MERGING HEAD (read at the provider, not an exemption), the checks are green,
  no thread is open and the local phone pass is clean, the plan hands the pull request to the merge queue itself
  (`gh pr merge --squash`, the queue merges) and stops at `MERGED`. If CodeRabbit has not reviewed the head, or the pass is not
  clean, the plan STOPS and reports it. A comment the plan is not sure about (not 100 %) is NOT guessed. The plan never
  touches `release.current-version`, never enables auto-merge any other way and never merges a second pull request.

## Claim Labels

- OBSERVED: `a11y-sweep.spec.js:232-233` has `test.describe('the phone, 390 px', …)` with `test.use({ viewport: PHONE_VIEWPORT })`
  and no `hasTouch` or `isMobile`; `PHONE_VIEWPORT` is `{ width: 390, height: 844 }` (`web-e2e/tests/helpers/a11y.js:49`) (read
  2026-12-06 at `8c9e8d2`).
  - verdict: corroborated | checked_at: 05b3bd127cff3f4a6b1665ef6c6ccbcd5c2352ea | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff --stat adc70ff 05b3bd1 over web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte, .claude reads empty (the merge changed only e2e-sweeps.yml, web-e2e/README.adoc and doc/specification/testing.adoc); a11y-sweep.spec.js:232-233, helpers/a11y.js:49, playwright.config.js:103-107, tokens.css:416 and AnswerScale.svelte:211 re-read at 05b3bd1
- OBSERVED: the `sweeps` project uses `devices['Desktop Chrome']` and the `phone` project `devices['Pixel 7']` with
  `testMatch: MOBILE` (`mobile.spec.js` only) (`web-e2e/playwright.config.js:101-107`, read 2026-12-06).
  - verdict: corroborated | checked_at: 05b3bd127cff3f4a6b1665ef6c6ccbcd5c2352ea | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff --stat adc70ff 05b3bd1 over web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte, .claude reads empty (the merge changed only e2e-sweeps.yml, web-e2e/README.adoc and doc/specification/testing.adoc); a11y-sweep.spec.js:232-233, helpers/a11y.js:49, playwright.config.js:103-107, tokens.css:416 and AnswerScale.svelte:211 re-read at 05b3bd1
- OBSERVED: `tokens.css:416` opens `@media (max-width: 767px), (pointer: coarse)` and `AnswerScale.svelte:211` opens
  `@media (hover: none) and (pointer: coarse)` (grep 2026-12-06); `mobile.spec.js:2873` already runs a coarse pointer at
  1024 px for the shell (read 2026-12-06).
  - verdict: corroborated | checked_at: 05b3bd127cff3f4a6b1665ef6c6ccbcd5c2352ea | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff --stat adc70ff 05b3bd1 over web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte, .claude reads empty (the merge changed only e2e-sweeps.yml, web-e2e/README.adoc and doc/specification/testing.adoc); a11y-sweep.spec.js:232-233, helpers/a11y.js:49, playwright.config.js:103-107, tokens.css:416 and AnswerScale.svelte:211 re-read at 05b3bd1
- HYPOTHESIS: `hasTouch: true` and `isMobile: true` together make Chromium match `(pointer: coarse)` and `(hover: none)` under
  `Desktop Chrome` — confirm/refute by the Playwright documentation (`class-testoptions`) and by one probe inside the sweep
  describe that reads `matchMedia('(pointer: coarse)').matches` (verify-at-outline; the probe is a throwaway kept in
  `.plan/temp/`, not committed).
  - verdict: unverifiable | checked_at: 05b3bd127cff3f4a6b1665ef6c6ccbcd5c2352ea | by: quality-improvements/analyze | rescoped: n/a | evidence: not checked in this step; the plan settles it at outline (web-e2e/README.adoc changed by #117 as well as #115, the claim concerns the spec and the run; the spec's README line numbers moved: the 390 px sentence is now at web-e2e/README.adoc:572 and :605)
- HYPOTHESIS: no helper of the phone pass moves the mouse in a way a touch context rejects (`openRow`, `settle`,
  `smallTargets`, `expectNoSidewaysScroll`, `expectNoSeriousViolations`) — confirm/refute at `web-e2e/tests/helpers/` and
  by the local run (verify-at-outline).
  - verdict: corroborated | checked_at: 3850bb3560d658e1839a397cdccb1c3ff68f48a9 | by: quality-improvements/analyze | rescoped: n/a | evidence: read at 3850bb3: helpers/a11y.js (grep for hover, mouse, matchMedia finds nothing), openRow a11y-sweep.spec.js:76-88 uses goto/expect/settle only, the phone loop :238-250 calls only expectNoSidewaysScroll, smallTargets, expectNoSeriousViolations; the 83 passing rows are the plan's own run, not re-run
- HYPOTHESIS: the number of rows of the phone describe is unchanged by the options (`ROWS`, `a11y-sweep.spec.js`) — confirm
  by the run's test count before and after (verify-at-outline).
  - verdict: corroborated | checked_at: 3850bb3560d658e1839a397cdccb1c3ff68f48a9 | by: quality-improvements/analyze | rescoped: n/a | evidence: read at 3850bb3: the diff 05b3bd1..3850bb3 adds no test and leaves the for (const entry of ROWS) loop at a11y-sweep.spec.js:238-250 untouched, so the row count cannot change; the run count (83 rows, 85 with two probes) is the plan's own and was not re-run

## Expected Surface

- OBSERVED: `web-e2e/tests/a11y-sweep.spec.js`
- OBSERVED: `web-e2e/README.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-16
- Overlaps with: PLAN-15 and PLAN-16 rewrite parts of `web-e2e/README.adoc`; this plan runs after both have landed and reads the lines they left. PLAN-13 (running) touches `doc/development/` only.
- Adjacent to: `web-e2e/tests/mobile.spec.js` and the `phone` project, which stay untouched; `playwright.config.js`, which stays untouched; the e2e-sweeps workflow, which PLAN-16 changes and this plan does not.

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-17-sweep-phone-touch.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
