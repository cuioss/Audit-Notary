# Landing: PLAN-05 — Validation timing: a field's browser error shows after the person leaves it, then follows every input

epic: quality-improvements
plan: PLAN-05 (plan-marshall plan `plan-05-validation-timing`)
pr: #93 `81909e5` (squash through the merge queue, PR head `b24f73d`), 15 files (+390, -42)
landing message: `inbox/plan-05-validation-timing-018.md` (kind `landing`; `landing-check`: `complete: false`, missing
`unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`; `sonar_open_new_issues=0` is present, read by the plan
through the SonarQube MCP, not recorded by a finalize step)

> Read from the message, `git diff c888c13 81909e5` (c888c13 is the ledger commit before the squash), `gh pr view 93` (body and files), the provider
> (`runbook_lane review-gate`, `sonar_rest gate-status`, and the SonarQube MCP for the status of each issue) and a read-only three-layer leaf (one per
> landing, level 3, 34 findings, 8 conformance rows). Not re-run by the orchestrator: any test, build or e2e run. Re-read by the orchestrator at
> `81909e5`: the points marked "re-read"; the others are leads.

## Deliverable fidelity

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 Blur, then live, in the forms kit and its specification | `SchemaForm.svelte` keeps a set of left places (`left`, `leftOrEvery`, `leave`), `SchemaField.svelte` reports a `focusout` out of its wrapper, `RowEditor.svelte` has the same rule and "Apply" calls `parent.leave`, `fieldErrors.ts` `effectiveErrors` takes the left places as a fourth parameter, `context.ts` gains an optional `leave?`, `doc/specification/web-app.adoc` § Validation and the design skill § 3 state the timing | Done; `touched` keeps its meaning (re-read). Three premises of the spec do not hold (layer 1) |
| 2 The row dialog's first field can take focus (folded in from PLAN-01's landing) | `RowEditor.firstField` filters with `canTakeFocus` (`:disabled`, `hidden`, `inert` on the control or an ancestor up to the editor), three tests in `table.test.ts` | Done (re-read at `RowEditor.svelte:155-176`); the tests stub `Element.prototype.matches` and `hasAttribute` rather than build a disabled or inert control |

`deliverables_total=6` in the landing facts, two in the spec: the lane counted the five sub-bullets of deliverable 1 plus deliverable 2 (artefact, not shown).

## Three-layer analysis

