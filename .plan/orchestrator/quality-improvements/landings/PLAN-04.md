# Landing: PLAN-04 — Views II: SAMM, incidents, threats, ISMS and reports

epic: quality-improvements
plan: PLAN-04 (plan-marshall plan `plan-04-views-samm-incidents-threats`)
pr: #96 `0edcd5f` (deliverable 1, web-mock, 4 files, +19 -7) and #98 `df79aec` (deliverables 2 to 7, 63 files, +2,070 -929), both through the merge queue; 66 distinct files
landing message: `inbox/plan-04-views-samm-incidents-threats-011.md` (kind `landing`; `landing-check`: `complete: false`, missing `effort`, `unresolved_review_threads`,
`review_body_findings_total`, `review_body_findings_handled`, `sonar_open_new_issues`; `deliverables_done=7` of 7)

> Read from the message, `git diff 2c89842 df79aec` (2c89842 is the ledger commit before #96), `gh pr view 96` and `98`, the provider (`runbook_lane review-gate`
> for both, `sonar_rest gate-status` and the SonarQube MCP for the issues of #98) and a read-only three-layer leaf (one per landing, level 3, 27 findings, 9 conformance
> rows, plus the scope sweeps the plan's own checks could not run because the architecture inventory does not index `.svelte`). Not re-run by the orchestrator: any test,
> build, e2e run or screenshot critique. Re-read by the orchestrator at `df79aec`: the points marked "re-read"; the others are leads.

## Deliverable fidelity

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 The recipe draft title in the REST row and the mock (UA-063, mock first) | #96: `rest-api.adoc` row and example name `title` ("in the language of the request"), the scheduler-draft scenario JSON, `ThreatModelsTest` pins the member set and compares the title with the recipes endpoint, the e2e wizard spec; the UI and `types.ts` follow in #98 | Done; the mock fixtures are English only, so the German half is not exercised |
| 2 Focus, announcements, wording in the SAMM, incident and threat sheets | UA-001, 003, 004, 009, 015, 045, 106 (focus), Q7 announcer move in five sheets, UA-046 to 048, 053 to 056, 059, 090, 097, 104, 105 | Done except where noted below (UA-003/004 partly tested, UA-059 half tested, UA-037 untested) |
| 3 Reports and ISMS views | UA-061, 063, 068, 071, 072 | Done |
| 4 Load failures and retries | UA-080, 081, 082, 084; `ReleaseFlow` and `DocumentReleaseView` widened for UA-082 | Done; two retry defects in the new code (layer 3) |
| 5 Idiom and kit use | UA-032/033 (44 px literals gone), UA-117 (writable `$derived`, 6 files), 118, 119 (0 `class:` left in `views/`), 115, 124; UA-052 | **UA-052 partial**: 27 `:global(.btn|.chip|.link…)` rules left in 10 plan views (61 in 20 files at the base) |
| 6 and 7 Tests and documents | tests next to each change, e2e specs, `web-app.adoc` and the catalogues (3 new keys in both languages, German read) | Done; two vacuous assertions among them |

`deliverables_total=7`, `deliverables_done=7` in the landing facts: a count of items, not of the Done-when.

## Three-layer analysis

Dispatched to one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`); it wrote nothing.

**Layer 1 — specified: minor (3), one not shown.**
- The rewritten Done-when says each remaining `:global` rule "needs a missing kit capability". Not all do (re-read: `Button` has `reasonAlign` with `.btn-with-reason--start .btn__reason`,
  `Button.svelte:40,88,171-175`): the 8 `.btn__reason { text-align: start }` rules, one per status block (`IncidentSheet`, `NewIncidentSheet`, `NewAssessmentSheet`, `NewScopeSheet`,
  `PracticeSheet`, `ScopeSheet`, `ThreatModelSheet`, `RecipeWizardSheet`), are what that prop does, and none of the status buttons passes it. The other 16 status rules need the full-width
  capability; the 3 `ThreatTable` rules need wrapping and a link minimum width; `StageActBar:206` needs a `Notice` capability. One "Button-only" list was wrong in the plan's own rewrite.
- The verify-at-outline note on `RevisionPicker`'s `chosen` was taken up: the landing adds the same stale-draw guard (`docKey`/`incidentKey`/`modelKey`) to the incident, threat-model, ISMS and risk
  lenses (`IncidentsView:418`, `ThreatModelsView:364`, `IsmsView:368`, `RisksView:468`) and passes `keepFocus`. `RevisionPicker` itself is untouched; a choice whose read fails stays armed (PLAN-11, from PLAN-03).
- The standing constraint "re-read every consumer gating on SHOWN errors": the one consumer in the plan's views is `RecipeWizardSheet` (`formErrors = state.errors.length` at `:366,:407`; Next and Create gated at
  `:204,:210`). The landing left the gating unchanged, added no test of the blur-then-live timing and says nothing per consumer. Whether Next stays enabled for an untouched invalid field cannot be settled by reading.
- UA-037 (`@container` on the sheet record) is met by `AssessmentSheet`'s `@container sheet` and the reports' own container; no test covers it (jsdom cannot, no e2e added).

**Layer 2 — implemented: every UA item traces; two assertions are vacuous, three tests are half.**
- The leaf's trace table: no UA row is untouched. Without a new test: UA-032, 033, 052, 056, 115, 117, 118, 119, 124 (the existing suite), UA-037 (jsdom cannot).
- **Vacuous assertions (re-read).** `web-e2e/tests/mobile.spec.js:739` and `:806` assert `.locator('.head').first()` `toBeHidden()`; `TargetsEditor` no longer has a `.head` (`git grep` finds none), and Playwright
  treats an absent element as hidden, so both always pass. The replacement `expectNamedCell` checks only that the `::before` content is not `none` or `""`. `sheets.test.ts:233` asserts `.row__cap` `toBeNull()` for a removed class: same shape.
  The second weakened e2e after PLAN-03's `mobile.spec.js:560-562`.
- `reports.spec.js:347`: the click-through of the three section-heading destinations was replaced by "the heading has no link" (follows UA-071; the bottom links are still clicked); `helpers/samm.js:199` `patchRead` now swallows any error matching
  `/disposed|Test ended|has been closed/i` (a flake fix, can hide a real `route.fetch` failure); `incidents.spec.js:1926` swaps an immediate read for `expect.poll`.
- UA-004 is partly covered: `decide()` serves answer, comment and evidence conflicts, the test clicks "Keep mine" on answer conflicts only; the evidence conflict and "Take theirs" are untested; the ScopeSheet's focus on the next of several
  conflicts is untested. UA-059 (Save primary only when it waits): only the secondary case is asserted. UA labels are crossed in the tests (`sheet.test.ts:101,162` tagged UA-003 for UA-001; two tests tagged UA-004), so a grep by UA id misleads.
- Undeclared widening, justified and tested: `ReleaseFlow.svelte`, `DocumentReleaseView.svelte` (UA-082), `testkit.ts` `chooseEarlierState`, `documents/release.test.ts`, `helpers/samm.js`.
- Behaviour changes inside a "no behaviour change" deliverable: `SinceList` looks up rows by id instead of position (fixes a mismatch; the colour slot shifts for a comparison that omits a function); `fromPick`/`toPick` became writable `$derived`
  (`DocumentCompareView:94`, `SammCompareView:66-67`), so an unapplied choice in one picker now survives a link that changes only the other.
- Remaining `join(', ')` list glue: 13 sites in the plan views (`IncidentSheet:393`, `StageActBar:86`, `IncidentReleaseView:256`, `SammTrendView`, `AssessmentSheet:253`, `PracticeSheet:192`, `ThreatModelSheet:436`, `ThreatTable`, `CountermeasureEditor:253`, `ThreatDiffValue:40`);
  `format.ts:147` has `formatList`. 599/767 px rules remain at `PracticeSheet:899`, `EvidenceEditor:355`, `RecipeWizardSheet:567`, `RiskListColumn:71` (layout, to be confirmed against UA-032).
- Not shown by reading: the quality gate, the red runs (the PR body was not read), the screenshot critique, the visual equivalence of the `Link touchTarget`/`--link-min-block-size` replacement in about 15 files and of the `GridTable`/`Dumbbell`/`CheckboxGroup` swaps.

**Layer 3 — correct: no blocker; seven minor defects in the fixed code, four of them in the late review fixes.**
- `ScopeSheet.svelte:134`: `trendRetrying` and `modelRetrying` are read untracked at the start of every effect run; a run started for another reason while a retry is pending inherits `retrying = true`, so when that read settles the focus
  moves to the heading of the new scope. The late test (`completion.test.ts:1346`) covers only the empty-version case. `:136`: `if (!retrying) trendFailure = null` runs on every run, so a change of the released count while the failure notice stands unmounts the
  notice and its retry button.
- `TargetsEditor.svelte:172`: the due field is keyed on `redrawn[practice]` and drawn again when a newer roadmap changes the due of a practice with half-typed text: the focus falls to the page with no announcement (the text is dropped on purpose; the pending flag is consistent and covered by four tests).
- `SammReleaseView.svelte:63`: `load()` clears the failure and the comparison but not scope, assessment, model or diff, so after an address change the previous assessment's flow stays drawn under the new address until the read settles (pre-existing, not fixed). The latest-read counter, the scope-read gate (only the scope read's 404 is a missing address) and the late-answer drop are right.
- Retry focus: `ReleaseFlow.svelte:326` is wired to `load()`/`reload()`, which set `failure = null` at once, so the notice with the pressed button is replaced and the focus falls to the page (`SammReleaseView:67`, `DocumentReleaseView:140`; `IncidentsView:368` and `IsmsView:301` drop it after the success). The same class as UA-007, in new code.
- `ThreatTable.svelte:342` `chooseKinds` keeps kinds the six do not offer and its comment says it neither shows nor drops them, but `apply()` writes `STRIDE_CATEGORIES.filter(kinds.includes)` (`:246`, re-read), so a stored kind such as `spoofing` in lower case is dropped from the written threat as soon as any box changes; the new test asserts exactly that drop. The "other" bookkeeping is dead and the comment false.
- Checked and fine: the wizard announces only a real move and the announcer is the single speaker; no focus on an unmounted node; `IncidentsView` derives failure in a fixed order, races are guarded by the latest-read counters, the tab choice keeps the sheet unkeyed so the focus stays on a live tab; assessor rows have stable ids and positional server errors still index by position after a removal (pre-existing); the catalogue is complete in both languages with the German read.
- `data-sveltekit-keepfocus` (UA-012, PLAN-03) is the only one in the tree and not in this plan's views. The scope pickers of `SammCompareView:266`, `SammTrendView:193` and `RiskRegisterView:132` navigate on change without `keepFocus`; not in the spec.

Verdict line: layer 1 minor (3, one not shown), layer 2 gaps (UA-052 partial, two vacuous assertions, UA-004 and UA-059 half tested, screenshot critique not run), layer 3 minor (7), none blocking.

## Targets

| Target | Result |
|---|---|
| The REST row names the draft `title` | Met (#96, `rest-api.adoc:655-656`, re-read) |
| No `class:` left, no 599 px target rules | Met for `class:` (0 in `views/`); the 599/767 px rules left are layout (to confirm) |
| No `:global(.btn…)` left that the kit can express | **Not met**: 27 left in 10 plan views, 8 removable by `reasonAlign="start"`; 59 in 19 views across PLAN-03 and PLAN-04 (re-read) |
| Open Sonar findings at the head: 0 or operator-selected | **0 on #98** (re-read: the SonarQube MCP finds no issue on the pull request; `gate-status` `OK`); the landing says `unknown` (no Sonar step in the manifest) |
| Every review comment answered | Threads met (0 unresolved, 10 findings fixed in two rounds, every thread answered and resolved). **One review-body finding of CodeRabbit (`additional-1`) is undisposed at the provider**: `review-gate` reads `merge_allowed: false`, `body_findings_undisposed`, while the lane says "answered as taken-into-account"; the merge went through the queue |
| `toHaveLength`, not `.length).toBe` | Met: the four pre-existing hits are unchanged, none added (re-read by the leaf's count) |
| Observed red run, or argued and said so | Not shown (the PR body was not read) |
| Design checklist and screenshot critique (en/de, light/dark, 1440/390) | **Not run**: the owner chose "merge now, critique later" (landing residue); the third landing in a row |
| No pull request above 100 files | Met: 63 and 4 |

## Conformance

- **Scope.** 66 files; the five plan lenses and their tests, `types.ts`, `rest-api.adoc`, the mock scenario, two catalogues, e2e specs; widened by `ReleaseFlow`, `DocumentReleaseView`, `testkit.ts`, `helpers/samm.js` (justified). No dependency, `.github/project.yml` untouched, no Token Sheriff-owned class touched (ADR-0004).
- **Review.** Two CodeRabbit rounds (10 findings; round 2 found defects in the round-1 flags: lesson `2026-12-05-11-001`), each loop-back re-ran simplify, the whole-tree gate and CI (lesson `2026-12-05-11-002`).
- **The squash message.** `df79aec` carries the whole PR body including the CodeRabbit summary block and unticked boxes (second landing in a row; the repository's merge-message default is the owner's decision, lesson `2026-12-04-07-005`).
- **Incomplete landing.** The eighth in this epic: folded into the Open Defect.

## Metrics

28,164,080 tokens, 73,162 s wall (20.3 h), seven of seven deliverables by the lane's count, `claude-sonnet-5-5`, effort `unknown`. 5-execute idle 18 h 16 min of an 18 h 43 min span while builds were handed back (lesson `2026-12-05-11-007`); the accumulators hold 7.3 times less than the dispatch-boundary rows (lesson `2026-12-05-11-006`). Not re-derived by the orchestrator.

## Routing

- 10 candidate-lesson messages, all `live`: 7 new local lessons (`2026-12-05-11-001..007`): 001 → `-001` execute-task (test the transitions of a state flag); 003 → `-002` phase-6-finalize (`verdict_inputs`); 004 → `-003` phase-5-execute (scope_creep residual); 005 → `-004` phase-4-plan (`module_mapping_validator`); 008 → `-005` platform-runtime (chat signal counts hand-backs); 009 → `-006` manage-metrics (accumulator); 010 → `-007` execute-task (backgrounded build calls).
- Folded as recurrence notes: 002 → `2026-12-04-07-005` (squash message, second landing); 006 → `2026-12-04-07-009` (index `.svelte`, fourth plan); 007 → `2026-12-03-07-004` (the invented `--limit` of `manage-findings list`).
- Residue → PLAN-11's Collected Issues (points a to k below it).

## Follow-ups (the operator's)

1. Dispose the CodeRabbit review-body finding `additional-1` of #98 at the provider (the same shape as #87).
2. The design skill's screenshot critique over PLAN-01, PLAN-05, PLAN-03 and PLAN-04 was not run; PLAN-04's was explicitly deferred by the owner.
3. The repository's squash-commit-message default (title only, or the PR body) is the owner's decision; a bot-edited body lands in `main` permanently.
4. The `web-app` module registered twice (Maven and npm) makes every web-app plan raise one `module_mapping_validator` finding per deliverable: create `doc/developer/test-impl-mapping.adoc` or accept it.
