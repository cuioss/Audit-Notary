# PLAN-23: The leftovers of the last landings are fixed in one small change

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-23-residue-fixes.md` and is queued as one row file, `queue/PLAN-23.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-08, `handle-open`, item 3 of 3: 'a minimal plan for the three and other left-vers
> that is run as a runbook-lane command'); the scope was chosen by the operator from four groups: the three items of the
> Watch 'PLAN-22 residue' (a to c), the rest of that Watch, the one-line false statements still in the ledger, and the
> phone-pass guard. Not taken, and staying in the ledger: the forced-colors sweep question, the not-seen rendering checks,
> the kit minors of the Watch 'PLAN-12 residue' (a) to (c), the latent minors of the Watch 'PLAN-11 residue' (d), the focus
> ring of `TriagePage.svelte`, 'Add row' and the zone hint, the Owner-role mock route, the PLAN-15 documentation minors
> M-1 to M-6, and everything of PLAN-20 and PLAN-21's residue.

## Objective

Three statements in the documentation are false or stale after the last landings (the configuration form is "the one user"
of the heading variant of `Disclosure`; "341 tests" for the accessibility sweep; one workflow with two durations side by
side), and so are three one-line statements in comments and a page; two small things in the code of the fold are worth
doing (the effect that opens a folded section runs in every field of every form; one piece of state in `Disclosure` that
the bound `expanded` makes redundant); the phone pass of the sweeps asserts nothing about the touch emulation it relies on.
They are fixed in one pull request. Nothing here changes what a person sees: the other forms and the six other users of
`Disclosure` render as before.

## Deliverables