Dispatched to one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`); it wrote nothing.

**Layer 1 — specified: major (2), minor (1).**
- The spec's Objective says half a date-time "already reads as 'not a valid date'" from the first keystroke. Through the form kit it does not: `DateTimeField.handle`
  (`:81-100`, re-read) never calls `onchange` for a half-typed entry (`validity.badInput`) or a nonexistent local time, so no invalid date-time reaches the value.
  The Done-when test "typing an invalid date-time" cannot be written as stated; the landed test uses `Title` (a minimum length) instead (`SchemaForm.test.ts:346`).
  The premise was not a labelled Claim; it came from the audit.
- "A caller that blocks on errors sees no change in what blocks, because browser errors never block a draft or a save" is wrong for the threat wizard:
  `RecipeWizardSheet.svelte` sets `formErrors = state.errors.length` from the SHOWN errors (`:362`, `:403`, re-read) and gates *Next* and *Create* on it
  (`:200`, `:206`). A required field that is empty is `missing`, not an error, and is unchanged; a wrong value that was never left no longer blocks the step. The
  landing compensated for the blurred case (TASK-9: `leave()` reports through `onchange`, `wizard.test.ts` now blurs first). The spec's consumer analysis
  stopped at the implementers (lessons `2026-12-04-07-007`, `2026-12-03-07-001`).
- "The server's verdict behaves exactly as today": the recheck of a changed field after a verdict now also needs the place to be left (`fieldErrors.ts:59-69`,
  re-read; `errors.test.ts` had to add a `focusOut`): a never-left field with a server error hides its browser error until blur (minor).

**Layer 2 — implemented: both deliverables trace; test strength is mixed.**
- The Done-when tests are present: blur then live (`SchemaForm.test.ts:346-360`), the refused transition (`:372-376`), the row dialog (`table.test.ts:399-422`), the
  `firstField` tests (`:133-169`). Argued red: the blur tests and the `firstField` tests fail at the base; the refused-transition test, the `showMissing` report test and the
  row-dialog apply test pass at the base too (regression guards); no test covers a refused transition inside the row dialog.
- The PR body states the rights-test read-back as the Done-when asked: the two rights tests take 437 ms and 1,354 ms, the slowest test 1,809 ms, load averages 12.74,
  14.66, 17.50 ("not loaded beyond about 20"), from the coverage run log, which lists only tests over 300 ms (re-read at the PR body).
- Not observed red: stated in the PR body (the third plan in a row; lesson `2026-12-03-07-013`).
- The footprint: 15 files against 7 declared; the narrative says "three outside". Eight are outside the declared list (`context.ts`, `fieldErrors.ts` and its test, `errors.test.ts`,
  `wizard.test.ts`, three e2e specs); the leaf finds each edit justified (a `focusOut` or `blur()` before an unchanged assertion) and none weakens an assertion.
- The specification and the design skill state the timing as asked; they do not mention that a date-time's "no such local time" error still shows at once, or that a
  left place also shows errors above it (root-level).
- Not shown by reading: the design checklist and screenshot critique, the quality gate.

**Layer 3 — correct: no blocker.** Residuals (minor unless stated):
1. No live region: the error now appears after focus has left the field, so a screen-reader user hears nothing until returning to it (`FieldFrame.svelte:33-35`, re-read: a plain
   `<p>`); `aria-invalid`/`aria-describedby` follow the timing. Needs a run.
2. A `Toggle` may never get a `focusout` in browsers that do not focus a button or checkbox on click (Safari, Firefox on macOS): its error would show only after a refused transition
   (`SchemaField.svelte:233-244`; not shown by reading).
3. `leave()` reports `onchange` with the unchanged value: the document controllers are idempotent (no loop, no draft), but `wizard.setValue` always writes a new values object and sets
   `failure = null`, so a leave that reveals an error clears a standing save-failure banner (`wizard.svelte.ts:292-301`).
4. The wizard's step form is keyed on the step; if a browser fires `focusout` when the focused field is removed, `leave` would run the old form's `onchange` with the new step's `fills`
   (`RecipeWizardSheet.svelte:392`; browser-dependent, not shown by reading).
5. The left set is never reset when the value is replaced from outside, and a removed or moved row keeps its index in it: both only show MORE errors, never fewer (fail-open).
6. `canTakeFocus` knows `:disabled`, `hidden` and `inert`, not CSS `display:none`; the spec scoped it that way.
7. The jsdom caveat holds: every test moves out with a synthetic `focusOut`; no e2e checks "no error while typing, error after Tab" with real focus.
8. The PR body names a risk argued, not traced: a click on a button below an invalid field blurs it, the error appears, the layout shifts and the first click can be lost. The body also
   names a reports e2e that failed once with "Response has been disposed" in the samm helper, not investigated.

Verdict line: layer 1 major (2) and minor (1), layer 2 test strength mixed, layer 3 residuals (8, none blocking).

## Targets

| Target | Result |
|---|---|
| Blur-then-live test; refused transition; row dialog | Met by presence; only the first and the `firstField` tests are red at the base (argued); the refused-transition and apply tests are regression guards |
| `firstField` skips an unfocusable control | Met, with stubbed `matches`/`hasAttribute` |
| Rights-test read-back (under 5 s, slowest under 7.5 s, load stated) | Met: 437 and 1,354 ms, 1,809 ms, load 12.7 to 17.5 |
| Quality gate | Reported (`pre-push-quality-gate: done`); not re-run |
| Open Sonar findings at the head: 0 or operator-selected | **0 on #93**, gate `OK` (re-read: `gate-status`, and both `typescript:S5906` issues have status CLOSED in the SonarQube MCP); the lane did not record it (no Sonar step in the manifest) |
| Observed red run, or argued and said so | Argued, said in the PR body |
| Design checklist and screenshot critique | Not shown |

## Conformance

- **Scope.** 15 files, all in the forms kit, its tests and three e2e specs plus the two documents named; no dependency, no catalogue key, `.github/project.yml` untouched.
- **Review.** #93: `review-gate` reads 0 threads, 0 review-body findings, `merge_allowed: true`. CodeRabbit reviewed with no actionable comment; its in-place edited summary reopened a triaged
  finding twice at the barrier (lesson `2026-12-04-07-002`); the plan's own "Merge-queue note" comment was ingested as a finding (`-003`). A provider (Actions) incident delayed ci-verify (`-004`).
- **Incomplete landing.** The sixth in this epic: folded into the Open Defect.

## Metrics

23,878,915 tokens, 59,608 s wall (16.6 h), two of two deliverables, `claude-sonnet-5-5`, effort `low`. Not re-derived by the orchestrator.

## Routing

- 17 candidate-lesson messages, all `live`: 10 new local lessons (`2026-12-04-07-001..010`): 002 → `-001` phase-4-plan (drift check grounding); 003 → `-002` automatic-review (edited summary reopened); 004 → `-003` phase-6-finalize
  (own status note ingested); 009 → `-004` phase-6-finalize (provider incident); 011 → `-005` tools-integration-ci (squash message); 012 → `-006` phase-3-outline (survey, not mutate list); 013 → `-007` phase-3-outline (callback consumers);
  014 → `-008` jest-testing (S5906); 016 → `-009` manage-architecture (index `.svelte`); and one of the orchestrator's own, `-010` workflow-integration-sonar (the search lists closed issues, no status column).
- Folded as recurrence notes: 001 → `2026-12-03-07-001`; 005, 006, 007, 008 → `2026-12-03-07-004` (the SAME failing invocations as PLAN-02, plus `manage-tasks list --status a,b`); 010 → `2026-12-03-17-003`;
  015 → `2026-12-03-07-013`; 017 → `2026-12-03-07-012` (the fourth plan with keyless dispatch rows).
- Residue → PLAN-11's Collected Issues; PLAN-04 gets the constraints below.

## Follow-ups (the operator's)

1. A screenshot critique of the blur-then-live timing (the lost first click after a layout shift, the screen-reader silence, a Toggle in Safari) is the design skill's, and was not run.
2. The two open Sonar issues on `main` from PLAN-01 and PLAN-02 stand (see the Sonar Watch); #93 reads 0.
3. Nothing is open on #93 at the provider.
