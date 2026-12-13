# PLAN-11: Residue collector — the open findings the landed kit and logic plans left, and the ones the next landings leave

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-11-residue-collector.md` and is queued as one row file, `queue/PLAN-11.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.
> This is a COLLECTOR: while it is staged, the orchestrator appends the open findings of each later landing of this
> epic to `## Collected Issues` and to the deliverables below (the Step 5b fold, with the surface updated in the same
> edit). It is emitted once PLAN-03, PLAN-04 and PLAN-05 have landed, or earlier on the operator's word.

## Objective

Fix the open findings that the landings of PLAN-01 (the shared kit, #82 #84 #86 #87) and PLAN-02 (the logic modules, #81)
left on `main`, found by the orchestrator's three-layer read and by the review bots and Sonar: two open Sonar issues, an
announcer that can drop a save, a save state that never speaks a conflict, a focus helper that can pick a control that
cannot take focus, five small logic defects, and tests and lint rules the two plans promised and did not ship. Add the
findings of PLAN-10, PLAN-05, PLAN-03 and PLAN-04 as they land. The three-layer reads are in `landings/PLAN-01.md` and
`landings/PLAN-02.md`; the findings below were each re-read at the commit named in them.

## Deliverables

1. **The announcer says what it accepted, and the save state says a conflict.**
   - `shell/announcer.svelte.ts:99-110` — `leaveAnnouncementScope` empties the regions of a dialog that closes, so a save
     announced inside it within the screen reader's read window is dropped and never re-queued: say it in the scope
     under it, or keep the text until it was read. This is the mechanism of the unanswered CodeRabbit thread on #82
     (`components/Dialog.svelte:80`, "accepted announcements can be lost when a dialog closes during the pause"); the
     routing in `write` is deliberate and tested (`shell/shell.test.ts:388-425`), so the plan decides what stays and
     answers the thread with the reason.
   - `shell/announcer.svelte.ts:65-74` — `announce('')` empties the current region and leaves the text still pending, so
     an earlier text arrives 50 ms later: cancel the pending text of that region.
   - `shell/announcer.svelte.ts:46` — Sonar `AaI7Bt_H4ZwFvnaUeQS1`, `typescript:S7755`, `scopes[scopes.length - 1]`:
     `.at(-1)` returns `T | undefined`, so the fix carries the root scope as the fallback.
   - `components/SaveState.svelte:28` — `ANNOUNCED_SAVE_STATES` is `draft`, `saved`, `failed`: the one outcome that needs
     the person to act, `conflict`, is shown and never spoken. Speak it (assertive), with the sentence the state already
     shows; a new sentence is a catalogue key in both languages.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **`focusAfter` tries the fallback when the first target cannot take focus.**
   - `focus.ts:21-27` — `focusAfter` returns the first element with `isConnected` even when it is disabled, hidden or
     inert, so `focus()` does nothing and the fallback is never tried: return the first element that holds the focus
     after the call (`document.activeElement === element`), else try the next, else `null`.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
3. **`periodWords` is under the complexity limit.**
   - `configuration/period.ts:81` — Sonar `AaI5EYImvFTT2OaWfPwv`, `typescript:S3776`, CRITICAL, cognitive complexity 16
     against 15, open on `main` since #81: split the function (the `Intl.DurationFormat` branch and the fallback list)
     with no change of the output; the existing tests stay as they are and one test pins each branch.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
4. **Logic-module residue of PLAN-02.**
   - `views/SettingsView.svelte:20` — a theme chosen in another tab changes the document, and the theme control keeps the
     old selection (`theme` is local `$state(readThemeChoice())`): derive the selection from the stored theme.
   - `i18n/index.ts:191` — `showLocale` increments `latestLocaleRequest` for a `storage` notification or a failed load as
     well, so it overtakes an in-flight local `setLocale`, which then neither shows nor stores its language and returns
     `false`: a notification supersedes only what it replaces (the listener path at `:239` is read at outline).
   - `forms/dateTime.ts:60` — on the autumn overlap hour `new Date(y, m, d, h, …)` takes the earlier occurrence, so a
     later-occurrence instant that is retyped and edited away and back is stored one hour earlier with no hint: keep the
     held instant when the typed wall time still names it, or say which occurrence was taken.
   - `incidents/model.ts:242` — less than a minute left reads "Due in 0 minutes" (the docblock says "less than a minute
     left is no minute", a deliberate floor): a catalogue sentence for under a minute.
   - `format.ts:139` — the `formatList` docblock example reads "Read, Edit and Approve" while `Intl.ListFormat` gives
     "Read, Edit, and Approve": correct the docblock. The Oxford comma itself is the owner's decision (PR #81) and stays.
   - `documents/display.ts:65,78` — `join('; ')` and `join(', ')` in `plainValue` are hand-built list glue outside the four
     files UA-067 named: `formatList`.
   - The UA-121 and UA-115 tests of #81 pass on the old code (the leaf reads `configuration/editor.test.ts:90`,
     `categories/editor.test.ts:47` and `reports/reports.test.ts:32` as behaviour-neutral): add an input that can fail
     (an in-place mutation of the held answer, a frozen input that the old code sorted in place), or say in the pull
     request that the criterion is argued.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
5. **Tests and lint rules PLAN-01 promised.**
   - UA-026 (`overscroll-behavior` on `dialog:modal`, `components/Dialog.svelte`), UA-119 (`class:` to `class={[...]}`)
     and UA-120 (plain `let` for `bind:this` refs) have no test: a static source scan beside `components/components.test.ts:249`
     for each, or a Playwright check where only rendering shows it.
   - `styles/stylelint.test.ts` self-tests only `transition: all` and the outline guard: add the `color-mix`, literal
     `z-index` and px font-size bans, and set `reportDescriptionlessDisables` in `.stylelintrc.json` so that a disable
     comment without a reason fails (the nine existing disables carry reasons).
   - `components/TrendLine.svelte:161-162` — `font-size: 11px` behind a disable comment "scaled by the chart's viewBox",
     which UA-091 made false (the chart draws at the measured width): use `--text-2xs` as `SeriesChart` does, and drop
     the disable.
   - `styles/tokens.css:108-110` and `styles/base.css:66` — `--bottom-bar-height` falls back to `--bar-height` where the
     bottom bar is not drawn (beside the rail), so `scroll-padding-block` reserves 56 px at the bottom on desktop:
     fall back to 0 for the bottom bar (HYPOTHESIS; `shell/barHeight.ts` says the fallback "holds again").
   - After PLAN-03 and PLAN-04 have removed the `:global` reach-ins: widen the `.stylelintrc.json` override beyond
     components, forms, shell, templates, brand and styles to `views/`, `documents/`, `stepup/` and `routes/`, and
     close `outline: initial|unset` and `outline-style: hidden` in the outline guard.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:css, pm-dev-frontend:lint-config
   - Persona: implementer
6. **The collected findings of the later landings.** Each entry of `## Collected Issues` below is one deliverable bullet of
   this plan, with its source landing, its place and its test; the outline reads the section whole.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer

Done when:
- Each fixed finding above has a Vitest test (or a source scan) that fails without its change: a second announcement
  into a dialog that closes within the pause, `announce('')` over a pending text, a `conflict` save state, a disabled
  first target of `focusAfter`, a theme change from another tab in Settings, a notification overtaking a local
  `setLocale`, an autumn-overlap round trip, a deadline under a minute, a list through `formatList` in `plainValue`.
- The red run of each such test is observed once against the base commit's sources (a named mechanism, never a bare
  `git stash`), or the pull request body says it was argued and not run.