1. **Four documentation statements agree with the code and the runs, and nowhere else says the old thing.**
   - (a) `doc/concepts/visual-design.adoc`, the paragraph on the heading variant of `Disclosure` (about lines 249 to 260):
     "The configuration form is the one user" is false: `web-app/src/lib/views/categories/CategoryEditorView.svelte` renders
     `<Disclosure heading={2}>` (since #94). Say "a user" or name both, and keep the sentence on `foldSections` as it is.
   - (b) `doc/specification/rest-api.adoc` (about line 7891): "(341 tests)" for `a11y-sweep.spec.js` is stale since #124 added
     one row of `SHELL_VIEWS` that the four per-row passes read. Count the tests of that file from the Playwright listing of
     the `sweeps` project (a listing, not a run: `npx playwright test --list --project=sweeps` in `web-e2e`, filtered to the
     file) and write the figure with what it counts, or drop the figure when it cannot be listed. The count is a measurement
     of the day: say it is.
   - (c) Two durations for one workflow: `doc/concepts/web-app.adoc` (about line 474) and `doc/specification/rest-api.adoc`
     (about line 7890) say the sweep target "took 39 min 10 s at two shards on CI"; `doc/development/README.adoc` (the CI
     table row of `e2e-sweeps.yml`, about line 171) says "about 41 to 45 minutes (the sweeps job)" from the push runs
     `47956734685` and `48026453758`. The push run `48094361024` (`9f5eabe`, read on 2026-12-08) shows the wall time of the
     shards at 28 min 46 s and the run at 30 min 35 s. Read the three runs again with `ci checks logs --scope full`, say for
     each figure what it measures (the sweeps job span, the wall time of the shards, the run), keep every figure with its run
     id, and make the three pages agree or point at one of them. A figure comes from a run the page cites, never from memory.
   - (d) `doc/development/README.adoc` (about lines 418 to 426, the paragraph on where to read a slow Vitest test): the last
     sentence "A log without a time above 7.5 s has no test above 7.5 s" is false read literally, because the line of a
     file carries its own duration too (the page cites a file line of 25,582 ms and file totals of 10 to 56 s); it holds only
     for the indented lines of single tests described at the start of the paragraph. Make the sentence say that, or drop it.
   - The agreement read, done last over the changed set of this deliverable: search `doc/`, `web-app/README.adoc`,
     `web-e2e/README.adoc`, `README.md`, `AGENTS.md` and `.claude/skills/` for any remaining statement that (i) the
     configuration form is the only or first user of the heading variant, (ii) the sweep file has a fixed number of tests,
     (iii) the sweep target took 39 min 10 s, (iv) a log without a time above 7.5 s has no test above it. Fix each hit in a
     file this plan changes; a hit in another file is listed in the pull request body and in the inbox message, not edited.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
2. **The fold of the form kit does its work only where a form folds, and says where its call must not come from.**
   - (a) `web-app/src/lib/forms/SchemaField.svelte` (about lines 87 to 111): the `problems` derivation and the first
     `$effect` (the one that opens a folded section for a problem it did not show before) run in every field of every
     `SchemaForm`, not only in a folded section. Make them run only when the field is a folded section (the derivation reads
     `form.problemsWithin` only when `folded`, or the effect returns first), with no change of what a folded section does:
     the tests of `SchemaForm.test.ts` and `configuration.test.ts` that pin it pass without an edit. A new test pins the
     guard: a form that folds nothing does not ask the form context for the problems of its fields (a spy on the context, or
     a count of calls through a test form), and it fails against the unguarded code; the plan runs it against `9f5eabe` first
     and reports that it failed.
   - (b) `web-app/src/lib/forms/SchemaForm.svelte` (about line 272): `focusField` calls `flushSync()` when it opened a folded
     section. Read Svelte's documentation of `flushSync` (https://svelte.dev/docs/svelte/svelte#flushSync) and write one
     comment that says what the function may not be called from, with the page it was read at, or restructure the call so the
     question does not arise (`tick`); a claim about Svelte that the page does not carry is not made.
   - (c) `web-app/src/lib/components/Disclosure.svelte` (about lines 48 to 53): `toggled` is a second piece of state beside
     the bindable `expanded` (`shown = expanded ?? toggled ?? open`). HYPOTHESIS: `expanded = $bindable(open)` carries the same
     behaviour for a holder that does not bind it (Svelte keeps the local value when a bindable prop is not bound:
     https://svelte.dev/docs/svelte/$bindable), so `toggled` can go. Confirm or refute at that file and by the `Disclosure`
     tests in `components.test.ts` (they pass without an edit); when the hypothesis fails, leave the code as it is and say why
     in the pull request body. The six other users of `Disclosure` (`RiskListColumn`, `DocumentListColumn`, `DiffRecord`,
     `CategoryEditorView`, `PracticeSheet`, `SammCompareView`) render byte for byte as before.
   - The look is unchanged, so no screenshot critique is owed; the lane states that in the pull request body, and the
     project skill `/audit-notary-design` is read before the first edit of a `.svelte` file (its rule).
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **The end-to-end specs say what is true, share one toggle locator and guard the phone emulation.**
   - (a) The toggle locator of a folded section (`section[data-pointer="…"] .disclosure__toggle`) is repeated in
     `web-e2e/tests/configuration.spec.js` (about line 152), `mobile.spec.js` (about line 2568) and `forced-colors.spec.js`
     (about line 209): one helper `toggleOf(page, pointer)` in `web-e2e/tests/helpers/configuration.js` returns it, and the
     three places use it; `openSection` and `openAllSections` use it too.
   - (b) The phone pass of `web-e2e/tests/a11y-sweep.spec.js` (the `the phone, 390 px` block, about lines 236 to 249) sets
     `hasTouch` and `isMobile` and asserts nothing about them: add one test in that block that asserts, in the phone context,
     that `window.matchMedia('(pointer: coarse)')` and `window.matchMedia('(hover: none)')` match (HYPOTHESIS, confirm at the
     first run of the test: the lane's earlier probe on `3850bb3` showed that they match), and one negative control for
     `expectNoSidewaysScroll` (`web-e2e/tests/helpers/a11y.js`, about lines 117 to 124): a page with an element wider than the
     screen makes the helper fail under `isMobile`, shown by a test that expects the failure (the keyboard pass of the same file
     builds its negative control from an injected page; mirror how it does that). No new view check and no new row.
   - (c) `web-e2e/tests/helpers/a11y.js` (about line 48): the comment above `PHONE_VIEWPORT` says "the Pixel 7 of the `phone`
     project", false since #118 (the pass runs in the `sweeps` project, at 390 px; the Pixel 7 is the device of `mobile.spec.js`).
     Say what is true, and state the width of the Pixel 7 only if it is read from Playwright's device descriptor with the
     source named.
   - (d) `web-e2e/pom.xml` (about lines 25 and 26): the comment says the ports of `web-e2e/tests/helpers/ports.js` "(5173 and
     7420) apply"; in a linked Git worktree an unset base is the default plus the offset of the worktree
     (`web-e2e/tests/helpers/ports.js`, header; `web-e2e/README.adoc`, _Running_). Say what is true in one clause.
   - Declare the subset run locally (the specs changed in (a) to (c): `configuration.spec.js`, `forced-colors.spec.js`,
     `mobile.spec.js` filtered to the configuration page, and the phone block of `a11y-sweep.spec.js`); the full default target
     and the sweeps are left to CI after the merge, and the pull request names the subset and says the rest was not run locally.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: module-tester
   - Done when (holds at `9f5eabe` for what is not touched, and is checked at the pull request head for what is): the four
     statements of deliverable 1 are corrected and each new text is read against the code, the listing or the run it states;
     the form kit asks for the problems of a field only where a form folds, and the new test for that guard fails against
     `9f5eabe` and passes at the head; the unit tests, the component tests, `npm run lint` and `npm run check` of `web-app`,
     the lint of `web-e2e` and the declared subset pass; the phone pass asserts the two media features and has a negative
     control; the toggle locator stands in one helper; the AsciiDoc validation and the link check of `pm-documents:ref-asciidoc`
     report no new finding on the changed `.adoc` files; no workflow, no `.github/project.yml` and no dependency is changed.

## Standing Constraints

- Scope: the documentation named in deliverable 1, the form kit and `Disclosure` (deliverable 2), the end-to-end specs, their
  helpers and the comment of `web-e2e/pom.xml` (deliverable 3). No workflow, no dependency, NOT `.github/project.yml`. The
  root `README.md` stays Markdown, everything else AsciiDoc.
- Load before the first edit: the documentation skills (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles` and the persona `plan-marshall:persona-documenter`) for any page, and the project skill
  `/audit-notary-design` (with `svelte-core-bestpractices`, `modern-web-guidance` and `frontend-design`, which it loads) for
  any `.svelte` file: the rule of `AGENTS.md` and of `CLAUDE.md`.
- **Update the documentation the change touches (the operator's word of 2026-12-07).** A statement this plan corrects is
  corrected where it is made AND everywhere the repository repeats it: the agreement read of deliverable 1 is part of the
  plan, and the pull request body lists, per statement, every file it was found in and what was done there.
- Every statement about an external product keeps the source it was checked against: Svelte's `flushSync` and `$bindable`
  are described in Svelte's documentation, Playwright's `isMobile`, `hasTouch` and device descriptors in Playwright's; a
  sentence or comment this plan writes about them cites the page it was read at, or does not make the claim. A figure comes
  from a run or a measurement the page cites, never from memory. The plan reads the text, not the line number: the lines named
  here are those of the read at `9f5eabe`.
- The consumers of `Disclosure` (six) and of `SchemaForm` (nine) are enumerated in `plans/archive/PLAN-22-docs-and-config-fold.md`;
  each keeps its output, and their tests pass without an edit.
- `README.md` keeps the badges, the mascot and the licence text byte for byte.
- One pull request, under 100 files (the plan changes about 15 to 20). Branch `fix/residue-after-plan-22`. The commit trailer is
  the one the lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the rule of `AGENTS.md`, Git Workflow, step 6):** the review bots stay on (no `skip-bot-review`). Every
  CodeRabbit comment is answered and resolved (step 5); a review-body finding is disposed through the lane's `review-gate
  --disposition`. The plan hands the pull request to the merge queue only when ALL of these hold: the checks are green, no
  thread is open, and `coderabbit` has reviewed THE HEAD THAT IS MERGED. **`review-gate` answering `merge_allowed: true` is not
  that proof**: it also answers it through the `review_complete_after_handling` credit of an EARLIER head (three pull requests
  of this epic merged that way: #115, #118 and #123; #124 did not). Read the head at the provider: CodeRabbit's summary comment
  on the pull request carries `coveredCommitId`; it must equal the head SHA that is merged. A commit pushed after the review
  (a fix for a comment included) makes the head a new one: re-trigger the review, wait for it, and read the marker again. If
  CodeRabbit cannot review that head (its rate limit, for example), the plan STOPS, reports the head, the covered head and the
  refusal, and asks the operator; it does not merge on an earlier head and does not wait for a waiver that nobody gave. A
  comment the plan is not 100 % sure about is not guessed: the plan stops there and reports it. The plan never touches
  `release.current-version`, never enables auto-merge any other way and never merges a second pull request.
- Sonar: the project analyses its pull requests with Sonar (the gate read OK at #124 with no open issue) although
  `runbook_lane resolve` has read `sonar not_configured` for this repository (a producer gap, recorded in the ledger): the plan
  reads the Sonar gate of its pull request at the head itself (the Sonar tools of the session, or the `sonar-build` check),
  fixes an open finding in a pushed commit, and reports the figure as a number, with `unknown` for a failed read and never `0`.

## Claim Labels

- OBSERVED: `doc/concepts/visual-design.adoc:257` says "The configuration form is the one user", and
  `CategoryEditorView.svelte:346` renders `<Disclosure heading={2} testId="definition-form-fold">` — read at `9f5eabe` on
  2026-12-08.
- OBSERVED: `doc/specification/rest-api.adoc:7891` says "(341 tests)" for `a11y-sweep.spec.js`; the same figure stood at `7ff3608`;
  #124 added one `SHELL_VIEWS` row ("settings.configuration with every section open", `web-e2e/tests/helpers/sweep-views.js`) —
  read at `9f5eabe`. The sweeps job counted 1,242 tests in run `48094361024` against 1,234 in `48026453758` (read in the logs).
- OBSERVED: `doc/concepts/web-app.adoc:474` and `rest-api.adoc:7890` say "39 min 10 s at two shards"; `doc/development/README.adoc:171`
  says "about 41 to 45 minutes"; run `48094361024` reads `run-shards: total 1242 passed; wall time 28m 46s` and lasted 30 min 35 s
  — read on 2026-12-08.
- OBSERVED: the PLAN-18 landing (`landings/PLAN-18.md` L3-1) says the sentence at `doc/development/README.adoc:425-426` is false read
  literally; its lines moved since — read the text, not the number.
- OBSERVED: `SchemaField.svelte:87-102` derives `problems = form.problemsWithin?.(node.pointer) ?? ''` and runs the effect that
  compares it against `knownProblems` for every field, and tests `folded` only inside the effect; `SchemaForm.svelte:205` defines
  `problemsWithin` on the context of every form — read at `9f5eabe`.
- OBSERVED: `SchemaForm.svelte:272` calls `flushSync()` after opening folded sections; its sole folding caller is
  `ConfigurationView.jump`, from a button handler — read at `9f5eabe`.
- OBSERVED: `Disclosure.svelte:48-53` holds `toggled` and `shown = expanded ?? toggled ?? open` — read at `9f5eabe`.
- OBSERVED: the phone block of `a11y-sweep.spec.js` sets `hasTouch` and `isMobile` and asserts no media feature;
  `expectNoSidewaysScroll` is at `web-e2e/tests/helpers/a11y.js:117-124` — read at `9f5eabe`; the comment at `:48` and the one in
  `web-e2e/pom.xml:25-26` say what deliverable 3 (c) and (d) describe.
- HYPOTHESIS: `expanded = $bindable(open)` keeps the local value for a holder that does not bind it, so `toggled` can go — confirm/
  refute at `Disclosure.svelte` and by the `Disclosure` tests, with Svelte's documentation of `$bindable` (verify-at-outline).
- HYPOTHESIS: `(pointer: coarse)` and `(hover: none)` match in the phone context of the sweeps project — confirm/refute at the
  first run of the new test (verify-at-outline; the earlier probe on `3850bb3` was not committed).
- HYPOTHESIS: a guard in `SchemaField.svelte` can be tested without a new dependency, through a spy on the form context or a test
  form that counts calls — confirm/refute at `SchemaForm.test.ts` (verify-at-outline).
- Verify-first clause: before it edits a page or a file, the plan reads the text named above at the pull request's base. A
  correction whose premise no longer holds is dropped and listed with the reason, not made.

## Expected Surface

- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `web-app/src/lib/forms/SchemaField.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaForm.svelte`
- OBSERVED: `web-app/src/lib/components/Disclosure.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaForm.test.ts`
- OBSERVED: `web-e2e/tests/helpers/configuration.js`
- OBSERVED: `web-e2e/tests/configuration.spec.js`
- OBSERVED: `web-e2e/tests/mobile.spec.js`
- OBSERVED: `web-e2e/tests/forced-colors.spec.js`
- OBSERVED: `web-e2e/tests/a11y-sweep.spec.js`
- OBSERVED: `web-e2e/tests/helpers/a11y.js`
- OBSERVED: `web-e2e/pom.xml`
- HYPOTHESIS: `web-app/src/lib/components/components.test.ts` (verify-at-outline: only if the `Disclosure` simplification needs a test)
- HYPOTHESIS: `web-app/src/lib/views/configuration/configuration.test.ts` (verify-at-outline: only if the guard's test belongs there)

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: none (the queue holds no other live row; PLAN-22 landed as #124 and its files are the base).
- Adjacent to: the Watches 'PLAN-22 residue', 'The phone pass does not assert the coarse pointer' and 'PLAN-15 and PLAN-18 merge
  findings' (their items named here are taken; the rest stays), the forced-colors sweep question and the not-seen rendering
  checks (the operator's, not touched), and the Owner-role mock route (not touched).

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-23-residue-fixes.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