- The two open Sonar issues, `AaI7Bt_H4ZwFvnaUeQS1` and `AaI5EYImvFTT2OaWfPwv`, are closed by the pushed commits.
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).
- The Sonar read is a number taken at the head, not a green job: when the composed manifest drops the Sonar step, the
  plan reads it with `sonar_rest search --project cuioss_Audit-Notary --pr {N}` before the merge.
- The CodeRabbit thread of #82 (`Dialog.svelte:80`) and the review-body findings of #87 and #98 (`coderabbit/additional-1`, `review-gate` reads `body_findings_undisposed` on both, and #82 one unresolved thread, re-read 2026-12-05) are answered and resolved on the
  provider, and every review thread of this plan's own pull request is answered and resolved before the merge.
- `npm run lint` rejects each of the bans of deliverable 5 in its self-test.
- The quality gate and the e2e build pass (canonical commands of `CLAUDE.md`).
- Each entry of `## Collected Issues` is fixed or declined with its reason in the pull request.

## Standing Constraints

- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (rules,
  checklist, screenshot critique); a spoken `conflict` and the "under a minute" sentence are such changes.
- No new dependency (npm or Maven) without the owner's approval; no change to `.github/project.yml`.
- Every new or changed text is a catalogue key in both `messages_en.properties` and `messages_de.properties`; no sentence
  glue in code.
- Login, session and step-up belong to Token Sheriff (`AGENTS.md`, ADR-0004): nothing here changes them.
- No pull request changes more than 100 files (owner's rule); the outline states the PR grouping, because finalize ships
  ONE pull request from the plan's branch, and a slice shipped by hand carries its own review, Sonar read and thread
  resolution. Deliverables 1 to 3 and 4 to 5 are the natural slices.
- Build and test only through the canonical commands of `CLAUDE.md`.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an
  open Sonar finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the
  question tool names each finding key, the progress record records the selection as
  `operator-selected: {issue-key}: {reason}`, and the chosen key is transmitted through the plan-less
  transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key}
  --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own, and
  `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a
  silent pass. The merge gate reads the open-finding count at the head — `0` confirmed, or every
  remaining finding's key selected by the operator — and an `undecidable` read blocks.

## Collected Issues

Appended by the orchestrator at each landing while this spec is staged; none beyond deliverables 1 to 5 except:

- From PLAN-10 (#88, `landings/PLAN-10.md`, 2026-12-03), three document points in `doc/development/README.adoc`, § *The rights test and
  the threat-sheet test*: (a) the sentence "The per-test figures after the change from CI are read from the run of the pull request"
  promises figures the section never gives: read them from the CI log of #88 (the run of the merge-queue or of the pull request) and
  record them with the run id, or delete the sentence; (b) the eight parts of the rights test add to 3,297 ms and the total row says 3,299:
  correct the row or say what the 2 ms are; (c) the "Not met" list does not name that the five runs were made at a load of 12.6 to 17.6
  against the 30 to 50 the baseline failed at, and the owner's question in `doc/specification/rest-api.adoc` (German-light and phone pass)
  is not reworded to say it "now concerns the sweep target": add the line and the sentence. Test: `git grep` for the old sentence and the
  total; no code.
- From PLAN-05 (#93, `landings/PLAN-05.md`, 2026-12-04), forms-kit points, each with a test or an explicit decline:
  (a) the error that now shows after blur has no live region (`components/FieldFrame.svelte:33-35`, plain `<p>`): a screen-reader user hears nothing
  until returning to the field; decide with the design skill whether a newly shown browser error goes through the announcer (deliverable 1's
  routing), test the written text; (b) the lost first click: a click on a button below an invalid field blurs it, the error appears, the layout
  shifts and the click can be lost (argued in the PR body, not traced): one Playwright check with real focus (Tab, then click below), which is also
  the missing e2e for "no error while typing, error after leaving"; (c) `Toggle` and other controls that a browser does not focus on click
  (`forms/SchemaField.svelte:233-244`): the place may never join the left set, so its error shows only after a refused transition: check in WebKit
  and Firefox where the Playwright projects allow it, else name the limit in the specification; (d) `leave()` reports `onchange` with the unchanged
  value and `wizard.setValue` clears `failure` (`threats/wizard.svelte.ts:292-301` (`web-app/src/lib/threats/`)): a leave that reveals an error clears a standing save-failure
  banner: keep the banner, with a test; (e) the `firstField` tests stub `Element.prototype.matches` and `hasAttribute` (`forms/table.test.ts:21-31,
  139-146`): build a real disabled control and a real `inert` ancestor, and add the missing test of a refused transition inside the row dialog;
  (f) `doc/specification/web-app.adoc` § Validation and the design skill § 3 do not say that a date-time's "no such local time" error still shows
  at once, nor that a left place also shows an error above it (a root-level one): add the two sentences; (g) the reports e2e that failed once with
  "Response has been disposed" in the samm helper (PR #93 body) was not investigated: read the e2e log of the next run and either find the race or
  record it as a flake; (h) the left set is not reset when a value is replaced from outside and keeps a removed row's index (both show MORE, never fewer):
  decline unless a test shows a visible defect. Declined, not collected: `canTakeFocus` ignoring CSS `display:none` (the spec scoped it).
- From PLAN-03 (#94, `landings/PLAN-03.md`, 2026-12-04), each with a test or an explicit decline:
  (a) `Button` gets the prop for the full-width status acts (the one capability PLAN-03 and PLAN-04 both lacked), then the 32 `:global(.btn|.chip|.link…)` rules in
  `DueView`, `EntrySheet`, `ActivationView`, `CategoryEditorView`, `ConfigurationView`, `ImportView`, `DocumentSheet`, `NewDocumentSheet`, `ReleaseFlow` and the
  rules PLAN-04 listed go (UA-052 residue; `git grep ":global(.btn"` over `views/` is the check); (b) UA-012: `data-sveltekit-keepfocus` does nothing in SvelteKit 3.4.0
  (`runtime/client/utils.js:179-188` only warns `link_option_replaced` in development; the replacement is `data-sveltekit-reset="false"`), and its unit test
  (`configuration/configuration.test.ts:409`) asserts only the attribute: use the working attribute or `goto` with `reset: false`, and assert the focus, not the
  attribute, in a test that fails without it; (c) `ConfigurationHistory.svelte:197` arms `asked` on any click, including ctrl, meta and middle click that open a tab: a
  later back-button arrival at that commit steals focus to the changes heading: arm it only for a plain click; (d) `web-e2e/tests/mobile.spec.js:560-562` calls
  `scrollIntoViewIfNeeded` before `toBeInViewport`, so "the act is reachable without scrolling after Import" is trivially true: fix the assertion or the scroll;
  (e) UA-069 stays open: the "Back to the current state" link is shared (`documents/RevisionPicker.svelte:167`, `documents/DocumentSheet.svelte:409`) by the generic,
  incident, threat and ISMS lenses and pinned by `isms/sheet.test.ts:231`, `documents/pieces.test.ts:387`, `documents.spec.js:186`, `incidents.spec.js:1707` and
  `threat-models.spec.js:996` (the landing named only the ISMS test): decide the wording once, then change the five pins with it; (f) `RevisionPicker`'s `chosen` is
  not cleared when its navigation never reaches a sheet (read failed, cancelled), so the next picker of the same document and ref takes it: clear it on failure; (g)
  `NotFoundView.svelte:25-54` copies the `EmptyState` look and its section `aria-label` repeats the `h1` ("Address not found" is heard twice): give `EmptyState` the capability
  and use it; (h) not shown by reading, needs a browser: `GridTable` stacked heads clipped but kept for every consumer (Firefox and Safari column-head exposure), and the
  `inert` form during a create in `NewDocumentSheet.svelte:243`. Not collected: the ISMS `DocumentSheet`'s stale draw and focus reset beside UA-069 (out of scope of
  both plans, name it in the UA-069 decision).
- From PLAN-04 (#96 and #98, `landings/PLAN-04.md`, 2026-12-05), each with a test or an explicit decline:
  (a) the `:global` residue after PLAN-04 is 27 rules in 10 views (59 in 19 views with PLAN-03's): the 8 `.btn__reason { text-align: start }` rules (`IncidentSheet:816`, `NewIncidentSheet:258`,
  `NewAssessmentSheet:501`, `NewScopeSheet:389`, `PracticeSheet:854`, `ScopeSheet:638`, `ThreatModelSheet:950`, `RecipeWizardSheet:557`) are what `Button`'s existing `reasonAlign="start"` does: pass it, then check that the kit rule
  beats the reach-in `align-items: stretch` (equal specificity, order); the 16 other status rules need the full-width capability of point (a) from PLAN-03; the 3 `ThreatTable` rules need wrapping at full width and a `Link`
  minimum inline size; `StageActBar:206` (`:global(.notice__actions .btn)`) needs a `Notice` capability: one capability per rule, not one list; (b) vacuous assertions: `web-e2e/tests/mobile.spec.js:739` and `:806` assert
  `.locator('.head').first()` `toBeHidden()` on an element `TargetsEditor` no longer has (an absent element is hidden, so both always pass; `expectNamedCell` checks only that `::before` is not `none`), and
  `web-app/src/lib/views/samm/sheets.test.ts:233` asserts `.row__cap` `toBeNull()` for a removed class: assert the thing the test was written for, and with `mobile.spec.js:560-562` (PLAN-03) make one pass over the weakened e2e
  assertions; (c) `reports.spec.js:347` lost the click-through of the three heading destinations (UA-071 removed the links; the bottom links remain): confirm the destinations are still pinned; `helpers/samm.js:199` swallows any error
  matching `/disposed|Test ended|has been closed/i` in `patchRead` and can hide a real `route.fetch` failure: narrow it; (d) test strength: UA-004 evidence conflict and "Take theirs" untested (`sheets.test.ts:800`), the ScopeSheet focus on the
  next of several conflicts untested (`completion.test.ts:675`), UA-059 asserts only the secondary Save (`sheet.test.ts:197`), UA-037 untested; the UA tags are crossed (`sheet.test.ts:101,162` says UA-003 for UA-001; two tests tagged UA-004);
  (e) layer-3 defects of the late review fixes: `ScopeSheet.svelte:134,136` (`trendRetrying`/`modelRetrying` read untracked, inherited by an effect run started for another reason; `if (!retrying) trendFailure = null` unmounts the notice and
  its retry button), `TargetsEditor.svelte:172` (the due field redrawn drops the focus without an announcement), `SammReleaseView.svelte:63` (`load()` does not clear scope, assessment, model or diff: the previous flow stays under the new
  address) and the retry focus of `ReleaseFlow.svelte:326`, `SammReleaseView:67`, `DocumentReleaseView:140` (`failure = null` at once replaces the pressed button; the same class as UA-007), each with a test that fails without the fix;
  (f) `ThreatTable.svelte:246,342`: `chooseKinds` keeps kinds the six do not offer and its comment says it neither shows nor drops them, but `apply()` drops them and the new test asserts the drop: decide (keep them or say so) and
  remove the dead "other" bookkeeping; (g) `DocumentCompareView.svelte:94` and `SammCompareView.svelte:66-67`: the writable `$derived` pickers no longer reset the other picker when only one query field changes, and `SinceList.svelte:26`
  shifts the colour slot for a comparison that omits a function: decide both on purpose and test them; (h) `RecipeWizardSheet.svelte:366,407,204,210`: no test of the blur-then-live timing in the wizard and no per-consumer statement; whether
  Next stays enabled for an untouched invalid field is not shown (needs a run); (i) 13 `join(', ')` sites remain in the plan views (`IncidentSheet:393`, `StageActBar:86`, `IncidentReleaseView:256`, `SammTrendView:144,146,337`,
  `AssessmentSheet:253`, `PracticeSheet:192`, `ThreatModelSheet:436`, `ThreatTable:256,394`, `CountermeasureEditor:253`, `ThreatDiffValue:40`): `formatList` of `format.ts:147` is the replacement; the 599/767 px rules at
  `PracticeSheet:899`, `EvidenceEditor:355`, `RecipeWizardSheet:567`, `RiskListColumn:71` are to be confirmed as layout against UA-032; (j) the scope pickers of `SammCompareView:266`, `SammTrendView:193` and `RiskRegisterView:132`
  navigate on change without `keepFocus` (not in any spec); (k) not shown by reading, needs a browser: the visual equivalence of the `Link touchTarget` and `--link-min-block-size` replacement in about 15 files and of the `GridTable`,
  `Dumbbell` and `CheckboxGroup` swaps, which the design skill's screenshot critique (owed for PLAN-01, 05, 03 and 04) settles.
- From the cleanup and handle-open pass (2026-12-05, `epic.md` § Decisions), found by re-reading the earlier landings and the Watches against `main` at `87e129d`:
  (a) PLAN-02 left the wizard's `values` and `data` as deep `$state` (`threats/wizard.svelte.ts:66,69`, re-read; `recipe` is `$state.raw`), so UA-121 (`$state.raw` for a replaced answer) is delivered for one answer of three: use `$state.raw`
  where the answer is replaced whole and never changed in place, or say why `values` and `data` are edited in place; with a test that fails on a held-answer mutation; (b) stale integration-lane statements (the lane runs in the merge queue
  and on `main`, `.github/workflows/integration-tests.yml` triggers `merge_group`, `push` to `main` and `workflow_dispatch`, not `pull_request`): `integration-tests/README.adoc:9` says it runs "on pull requests", and
  `doc/development/README.adoc:200-202` (row *Pull-request critical path*) says "while the native integration tests run on every pull request"; the head column the table lacks and the lines moved since the first note, so re-read both at the outline;
  (c) the e2e sweep keyboard test on `/categories` and `/catalogs` is red on `main` since 2026-12-03 (`epic.md` § Open Defects): taken in or run first through `/e2e-sweep-findings` on the operator's word.
  Not collected, because they are the owner's or the design skill's (named in the PLAN-01 and PLAN-02 landings): the browser-support target in `doc/concepts/visual-design.adoc`, the `DateTimeField` zone hint that repeats on every date-time
  field, the screenshot critique of the kit and of `DateTimeField`, the margin column that can still overflow, the six local branches the owner deletes.
- From PLAN-10, one decision, not a fix: the form kit's open and save, 46 % of the rights test (`SchemaForm`, about 75 to 80 % of a warm
  open), is the part PLAN-10 could not remove. Declined here unless the operator stages a plan for `forms/`; PLAN-05's Done-when reads
  the rights-test figure back after its own form-kit change.

- Not collected, on purpose: the wizard's `values` and `data` stay deep `$state` — they are edited in place and are not
  whole API answers, so `$state.raw` there would be wrong (the leaf's layer-2 reading of "one answer of three" is not a
  defect). The `DateTimeField` zone hint that repeats on every date-time field, the screenshot critique over the kit and
  over `DateTimeField`, a browser-support target and the Oxford comma are the owner's and the design skill's, not code
  work of this plan. Port isolation of the local end-to-end run is its own plan if the operator stages it.

## Claim Labels

- OBSERVED: the announcer empties a closing dialog's regions and never re-queues the text — read at
  `web-app/src/lib/shell/announcer.svelte.ts` § `leaveAnnouncementScope`
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: announcer.svelte.ts:99 leaveAnnouncementScope(regions) empties the regions, read at 87e129d
- OBSERVED: `announce('')` returns before touching the pending text — read at `web-app/src/lib/shell/announcer.svelte.ts`
  § `announce`
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: announcer.svelte.ts:65-70 announce: parts empty -> current()[region] = [] then return before pending, read at 87e129d
- OBSERVED: `ANNOUNCED_SAVE_STATES` omits `conflict` — read at `web-app/src/lib/components/SaveState.svelte` §
  `ANNOUNCED_SAVE_STATES`
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: SaveState.svelte:28 ANNOUNCED_SAVE_STATES = draft, saved, failed, read at 87e129d
- OBSERVED: `focusAfter` returns the first connected element without testing that it took the focus — read at
  `web-app/src/lib/focus.ts` § `focusAfter`
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: focus.ts:22-27 returns the first isConnected element after focus(), no activeElement test, read at 87e129d
- OBSERVED: `scopes[scopes.length - 1]` is the Sonar `S7755` site — read at `web-app/src/lib/shell/announcer.svelte.ts` §
  `current`
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: announcer.svelte.ts:46 return scopes[scopes.length - 1], read at 87e129d
- OBSERVED: `trend__tick` keeps `font-size: 11px` behind a disable comment naming the viewBox — read at
  `web-app/src/lib/components/TrendLine.svelte` § `.trend__tick, .trend__axis`
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: TrendLine.svelte:161-162 font-size: 11px behind stylelint-disable naming the viewBox, read at 87e129d
- OBSERVED: `reportDescriptionlessDisables` is not set — read at `web-app/.stylelintrc.json`
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: .stylelintrc.json: git grep reportDescriptionlessDisables finds 0, read at 87e129d
- HYPOTHESIS: `periodWords` is the function Sonar flags at `period.ts:81` (complexity 16) — confirm/refute at
  `web-app/src/lib/configuration/period.ts` § `periodWords` (verify-at-outline)
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: period.ts:81 export function periodWords, the Sonar S3776 site (the SonarQube MCP lists the issue OPEN on main), read at 87e129d
- HYPOTHESIS: a storage notification increments the request counter through `showLocale` — confirm/refute at
  `web-app/src/lib/i18n/index.ts` § the `watchStoredLocale` listener (`:239`) (verify-at-outline)
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: i18n/index.ts:191-193 showLocale increments latestLocaleRequest; the listener at :235 (watchStoredLocale) calls it by the claim, the call itself at :239 not re-read
- HYPOTHESIS: the bottom bar's fallback of 56 px is reserved on desktop where the rail replaces it — confirm/refute at
  `web-app/src/styles/tokens.css` § `--bottom-bar-height` and `web-app/src/lib/shell/barHeight.ts` § `publishBarHeight`
  (verify-at-outline)
  - verdict: unverifiable | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: tokens.css:110 --bottom-bar-height: var(--bar-height) is the fallback; whether the desktop layout reserves 56 px needs a browser
- HYPOTHESIS: the sentence for a conflict already exists as a catalogue key, so the announcement needs none of its own —
  confirm/refute at `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` §
  `save.state` (verify-at-outline)
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: messages_en.properties:136 save.conflict ('... changed by someone else. Decide, then save again.') and :453 documents.save.conflict exist; SaveState.svelte:13 'state.conflict' is an ICON name, not a key, and SaveState holds no $t call by grep, so which key the spoken sentence reuses is for the outline
- OBSERVED: the PLAN-10 section promises CI per-test figures and gives none, and its part table sums to 3,297 ms against a total row of
  3,299 — read at `doc/development/README.adoc` § *The rights test and the threat-sheet test* (`fe6a168`)
  - verdict: corroborated | checked_at: 87e129d | by: quality-improvements/cleanup | rescoped: n/a | evidence: doc/development/README.adoc:669 promises per-test CI figures, the part rows 934+366+713+73+210+161+250+590 = 3,297 against the total row 3,299 at :627
- Verify-first clause: before scoping, re-read each cited line at the plan's base commit; a finding whose code moved or
  was fixed by PLAN-03, PLAN-04, PLAN-05 or PLAN-10 is dropped and named in the PR body.

## Expected Surface

- OBSERVED: `web-app/src/lib/shell/announcer.svelte.ts`
- OBSERVED: `web-app/src/lib/shell/shell.test.ts`
- OBSERVED: `web-app/src/lib/components/SaveState.svelte`
- OBSERVED: `web-app/src/lib/components/Dialog.svelte`
- OBSERVED: `web-app/src/lib/components/components.test.ts`
- OBSERVED: `web-app/src/lib/components/TrendLine.svelte`
- OBSERVED: `web-app/src/lib/focus.ts`
- OBSERVED: `web-app/src/lib/focus.test.ts`
- OBSERVED: `web-app/src/lib/configuration/period.ts`
- OBSERVED: `web-app/src/lib/configuration/period.test.ts`
- OBSERVED: `web-app/src/lib/configuration/editor.test.ts`
- OBSERVED: `web-app/src/lib/categories/editor.test.ts`
- OBSERVED: `web-app/src/lib/reports/reports.test.ts`
- OBSERVED: `web-app/src/lib/views/SettingsView.svelte`
- OBSERVED: `web-app/src/lib/i18n/index.ts`
- OBSERVED: `web-app/src/lib/i18n/index.test.ts`
- OBSERVED: `web-app/src/lib/forms/dateTime.ts`
- OBSERVED: `web-app/src/lib/forms/dateTime.test.ts`
- OBSERVED: `web-app/src/lib/incidents/model.ts`
- OBSERVED: `web-app/src/lib/incidents/model.test.ts`
- OBSERVED: `web-app/src/lib/format.ts`
- OBSERVED: `web-app/src/lib/documents/display.ts`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `web-app/src/lib/components/FieldFrame.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaField.svelte`
- OBSERVED: `web-app/src/lib/forms/table.test.ts`
- OBSERVED: `web-app/src/lib/threats/wizard.svelte.ts`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `web-app/src/lib/components/Button.svelte`
- OBSERVED: `integration-tests/README.adoc`
- OBSERVED: `web-app/src/lib/threats/wizard.svelte.ts`
- OBSERVED: `web-e2e/tests/a11y-sweep.spec.js`
- OBSERVED: `web-e2e/tests/helpers/a11y.js`
- OBSERVED: `web-app/src/lib/components/Notice.svelte`
- OBSERVED: `web-app/src/lib/components/Link.svelte`
- OBSERVED: `web-e2e/tests/reports.spec.js`
- OBSERVED: `web-e2e/tests/incidents.spec.js`
- OBSERVED: `web-e2e/tests/helpers/samm.js`
- OBSERVED: `web-app/src/lib/components/EmptyState.svelte`
- OBSERVED: `web-app/src/lib/components/GridTable.svelte`
- OBSERVED: `web-app/src/lib/views/`
- OBSERVED: `web-e2e/tests/mobile.spec.js`
- OBSERVED: `web-app/.stylelintrc.json`
- OBSERVED: `web-app/src/styles/stylelint.test.ts`
- HYPOTHESIS: `web-app/src/styles/tokens.css`
- HYPOTHESIS: `web-app/src/styles/base.css`
- HYPOTHESIS: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- HYPOTHESIS: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`

## Dependencies and Sequencing

- Depends on: PLAN-03, PLAN-04 and PLAN-05 landing (its last lint deliverable widens the stylelint scope over `views/`,
  which those plans clean first, and its `## Collected Issues` takes their residue); PLAN-10 landing (the collected
  list takes its residue too). The operator may emit it earlier; then deliverable 5's scope widening and deliverable 6
  wait for the next run.
- Overlaps with: PLAN-03 and PLAN-04 (the two message catalogues, appends of different keys; PLAN-03 `views/`
  directories, none of which this plan edits; PLAN-04 and `doc/specification/rest-api.adoc`, sequenced by the dependency), PLAN-05
  (none: `forms/RowEditor.svelte` is PLAN-05's).
- Adjacent to: `forms/RowEditor.firstField`, which PLAN-05 fixes; `web-e2e/tests/configuration.spec.js`, which asserts the
  Oxford-comma list and stays untouched.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-11-residue-collector.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
