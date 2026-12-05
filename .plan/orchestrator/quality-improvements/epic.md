# Epic: Quality improvements

slug: quality-improvements

> Hand-written narrative for one epic under `.plan/orchestrator/quality-improvements/`. The layout and
> authority contract live in the central standard — see
> `persona-plan-orchestrator/standards/orchestration-model.md`. The ledger JSON files
> (`status.json`, the `queue/{PLAN-ID}.json` rows) and `resume_anchor.md` are the machine
> authority; any statement here that conflicts with them is stale prose.
>
> START HERE and the Ordered Queue are not in this file. They live in the generated,
> git-tracked `queue-view.md` next to it (see the Persist / Stop-Resume Contract in that
> standard). `queue-view.md` is never hand-edited. A merge conflict in it is never merged by
> hand: merge the source files, run
> `python3 .plan/execute-script.py plan-marshall:plan-orchestrator:orchestrator regenerate-view --slug quality-improvements`
> on the merged tree, and `git add` the result.

## Vision

A standing, general quality-improvement epic for Audit Notary. Its first source is the UI audit of 2026-11-29
(`sources/ui-audit-2026-11-29.md`, taken at commit `81b5694`; `web-app/` is unchanged up to `b540cbe`): 124 findings
(15 MAJOR, 67 MINOR, 42 NIT) and 19 design questions about the web app, measured against Modern Web Guidance, frontend
design, Svelte best practice and the project's own `audit-notary-design` rules. The findings touch about 120 of the
175 `.svelte` files, which is too much for one plan and one pull request (the owner's limit is 100 files per PR). The
epic is done for this source when every accepted finding has shipped, the two deferred findings are decided, and every
design question is answered. Later quality sources (further audits, review findings) join as new workstreams.

## Queue annotations

- PLAN-01 — The shared kit (components, shell, templates, forms kit, styles, lint). PLAN-03 and PLAN-04 use its
  `focusAfter` helper, the shell announcer, the bar-height and target-size tokens, the Link target prop, the TextField
  `url` type and the component styling API. Six deliverables, kept as one plan by decision (see Decisions).
  SHIPPED 2026-12-03 as four stacked PRs #82, #84, #86, #87 (`2a8f132`; 78, 72, 39 and 18 files, 156 unique); landing
  `landings/PLAN-01.md`. Merged with an unanswered review thread on #82 and one open Sonar MINOR (Watches).
- PLAN-02 — The logic modules. Independent of PLAN-01; wave 1 pairs PLAN-01 with PLAN-02. They share four files
  (`PersonPicker.svelte`, `ReadValue.svelte`, `messages_en.properties` and `messages_de.properties`), so `next` asks
  the operator before running both together. Expected answer: yes, because the catalogue changes are appends of
  different keys. SHIPPED 2026-12-03 as #81 (`c64b46e`, 73 files); landing `landings/PLAN-02.md`. 19 test files outside
  the declared surface (accepted at the pre-merge gate); merged with one open Sonar CRITICAL (Watch).
- PLAN-03 — Views I (documents, directory, catalogs, categories, configuration, access, start pages). Depends on
  PLAN-01 and PLAN-02.
  SHIPPED 2026-12-04 as #94 (`dde328c`, 60 files); landing `landings/PLAN-03.md`. Focus, announcements and wording done in the named views; UA-052 partial (32 `:global` rules left in 9 views),
  UA-012 half dead (`data-sveltekit-keepfocus` does nothing in SvelteKit 3.4.0), UA-069 open; CodeRabbit answered inside a thread on the final head and gave no fresh summary (corrected 2026-12-05).
- PLAN-04 — Views II (SAMM, incidents, threats, ISMS, reports). Depends on PLAN-01 and PLAN-02. It can run beside
  PLAN-03: they share only the two message catalogues.
  SHIPPED 2026-12-05 as #96 (`0edcd5f`, mock, 4 files) and #98 (`df79aec`, views, 63 files); landing `landings/PLAN-04.md`. UA-052 partial (27 `:global` rules left in 10 views, 8 of them removable by `reasonAlign`),
  two vacuous e2e assertions, the screenshot critique deferred by the owner.

- PLAN-05 — Validation timing in the forms kit (design question 11, the operator's option 2). Depends on PLAN-01;
  disjoint from PLAN-02, PLAN-03 and PLAN-04, so it pairs with whichever view plan is free.
  SHIPPED 2026-12-04 as #93 (`81909e5`, 15 files); landing `landings/PLAN-05.md`. Blur-then-live in the forms kit plus the folded `RowEditor.firstField`;
  three spec premises did not hold (see Decisions); the rights-test read-back is met (437 and 1,354 ms at a load of 12.7 to 17.5).
- PLAN-06 — Build and test duration: baseline and targets, the Maven reactor, the Vitest runner, the integration-test
  lane, the CI levers the operator picks, and (deliverable 6, merged in from PLAN-07 on 2026-11-30) the slowest Vitest
  files without real-time waits and the lower `testTimeout`. Runs first while PLAN-01 and PLAN-02 are parked; PLAN-01
  and PLAN-02 resume after it lands, PLAN-03 to PLAN-05 start after it. SHIPPED 2026-11-30 as #73 (`315a123`); landing
  `landings/PLAN-06.md`. PLAN-01 and PLAN-02 are running again (the operator, 2026-11-30).
- PLAN-08 — The duration of the local full end-to-end run (WS-03): baseline, shards with their own mock and dev server,
  balance and a stop-early limit, docs. Staged 2026-11-30 after the operator's report that two e2e runs held both daemon
  slots for 66 and 48 min. Depends on nothing; runs while PLAN-01 and PLAN-02 are parked, and they rebase onto it. No
  coverage is dropped (owner point 165 stays the owner's) and no CI lane is added (Watch below).
  SHIPPED 2026-12-01 as #78 (`5c35a99`, 49 files); landing `landings/PLAN-08.md`. The operator changed it while it ran
  (default and `sweeps` targets, a post-merge `E2E Sweeps` workflow, the skill `/e2e-sweep-findings`); the under-10-minute
  target was not reached (CI floor about 18 minutes at 2 shards).
- PLAN-09 — Tests that time out under load (WS-03): the recurring `Test timed out in 15000ms` of the web-app unit tests
  (13 files, six runs of PLAN-08) made cheap without raising the limit, and the three Playwright failures of a sharded run
  settled as load or race. Staged 2026-12-01. Depends on nothing; PLAN-01 to PLAN-05 start after it and rebase onto it.
  SHIPPED 2026-12-02 as #79 (`9b57a17`, 16 files); landing `landings/PLAN-09.md`. Narrowed twice on measurement (8 test
  files, not 13); the limit stays 15,000; two Playwright races fixed; one residual under load (the rights test).
- PLAN-10 — The rights test that still times out under load (WS-03): the residual of PLAN-09 (`configuration.test.ts`,
  26.0 s at a load of about 41, 1 s on CI) and the slowest test of the suite (`threats/sheet.test.ts`, 8.6 s, above
  PLAN-09's 7.5 s line); find where the cost goes, remove it in the test, the component or the runner without raising the
  limit. Staged 2026-12-02 on the operator's word ("2"). Depends on nothing; shares `forms/RowEditor.svelte`,
  `forms/TableField.svelte` and `web-app/README.adoc` with PLAN-01 and `threats/sheet.test.ts` with PLAN-02 (both parked).
  SHIPPED 2026-12-03 as #88 (`fe6a168`, 7 files; the lane's `#85` is the closed first PR); landing `landings/PLAN-10.md`. A test-side
  fix: five full runs at a load of 12.6 to 17.6 with no timeout, the rights test at most 1,646 ms; not shown at a load of 40 or more;
  the form kit's open and save (46 %) is left to a change of `forms/`.
- PLAN-07 — SUPERSEDED by PLAN-06 deliverable 6 (2026-11-30); row `superseded`, row and spec archived.

## Decisions

- 2026-11-29 — Epic opened as a general quality-improvements epic; its first source is the UI audit of 2026-11-29.
  `parallelization_scope` is 2 (the operator's choice; the recommendation was 1).
- 2026-11-29 — Accepted findings: all except UA-053 and UA-089 (deferred) and UA-085 (declined). Partially accepted:
  UA-002 (keep the revision Select, which audit-notary-design §1 names a choice; fix only the focus and the
  announcement after the re-key) and UA-056 (keep the stage word for screen readers only, as `visual-design.adoc:334`
  decides; correct the misleading CSS comment instead of showing the word). Every cited file:line was re-read at
  `b540cbe` and matches the audit's description. Corrections to the audit's counts: UA-119 is 65 `class:` directives
  in 41 files, not 10; UA-052 is 134 `:global(.btn|.chip|.link…)` overrides in 49 files, as reported.
- 2026-11-29 — UA-085 declined: overtaken reads are already discarded by generation counters, so correctness holds; a
  caller AbortSignal changes the client API for a NIT-level saving. Reopen only if a measured slowness appears.
- 2026-11-29 — UA-053 (STRIDE kinds as switches) deferred to design question 9, and UA-089 (a table under each
  practice Dumbbell) deferred to design question 17: both change the closed vocabulary or the chart rule, which is the
  operator's call.
- 2026-11-29 — Cut: four plans in two waves, by layer rather than by audit cluster, so that each wave is a pair that
  can run in parallel and so that every file is touched by as few plans as possible: PLAN-01 kit ∥ PLAN-02 logic, then
  PLAN-03 views I ∥ PLAN-04 views II. A cut by cluster (focus, forced colours, vocabulary…) would have touched the same
  view files in every plan and forced strictly sequential runs. A finding whose fix spans the kit and a view is split:
  the kit part goes in PLAN-01, the view part in the plan that owns the view.
- 2026-11-29 — Split guard: PLAN-01 keeps six deliverables. They change the same ~30 component files and define the
  API (helper, announcer, tokens, props) that PLAN-03 and PLAN-04 consume; two kit plans would overlap on those files
  and could not run in parallel. If its change set nears 100 files, the plan ships it as stacked PRs by deliverable
  group (the owner's PR rule), not as a second plan.
- 2026-11-29 — Design questions 13 (form and Enter), 14 (datalist for the person picker), 16 (the theme mechanism)
  and 19 (monospace for small labels): no change; the repository's rule stands, as the audit itself concludes.
- 2026-11-29 — handle-open, watches (decided by the orchestrator, confidence 95 > threshold 90): both watches stand
  and are not retired — nothing has landed yet (all four rows `staged`). The UA-110 re-check belongs to PLAN-01
  (`plans/PLAN-01-shared-kit.md:129`, `:205`); the ≤ 100-file count is re-checked by `analyze` at the landings of
  PLAN-01 and PLAN-04 (`PLAN-01…:177`, `PLAN-04…:151`). Follow-up: `analyze` at those landings, no plan.
- 2026-11-29 — Design question 1 (reduced motion and colour fades): split the duration token into motion and fade, so
  that colour fades survive reduced motion? Recommendation: keep "everything collapses to 0 ms" (simplest, no defect).
  — DECIDED 2026-11-29 by the orchestrator (confidence 82 > 74, the operator's 75 % instruction): no change — `styles/tokens.css:370-374` zeroes every duration and the skill's §2 Motion ("Everything collapses to 0 ms") is a stricter, defect-free reading of reduced motion.
- 2026-11-29 — Design question 2 (what triggers 44 px targets): `pointer: coarse` or the phone width? PLAN-01 puts the
  trigger behind one target-size token, so either answer is a one-line change. Recommendation: width or coarse pointer.
  — DECIDED 2026-11-29 by the orchestrator (80 > 74): `(max-width: 767px), (pointer: coarse)` — phones keep their targets (`styles/tokens.css:378`), touch tablets and laptops gain them. Follow-up: PLAN-01 deliverable 4 (UA-032 bullet), spec amended.
- 2026-11-29 — Design question 3 (hover fades as motion): instant hover, or name hover feedback as allowed motion?
  Recommendation: name it as allowed. — DECIDED 2026-11-29 by the operator (option 1): hover feedback is allowed motion — the skill's §2 Motion and `visual-design.adoc` gain "and the colour answer to a pointer (hover, press), at `--duration-fast`"; the four fades (`components/Button.svelte:104`, `components/RowLink.svelte:46`, `shell/NavRail.svelte:157`, `components/Toggle.svelte:58`) stay. Follow-up: PLAN-01 deliverable 4, spec amended.
- 2026-11-29 — Design question 4 (the translucent top bar): opaque bar, or a `--color-bg-bar` token with contrast
  pairs in `tokens.test.ts`? Recommendation: the token with its pairs. — DECIDED 2026-11-29 by the operator (option 1): an opaque top bar — `background-color: var(--color-bg-app)`, no backdrop blur (`shell/TopBar.svelte:103-104`), so the pairs already tested against `--color-bg-app` cover it (muted text on the 8 % bleed of near-black content computed at about 4.48:1). Follow-up: PLAN-01 deliverable 4, spec amended.
- 2026-11-29 — Design question 5 (the mascot beside an attention notice on DueView and SignedOutView): does an
  attention notice end the calm surface? Recommendation: yes, hide the mascot then. — DECIDED 2026-11-29 by the orchestrator (80 > 74): yes — the skill already bars the mascot from warnings (SKILL.md §2 The mascot, checklist "the mascot is gone while a refusal or an error shows"), and `views/DueView.svelte:224` and `views/access/SignedOutView.svelte:25` can stand under an `attention` notice (`ConfigurationStartNotice.svelte:62`, `shell/AccessNotices.svelte:15`). Follow-up: rule text in PLAN-01 deliverable 5, the views in PLAN-03 deliverable 2; specs amended.
- 2026-11-29 — Design question 6 (command palette and More as popovers): stay modal Dialogs, or non-modal popovers
  (Popover Baseline since 2025-01-27)? Recommendation: keep modal until a browser target is declared. — DECIDED 2026-11-29 by the orchestrator (78 > 74): keep the modal Dialogs (`shell/BottomBar.svelte:51`, AUN-WEB-3). PLAN-01 deliverable 2 fixes the dialog contract itself; a non-modal palette is a behaviour change that no finding asks for.
- 2026-11-29 — Design question 7 (where announcements live): one shell announcer speaking end states only?
  PLAN-01 builds the persistent announcer (UA-039) but keeps what is spoken unchanged. Recommendation: yes, end states
  only, as a follow-up plan. — DECIDED 2026-11-29 by the operator (option 1): one shell announcer that speaks end states only, folded into the current plans rather than a follow-up plan — PLAN-01 deliverable 1 (announcer, SaveState, TriagePage), PLAN-03 deliverable 2 and PLAN-04 deliverable 1 move the sheets' status lines onto it. Specs amended the same day.
- 2026-11-29 — Design question 8 (stage tabs): keep wrapping tabs with manual activation? UA-001's focus fix applies
  either way. Recommendation: keep. — DECIDED 2026-11-29 by the orchestrator (85 > 74): keep — wrapping tabs and phone rows are the agreed design (`doc/concepts/visual-design.adoc:344`, `components/StageTabs.svelte:37`, `:191`); UA-001's focus fix in PLAN-04 holds. PLAN-04 spec note updated.
- 2026-11-29 — Design question 9 (multi-select and switch): add a CheckboxGroup member for the STRIDE kinds (decides
  UA-053)? Recommendation: yes. — DECIDED 2026-11-29 by the orchestrator (80 > 74): yes — the STRIDE kinds are a multi-select drawn as switches (`views/threats/ThreatTable.svelte:507`, `Toggle`). UA-053 is accepted. Follow-up: `CheckboxGroup` in PLAN-01 deliverable 5, its use in PLAN-04 deliverable 2; specs amended.
- 2026-11-29 — Design question 10 (dialog heading level and `closedby`): h1 in modals, click-outside dismissal?
  Recommendation: keep h2 and Escape only. — DECIDED 2026-11-29 by the orchestrator (85 > 74): keep h2 and Escape only (`components/Dialog.svelte:44`, `:28` `showModal`); `closedby` has limited availability and no finding needs click-outside dismissal.
- 2026-11-29 — Design question 11 (validation timing): check on blur and clear on input in SchemaForm and RowEditor?
  Recommendation: yes, as a later plan. — DECIDED 2026-11-29 by the operator (option 2): check on blur, then live on input, in SchemaForm, SchemaField and RowEditor, with the Validation section of `doc/specification/web-app.adoc` — as its own small plan, not in PLAN-01 (no view plan touches the forms kit, and PLAN-01 is the plan nearest the 100-file limit). Follow-up: stage PLAN-05 (validation timing, WS-01) when the operator asks; it is not staged by this decision.
- 2026-11-29 — Design question 12 (`aria-required`): add it despite the word *required* in the label?
  Recommendation: no. — DECIDED 2026-11-29 by the orchestrator (82 > 74): no change. Correction to the audit's premise: `components/TextField.svelte:88` and `Select.svelte:100` already pass native `required`, used by the plain forms (WelcomeView, LoginView, ProfileView, PersonsView, MembershipsEditor, StepUpDialog). SchemaForm marks the word only (`forms/SchemaField.svelte:49`) on purpose, because a missing mandatory field is no error on a draft or a save (`doc/specification/web-app.adoc:301`); `aria-required` there would claim a requirement the save does not have.
- 2026-11-29 — Design question 15 (stores and runes): move i18n and the app stores to runes, leaving session and
  step-up to Token Sheriff? Recommendation: not now. — DECIDED 2026-11-29 by the orchestrator (85 > 74): not now — stores remain supported in Svelte 5, session and step-up wait for Token Sheriff (ADR-0004), and moving i18n and the app stores (`stores/app.ts`, `i18n/index.ts`) is a refactor no finding needs. Reopen with the Token Sheriff session layer.
- 2026-11-29 — Design question 17 (a table under each practice Dumbbell; decides UA-089): Recommendation: no, the rows
  already state from, to and change in words. — DECIDED 2026-11-29 by the orchestrator (82 > 74): no table — every Dumbbell row carries the name, both scores and the change as text (`components/Dumbbell.svelte:94`), the track is `aria-hidden`, and the rule accepts direct labels or a table. UA-089 is declined; PLAN-04 spec updated.
- 2026-11-29 — Design question 18 (a heading inside a Disclosure): a Disclosure variant of an h2 and a button with
  aria-expanded? Recommendation: yes, together with design question 11 as a later plan. — DECIDED 2026-11-29 by the orchestrator (78 > 74): yes, but in the current plans rather than a later one (the same reasoning as design question 7) — the heading variant of `Disclosure` in PLAN-01 deliverable 5, its use at `views/categories/CategoryEditorView.svelte:338` in PLAN-03 deliverable 2; specs amended.

- 2026-11-29 — handle-open: the operator set the bar for this run to "apply all decisions where you are at least 75 %
  confident" (effective threshold 74 instead of the knob's 90). Every decided design question was re-read at
  `file:line` in the run. UA-053 moves from deferred to accepted (PLAN-04); UA-089 moves from deferred to declined.
  Design questions 3, 4 and 11 stayed below 75 % and went to the operator, who answered all three the same day. Every
  design question of the source is now settled.

- 2026-11-29 — The design skill was renumbered by PR #67 (merged 2026-11-29, `324b7c2`): it gained § 1 *The lenses*,
  so the audit's § 1 is now § 2 *Before you design*, its § 2 is § 3 *The rules of the register* (Motion, The mascot,
  Forms), its § 3 is § 4 *Copy* and its § 4 is § 5 *Accessibility checklist*. The rule texts are unchanged. The
  specs cite the new numbers with the section names; the source report and the entries above keep the audit's
  numbers. PR #68 (`ca91c8a`) loads `project:audit-notary-design` in every plan-marshall task of the `javascript`
  domain (now also selected by `**/*.svelte` and `**/*.ts`), which carries the specs' standing design constraint
  into each task; no spec change needed. Neither PR touches `web-app/`, so every OBSERVED claim checked at `b540cbe`
  still holds at `ca91c8a`.
- 2026-11-29 — PLAN-01 and PLAN-02 confirmed running by the operator (rows `running`; plan ids
  `quality-improvements-plan-01-shared-kit` and `plan-02-logic-modules`).
- 2026-11-29 — Build duration joins the epic as WS-03 on the operator's request ("make a plan to optimize all
  durations, local and CI, at least if they are not extremely good yet"). Measured: local `clean verify` 2:50 min
  (1:21–1:37 three days earlier), of which the Web App 1:33 and its Vitest suite about 60 s (18 s on 2026-11-26); on
  CI the native integration lane 8.6–9.8 min per run (PRs #50, #55, #60, #62), paid on the PR and again in the merge
  queue, beside `build` 3–5 min and `sonar-build` 4–6.5 min. Not "extremely good", so two plans: PLAN-06 (runner,
  reactor, CI lane and levers — runs now, no overlap) and PLAN-07 (the slow test files — after the view and forms plans
  have changed them). Policy levers (native tests only in the queue, Java 27 only in the queue, `.github/project.yml`)
  stay the operator's and the owner's decision inside PLAN-06.
- 2026-11-30 — The bootstrap session's final report (Steps 0 to 11, last PR #63 `81b5694`) read and checked against
  ground truth: CI on `main` green through `39776d3`; every review thread of #63 resolved (CodeRabbit did not
  re-review the last wording commit `2b29b0e`, Sourcery approved it — no action); `web-app/`, `web-mock/` and
  `web-e2e/` unchanged `81b5694..39776d3`; the owner questions it lists are recorded in `doc/concepts/web-app.adoc`,
  `doc/concepts/visual-design.adoc` and `doc/specification/rest-api.adoc` § Decided with the completion (points 162
  to 172). Two of its claims corrected: the mock's masking IS recorded (`web-mock/README.adoc:501`, only `password` and
  `j_password`; no credential under another member or in a query) — only the owner question about it is not; the
  route-list check is recorded as an open question (`doc/concepts/web-app.adoc`, `0bebd7e`). Taken into the epic on
  the operator's "yes": point 164 is answered by PLAN-07 (faster files, then a lower `testTimeout`; not a higher
  limit); the follow-ups below under Watches. Left to the owner and the repository docs, not this epic: the server's
  shell gaps (171) and everything step-up or session (48, 89, 116, 120, 122, 123, 172 — Token Sheriff, ADR-0004), the
  wording questions (100, 166, 167), the product questions (82, 83, 101, 107, 112, 129, 148, 154, lifecycle 25) and
  the accepted limits.

- 2026-11-30 — PLAN-01 and PLAN-02 PARKED by the operator ("both running plans are struggling with the test
  duration. I paused both"). Rows `running` → `parked`; both worktrees and branches stay as they are. The tests are
  the common blocker, so PLAN-06 (Vitest runner, reactor, CI lane) is emitted ahead of its place in the order: it is
  disjoint from every other spec and has no dependency. PLAN-07 (the slow files) is NOT emitted: it depends on
  PLAN-03 to PLAN-06, and it shares 70 files with PLAN-01's footprint and 23 with PLAN-02's, so running it now would
  collide with both parked plans on resume. Follow-up: when PLAN-06 lands, PLAN-01 and PLAN-02 resume onto its runner
  settings; whether PLAN-07's slow-file work should then be pulled ahead of PLAN-03 and PLAN-04 is a decision for
  PLAN-06's landing. PLAN-06 deliverable 3 forbids editing `*.test.ts` under `views/` and `forms/`, so it does not by
  itself remove the real-time waits that PLAN-07 owns.

- 2026-11-30 — PLAN-07 merged into PLAN-06 on the operator's instruction ("add the test fixes as an other deliverable
  and restructure the plan and land it"). The slow-file work is now PLAN-06 deliverable 6, after the runner
  deliverable 3, so its file list is the cost the runner settings did not remove. PLAN-07's row is `superseded` by
  PLAN-06 and its row and spec are archived. This replaces the previous entry's "PLAN-07 not emitted": the overlap
  with the parked plans (70 files with PLAN-01's footprint, 23 with PLAN-02's) was reported to the operator the turn
  before, who chose to proceed; the spec limits deliverable 6 to test files so that the parked branches rebase over
  it. Scope guard: PLAN-06 now has six deliverables, kept as one plan on the operator's decision (the runner decides
  which files are still slow); deliverable 6 ships as stacked PRs by lens if it nears 100 files. PLAN-06 is therefore
  the first plan of the epic to touch test files under `views/`, `forms/` and `components/`; PLAN-03 to PLAN-05 then
  change the already-fast tests.

- 2026-11-30 — PLAN-01 and PLAN-02 running again on the operator's word ("the paused plans are running again"); rows
  `parked` → `running`; both plans read `5-execute` in progress with their worktrees present.
- 2026-11-30 — Inbox drain, `plan-06-build-pipeline-duration-001` to `-010` (kind `candidate-lesson`, from PLAN-06's
  lessons and retrospective steps): all ten PROMOTED, none duplicates an existing lesson (the local corpus was empty).
  Filed as lessons `2026-11-30-19-001` to `-010` (message n → lesson: 002→001, 003→002, 004→003, 005→004, 006→005,
  007→006, 008→007, 009→008, 010→009, 001→010). Every component is a plan-marshall bundle, which this repository does
  not own, so each was filed with `--allow-foreign-store` into the local store; the `lessons` verb routes them to the
  owning repository. Owners: `automatic-review` (review finding needs build evidence; reopened-finding loop-back),
  `phase-5-execute` (inherited failures behind an early red gate; build-server preflight), `phase-4-plan`
  (orchestrator-tier verification tasks), `manage-change-ledger` (commits outside the task flow), `manage-tasks`
  (`changed_files` takes other tasks' dirty files), `manage-architecture` (execution tier never leaves
  "unmeasured"), `build-server-client` (plan id on every build), `phase-3-outline` (measure a slow-test cause before
  planning). Messages 004 and 008 are two halves of one problem (plan shape versus tier measurement) and stay two
  lessons; 005 and 010 likewise (commit rows versus build rows).

- 2026-11-30 — PLAN-06 landing reconciled (#73, `315a123`, 14 files, merge queue, squash): row `shipped`, `pr` `#73`,
  `landing` `landings/PLAN-06.md`; three-layer analysis by one read-only leaf, every `checked` point re-read. No layer-3
  defect confirmed. What the landing shows: the plan's own spec was partly refuted by its own measurement (two
  hypotheses, persisted `contradicted` on claims 6 and 7); Done-when 3 cannot be shown by the PR's own run once lever (a)
  removed the lane from `pull_request`; of three numeric targets only the PR critical path was met (299 s `sonar-build`
  in one CI run, an unchanged job with a 5:58 median) and the Vitest loop (98.8 s at head against 57.6 s at base, under
  load) and local `verify` are not reached. Owner point 164 is settled by the PR (15 s `testTimeout`, scoped queries).
  Order consequence: PLAN-01 and PLAN-02 rebase onto `315a123` and `6cb175e` (the PR #74 JaCoCo fix); PLAN-03 and
  PLAN-04 start after both, PLAN-05 after PLAN-01.

- 2026-11-30 — PLAN-08 staged (WS-03, `plans/PLAN-08-e2e-duration.md`) after the operator's report that the e2e runs of
  PLAN-01 and PLAN-02 held both daemon slots for 66 and 48 min, and the question why PLAN-06 measured 4 minutes.
  Verified before staging, not taken from the report: the runs were not stuck (log files written within the second, 1,680
  of 2,246 and 1,302 of 2,239 tests done, one worker, ~3 s each); the daemon queue held two `active` and no waiting job
  (the `pm-web-app` jobs of the report are not this repo's); CI never runs the suite (`skipPlaywrightTests`), so the
  4:59 and the 5-15 s Web E2E rows are the unit path, not the Playwright run, which PLAN-06's spec and landing never
  covered. `theme-readability` (893 tests) and `a11y-sweep` (341) are 55 % of the tests and ~two thirds of the time. Four
  deliverables, so no split-guard decision. Decided: PLAN-08 speeds the run up with no test dropped (shards, each with its
  own mock and dev server; a stop-early limit) and leaves the two owner decisions out, the sweep's coverage (point 165)
  and where Playwright runs in CI (Watch). PLAN-01 and PLAN-02 are `parked` again on the operator's word; PLAN-08 is
  emittable because both slots are free and its surface is disjoint from both live plans (0 shared files, no overlap
  prompt); the directory overlap with the view plans' `web-e2e/` hypotheses is sequenced by their dependency.

- 2026-12-01 — PLAN-08 landing reconciled (#78, `5c35a99`, merge queue, no bot review by the operator's ruling): row
  `shipped`, `pr` `#78`, `landing` `landings/PLAN-08.md`, `plan_marshall_plan_id` stamped. Analysis read the plan's own
  archived logs and `origin/main`: the shipped plan differs from the staged spec by the operator's mid-execute changes
  (message 006); the under-10-minute target is not met (about 18 min floor at 2 shards on a 4-CPU runner); and the plan's
  own runs show the Vitest timeouts under load (PLAN-06's Watch, now observed: 4, 5, 4, 27, 1, 2 of 2,962) and three
  Playwright failures in a 4-shard run. Both go to PLAN-09. Not re-run by the orchestrator: the 2,239 total (`--list`).
  The fourteen messages: 001–005 and 011–013 are plan-marshall defects, promoted into the local lesson store
  (`2026-12-01-17-001..008`, `--allow-foreign-store`, as on 2026-11-30; route them with the `lessons` verb); 006
  observed (epic knowledge: a spec for duration work states a wall-clock budget for the default run and not a long
  serial baseline, and a local timing run first checks that its ports are free — a foreign mock held 7420 and
  invalidated run 3; PLAN-09's spec follows both); 007 observed (a project fact for `web-e2e`, shipped in
  `run-shards.js` and its README: a non-zero shard exit is not the early-stop signal); 008 observed (see Watches: PR
  without bot review); 009 dismissed, no defect (three argparse rejections of the plan's own calls: `qgate query`,
  `list --limit`, `qgate list` without `--phase`, in its work log); 010 dismissed, no defect (the commit-ledger guard of
  `manage-status` doing its job on a commit with no `kind=change` row); 014 reconciled. Two operator-ruled gaps are
  recorded rather than corrected: the merge without CodeRabbit (grant `barrier-ask-override` at `b8066b7`) and the
  pre-push gate run without the web-app tests (`-Dskip.npm.test=true`).
- 2026-12-01 — PLAN-09 staged (WS-03, `plans/PLAN-09-slow-tests-under-load.md`) on the operator's word ("stage the next
  test fix plan right now"), chosen from the evidence of PLAN-08's logs, not from the E2E Sweeps run (not finished).
  Four deliverables, no split-guard decision. `testTimeout` is not raised (PLAN-06's rule). Gate reads: lint clean,
  declarative surface, `emit_allowed`; against the live plans it shares 3 files with PLAN-02 (`forms/pickers.test.ts`,
  `threats/sheet.test.ts`, `threats/wizard.test.ts`) and 4 with PLAN-01 (`web-app/README.adoc`, `forms/pickers.test.ts`,
  `forms/table.test.ts` and one more), so the gate asks for the operator's answer on emit. Both plans are parked, so the
  overlap is a rebase cost after PLAN-09 lands, not a concurrent edit: they stay parked until it lands.
- 2026-12-02 — PLAN-09 landing reconciled (`landings/PLAN-09.md`; #79, `9b57a17`; `landing-check` complete, 14 messages
  drained). Verified against the diff: `testTimeout` 15,000, no workflow/dependency/`project.yml` change, net +1 test
  (2,962 → 2,963; `editors.test.ts` 40 → 39 by merging the two 200-row tests, the limit proven in `threats/model.test.ts`).
  Not met, and said so in the documents: no idle figure, slowest 8.6 s against 7.5 s, five clean loaded runs, clean
  sharded e2e runs. Three bot findings (weakened role-query replacements) were real and fixed. Dispositions: 001+002,
  006-008, 009+010, 011, 012, 013 → six local lessons (`2026-12-02-16-001..006`); 003 and 004 → Watch (architecture
  data); 005 → no new rule (memory `use-ci-as-neutral-ground-for-timing`); 014 → this entry. The incomplete-landing defect
  did not recur. PLAN-01 and PLAN-02 stay parked until the operator resumes them; they rebase onto `9b57a17`.
- 2026-12-02 — PLAN-10 staged (WS-03, `plans/PLAN-10-rights-test-under-load.md`) on the operator's choice of the second
  option offered at the PLAN-09 landing. Four deliverables, no split-guard decision. `WS-03`'s charter restored from
  `workstreams/archive/`. Gate reads: Done-when lint clean, declarative surface, 9 paths mapped. The spec states the one
  fact the plan is built on: on CI the slowest test of `configuration.test.ts` took 0.90 to 1.39 s at the baseline, while
  the rights test takes 6.0 s to 32.8 s locally, so the cost is in how the local run amplifies it (fake-timer `waitFor`,
  workers beside `-T 1C`, nested row-editor validation), not in the volume of the test: three HYPOTHESIS labels for the
  outline to verify. `overlap_prompt_required` is true (3 files with PLAN-01, 1 with PLAN-02, all HYPOTHESIS or a test file
  also in PLAN-04); both are parked, so the answer is the operator's at emit.
- 2026-12-02 — The two sentences PLAN-08 left stale are folded into PLAN-10 deliverable 4 (operator: "fold it into and
  land"): `doc/concepts/web-app.adoc:466` and `doc/specification/rest-api.adoc:7885` still say the accessibility sweep adds
  about 20 minutes to the full end-to-end run, which is untrue since #78 (the sweeps are their own target; the doc
  surface was checked with `git grep` on `origin/main` at `9b57a17`). Surface now 11 paths, a Done-when added; lint clean.
- 2026-12-03 — PLAN-02 landing reconciled (PR #81, `c64b46e`, 73 files, `landings/PLAN-02.md`; `landing-check`
  `complete: false`, folded into the Open Defect). Verified against git, the provider and a read-only three-layer leaf:
  seven of seven deliverables trace to code and tests; Done-when 3 (open Sonar findings 0 or operator-selected) is NOT met
  (one open CRITICAL, `period.ts:81`, gate `OK`); "tests fail without the change" was argued, not run, and the leaf reads
  three of the new tests as passing on the old code; five minor layer-3 defects (stale theme control in Settings, a
  request-counter overtake, an autumn-overlap one-hour shift, "Due in 0 minutes", the list docblock and e2e wording). No fix
  is staged: the choice is the operator's. Layer-1 verdicts were not persisted (`corpus set-verdict`) because the spec
  leaves the live corpus in the same act. 19 candidate-lesson messages: 13 local lessons (`2026-12-03-07-001..013`);
  PLAN-03, 04 and 05 folded (a numeric Sonar read at the head and an observed red run; no file surface added, lint clean);
  Watches added for the Sonar CRITICAL and the fixed e2e ports, the architecture-data Watch extended. Concurrency:
  PLAN-01 (parked in this ledger) is in finalize in another session, PLAN-10 is in execute.
- 2026-12-03 — PLAN-01 landing reconciled (four stacked PRs #82, #84, #86, #87; `landings/PLAN-01.md`; `landing-check`
  `complete: false`, folded into the Open Defect). The row went `parked` → `shipped` at the landing: the session that ran
  it was never recorded `running` in this ledger (the operator did not confirm it), so the transition is the reconciliation's,
  not a launch record. Verified against git, the provider and a read-only three-layer leaf: seven of seven deliverables trace to
  code (the leaf finds a change for every listed UA item); Done-when not met for the screenshot critique, for the Sonar read
  (#82 one open MINOR) and for "every review comment answered" (#82 one unresolved thread, #87 one undisposed body finding);
  UA-026, UA-119 and UA-120 have no test; nine layer-3 residuals, none blocking. The lane's "142 files" is 156 by git. No fix is
  staged. Layer-1 verdicts not persisted (`corpus set-verdict`): the spec leaves the live corpus in the same act. 9 candidate
  messages → 8 local lessons (`2026-12-03-15-001..008`); PLAN-03 and PLAN-04 folded (state the PR grouping at outline; a
  hand-shipped slice owes its review, Sonar read and thread resolution; no file surface added, lint clean). PLAN-03, 04 and 05
  are now dependency-unblocked.
- 2026-12-03 — Operator decision on the open findings of the PLAN-01 and PLAN-02 landings: "fold it where it fits; if
  there is no fitting plan, make a collector plan for the current and upcoming open issues". Folded: `RowEditor.firstField`
  (landing defect 6) into PLAN-05, deliverable 2, a file the plan already declares, with one Done-when; no surface added.
  No other open finding sits in a surface PLAN-03, PLAN-04 or PLAN-05 declares, so the rest went to a new collector,
  PLAN-11 (`plans/PLAN-11-residue-collector.md`, WS-01, staged, 6 deliverables; the sixth is the section `## Collected
  Issues`, which the orchestrator extends at each later landing while the spec is staged): announcer and `SaveState`
  (the #82 thread, Sonar `S7755`), `focusAfter`, `periodWords` (Sonar CRITICAL `S3776`), the five PLAN-02 logic defects,
  the UA-026/119/120 tests and stylelint self-tests, the `TrendLine` comment, the bottom-bar fallback (a lead). Scope
  note: six deliverables is the scope-bloat limit; kept as one plan because every item is a small fix of the same two
  landed plans and a split would cost two outlines for no disjoint surface. It is emitted once PLAN-03, 04, 05 and 10
  have landed, or earlier on the operator's word; the lint-scope widening waits for PLAN-03 and PLAN-04. Emit order now:
  PLAN-10 (running), then PLAN-05 (the operator waits for PLAN-10 to land), PLAN-03, PLAN-04, PLAN-11.
- 2026-12-03 — PLAN-10 landing reconciled (#88 `fe6a168`, seven files; the lane's `#85` is the closed first PR; `landings/PLAN-10.md`;
  `landing-check` `complete: false`, folded into the Open Defect). Row `running` → `shipped`, `pr` 88. Verified against git, the
  provider (0 threads, 0 body findings, Sonar 0, gates OK on #85 and #88) and a read-only three-layer leaf; every changed line
  traces to a deliverable, no assertion was weakened (one marginal narrowing: `toBeVisible` and an `aria-hidden` ancestor), `testTimeout`
  stays 15,000, the "20 minutes" sentences are gone. Not met or not shown: the rights test at a load of 40 or more; five loaded runs
  (they ran at 12.6 to 17.6); deliverable 1's investigation is partial (no waitFor row, no CI-versus-local factor, none of the three
  hypotheses settled). The Done-when did not separate base from head (the base's own run at 85 to 97 had met three of its lines): a
  spec-authoring finding, carried by lesson `2026-12-03-07-013` (observed red run). Residue folded into PLAN-11 (three document items) and
  PLAN-05 (one Done-when: read the rights and threat-sheet figures back after the form-kit change); the form-kit cost itself is the
  operator's call (a plan for `forms/`). 9 candidate messages → 5 new lessons (`2026-12-03-17-001..005`) and one recurrence note on
  `2026-12-03-07-004`. PLAN-03, 04 and 05 no longer share a running plan; PLAN-03 and PLAN-04 are emittable beside one other plan.
- 2026-12-03 — Emit after the PLAN-10 landing: PLAN-05 and PLAN-03 were emitted; the operator started PLAN-03 only and took PLAN-05 back ("we will
  run 1 only for now"), leaving `parallelization_scope` at 2. PLAN-03 is `running` on the operator's word; PLAN-05 was never recorded `launched`,
  stays `staged` and is the next to emit; PLAN-04 follows it (3 shared files with PLAN-03, both run the e2e target).
- 2026-12-03 — PLAN-05 emitted again on the operator's word and started the same day (`running`, beside PLAN-03).
- 2026-12-04 — PLAN-05 landing reconciled (#93 `81909e5`, 15 files; `landings/PLAN-05.md`; `landing-check` `complete: false`, folded into the Open Defect). Row `running` → `shipped`,
  `pr` 93. Verified against git, the provider (0 threads, 0 body findings, gate OK, both S5906 issues CLOSED), the PR body (rights read-back stated) and a read-only three-layer leaf;
  re-read at `81909e5`: both deliverables trace (`firstField` with three tests; blur-then-live in `SchemaForm`/`RowEditor`/`SchemaField`/`fieldErrors`). Three premises of the spec
  did not hold: half a date-time never reaches the value through `DateTimeField`; the wizard gates Next and Create on the SHOWN errors, so "a caller that blocks on errors sees no change" is
  wrong (the landing compensated for the blurred case); the recheck after a server verdict now also needs the field left. A spec-authoring finding: the consumer analysis stopped at the implementers
  (lessons `2026-12-04-07-007`, `2026-12-03-07-001`). Not shown: the design checklist and screenshot critique; the red run (argued, third plan in a row, lesson `2026-12-03-07-013`).
  Residue folded into PLAN-11 (eight forms-kit points: live region, lost first click, toggle focus, the wizard's cleared failure banner, test strength, two doc sentences, one e2e flake, one decline) and
  PLAN-04 (three Standing Constraints: `toHaveLength`, the observed red run, the consumers of shown errors). 17 candidate messages → 10 new lessons (`2026-12-04-07-001..010`, one of them the
  orchestrator's own) and five recurrence notes. The same four failing invocations as PLAN-02 came back: the quoted-invocation fix is still not in the workflow text.
- 2026-12-05 — Handle-open item 8 decided on the operator's word ('1', my confidence 65, put to the operator): the wizard's `values` and `data` become `$state.raw` as deliverable 6 of PLAN-12 (staged, not emitted; `corpus append-deliverable`, Done-when lint 0, surface 45 entries, `wizard.svelte.ts` and `wizard.test.ts`). Re-read at `b8ab9f1`: all six writes (`wizard.svelte.ts:244,245,296,300,317,327`) replace the whole object and nothing binds onto either field, so PLAN-11's decline ('edited in place') rested on a false premise. PLAN-12 now has six deliverables, at the scope-bloat guard, on purpose: one file and its test, disjoint from the other five, saves a plan lifecycle. The test pins identity (`toBe`), which a deep proxy fails; whether it is seen red is for the plan to say.
- 2026-12-05 — PLAN-11 `residue-collector` ANALYZED and landed in the ledger (the operator's word 'Plan 11 landed … Analyze and land'): #101 `b8ab9f1`, 82 files, merged through the merge queue; `landings/PLAN-11.md`. Three-layer read (one level-3 leaf): layer 1 three major (the spec contradicts itself on the wizard state; the lint Done-when and the `:global` sequencing premise cannot hold), layer 2 five deliverables traced and four collected entries not met (PLAN-05 c and g, PLAN-04 d, the date-time away-and-back), layer 3 no blocker or major, six minors. Provider re-read: 0 threads, 0 body findings, Sonar 0 on #101, both Sonar issues of this epic CLOSED on `main`; #82, #87 and #98 are still open at the provider (the operator's). Incomplete landing again (ninth): recurrence on lesson `2026-12-05-22-001`. 16 inbox messages: 11 promoted to lessons, 4 folded as recurrences, 1 folded into PLAN-12 (changed lines, not files, bind the PR size). Six Watches retired on positive accounts, one Watch added ('PLAN-11 residue'). Nothing emitted: PLAN-12 waits for `/e2e-sweep-findings` (the operator's session) and the default-target CI dispatch. The wizard-state question is handle-open item 8.
- 2026-12-05 — Handle-open item 7 decided on the operator's word ('1', my confidence 70, put to the operator). By the orchestrator before the question, above the threshold and re-read: two stale 'PLAN-11 has not started' markers corrected to 'running', and the missing keep marker added to the Weakened-assertions Watch; the other 12 marked entries wait on something outside this session and stay open. On the operator's word: the Open Defect 'Incomplete landing' (eight landings, producer fix is plan-marshall's) is RETIRED to `history.md` and filed as local lesson `2026-12-05-22-001` for the `lessons` verb.
- 2026-12-05 — Handle-open item 6 decided on the operator's word ('1', my confidence 65, put to the operator): the mock masking question is ANSWERED NO and its Watch is RETIRED to `history.md`. The rule in `web-mock/README.adoc:500-503` stands as the contract; `MockEngine.java:774` masks `password` and `j_password`; no request of the web app sends another credential. Reopen trigger: a request that sends a credential under another member name or in a query string. No repository edit.
- 2026-12-05 — Handle-open item 5 decided on the operator's word ('1 and use skip-bot-review for the pr', my confidence 70, put to the operator): the architecture-data Watch gets its repository fix as PR #102 (docs only, label `skip-bot-review`, one new file `doc/developer/test-impl-mapping.adoc` with one row for `web-app/src/lib/`). The orchestrator wrote that file only because the operator asked for the PR; it is not a plan and the file is not in any staged spec. Open until #102 merges and PLAN-12's outline shows the validator silent for a `web-app/src/lib/` pair. Before PLAN-12 is emitted: check that #102 is merged.
- 2026-12-05 — Handle-open item 4g decided on the operator's word ('1', proposal 1, my confidence 75, below the threshold, so it was put to the operator): the Watch 'PLAN-06 `-T 1C` and the 15 s timeout' is RETIRED and relocated to `history.md`. The question it waited on (a read of the suite at a load of 40 or more) was NOT answered and the history entry says so. The last readings: rights tests 437 and 1,354 ms, slowest test 1,809 ms at a load of 12.7 to 17.5 (PLAN-05); the load today is about 15. Trigger, unchanged from item 3a: a Vitest test that times out or runs above 7.5 s in a CI run or at a load of 40 or more stages the `forms/` plan; the default-target CI dispatch (item 4a) adds a read on CI's own load.
- 2026-12-05 — Handle-open item 4f decided BY THE ORCHESTRATOR (confidence 91, above 90): the Watch 'PR #78 merged without a bot review' is RETIRED on a positive account and relocated to `history.md`: the later PRs larger than #78 (#94 and #98)
  got CodeRabbit's review and needed no override; Sourcery's size refusal on #94 did not stop the merge.
- 2026-12-05 — Handle-open item 4e decided BY THE ORCHESTRATOR (confidence 92, above the threshold of 90; claims re-read this run): the Watch 'Local e2e runs' is RETIRED on a positive account and relocated to `history.md`. Its three asks are
  answered: PLAN-09 decided load or race (`landings/PLAN-09.md:21,44-46`), PLAN-01 recorded its run (1018 of 1020, `landings/PLAN-01.md:46,75`), PLAN-02 recorded its run (1005 passed; the counts are the lane's, not re-run). The stability of the
  default e2e target moves to the CI baseline run (item 4a).
- 2026-12-05 — Handle-open item 4d decided BY THE ORCHESTRATOR on the operator's delegation ("you decide both now and record"; confidence 60, below the threshold of 90, so the decision rests on the delegation, not on the orchestrator's
  own confidence): owner points 169 and 170 get no plan; the long-address break and the add button's wording become owed points of PLAN-13 (findings with captures); "no up/down moving for a set" stays an accepted limit. If PLAN-13 names
  a defect, a small plan follows. Not re-read: the add label's wording.
- 2026-12-05 — Handle-open item 4c decided (operator answered "1"): owner point 168 (fold the configuration page) is added to PLAN-13's owed points (measured height at 1440 and 390 px, which sections to fold with the `Disclosure` heading variant,
  `components/Disclosure.svelte:10-22`, on `main` and unused by `ConfigurationView`); no fold plan staged. A fold plan would follow PLAN-11, PLAN-12 and PLAN-13 (all edit or look at that view).
- 2026-12-05 — Handle-open item 4b decided (operator answered "1"): owner point 165, the sweep coverage, stays as it is; the premise that the sweep slows the default run is out of date (own target since PLAN-08). Nothing staged; the phone pass
  in the `phone` project is revisited after the sweep is green.
- 2026-12-05 — Handle-open item 4a decided (operator answered "1"): the default e2e target is dispatched ONCE in CI by the operator after PLAN-11 merges and the sweep fix is in; the cadence (merge queue, nightly, or on demand only) is decided
  from that run. The Watch 'Playwright in CI' had a stale premise (it said no CI job runs the default target; `e2e-sweeps.yml` takes it on `workflow_dispatch`, never dispatched) and is corrected; 'Full end-to-end baseline' is re-scoped to the same run.
  Nothing staged. Owner point 165 (the sweep coverage) is next.
- 2026-12-05 — Handle-open item 3b decided (operator: "add it to #12"): the local e2e port isolation is DELIVERABLE 5 of PLAN-12 (`corpus append-deliverable`; PLAN-12 has 5 deliverables, under the guard of about 6). A derived
  per-worktree offset for the default ports (explicit settings, CI and the main checkout unchanged), in `web-e2e/tests/helpers/ports.js`, `playwright.config.js`, `README.adoc` and `scripts/guard-ports.js`: 4 files that no live plan holds
  (the cross-check lists them against archived plans only), so no new overlap with PLAN-11. Rationale for proceeding unsplit: a different theme from the kit sweep, but small, and in a pull request of its own as the spec says. Done-when lint
  0 findings. Read for this: `ports.js`, `playwright.config.js`; NOT read: `guard-ports.js`, `run-shards.js`, `stop.sh` (a hypothesis in the spec). The Watch 'Local e2e ports' is marked in place and stays open until it lands.
- 2026-12-05 — Handle-open item 3a decided (operator answered "1"): the form kit's cost in the rights test gets NO plan now. The Watch carries a trigger: a `forms/` plan is staged only when the rights test, or any test, times out or
  runs above 7.5 s in a CI run or in a run at a load of 40 or more. Nothing staged, nothing emitted; the "not shown at a load of 40 or more" remains as recorded in `landings/PLAN-10.md`. The local e2e port isolation (3b) is next.
- 2026-12-05 — Handle-open item 2 decided (operator answered "1"): ONE critique plan after PLAN-12. STAGED, not emitted: PLAN-13 `screenshot-critique` (`plans/PLAN-13-screenshot-critique.md`, 3 deliverables, `Depends on: PLAN-12`):
  the design skill's § 6 loop (1440, 1024, 390 px, light and dark, en and de) over the canonical views of `sweep-views.js`, the owed points (UA-110 at 390 and 1024, the margin column, the `DateTimeField` zone hint, the blur-then-live
  layout shift, PLAN-12's "not seen" list) answered seen-fine, seen-defect or not-seen, a finding per defect through the inbox, and a record under `doc/development/`. It REPORTS and changes no source. Reason for after PLAN-12:
  PLAN-12 changes the kit and about 30 views. Read at staging: the design skill names Claude in Chrome or a Playwright script as the capture, so a plan run has a way to capture; whether the browsers are installed in the plan's
  environment is a verify-at-outline claim, not read. Done-when lint 0 findings, surface `declarative` (2 paths, both hypotheses). The orchestrator took no screenshot.
- 2026-12-05 — Handle-open item 1 decided (operator answered "1"): the red `E2E Sweeps` on `main` are handled by `/e2e-sweep-findings`, run after PLAN-11 merges and before PLAN-12 is emitted (PLAN-11's surface holds the two
  sweep files, so one writer at a time). No plan is staged for it and PLAN-11 is not widened; the Open Defect is marked in place and stays open until a sweep on `main` is green. The orchestrator does not run the skill.
- 2026-12-05 — Inbox drained (operator: "drain"): one mid-flight `finding` from the running PLAN-11 (`plan-11-residue-collector-001`), read against `main` `743346d`, then archived. PLAN-11 reports ONE pull request of 77 files and
  the operator's answers inside it (split, option A; the red sweep test, option A). STAGED, not emitted: PLAN-12 `kit-api-sweep` (`plans/PLAN-12-kit-api-sweep.md`, 4 deliverables, 39 declared paths, `Depends on: PLAN-11` because
  43 of its paths overlap PLAN-11's live plan): the `Button`/`Link`/`Notice` capabilities and the 58 `:global(.btn|.chip|.link)` reach-ins of 18 views (UA-052), the `join(', ')` sites through `formatList`, four breakpoint rules
  confirmed as layout, and the three scope pickers' focus (with `reset: false`, not the dead `data-sveltekit-keepfocus`). Read, not parroted: the 32 rules in PLAN-03's 9 views match; PLAN-04's views carry 26 in 9 views by my grep
  against the message's 27 in 10 (reconcile at outline); the `join` sites of the 13 named hold, and FIVE MORE sit in PLAN-03's views plus four logic modules (the spec says the outline decides each); `reasonAlign` and `formatList`
  exist on `main`. Declined by the plan, kept: PLAN-05 (h) (the left set only shows more errors), the form kit's 46 % of the rights test (a plan for `forms/` only if staged), the browser-only items (to the critique). The sweep stays
  with `/e2e-sweep-findings`. ONE POINT DOES NOT HOLD AS WRITTEN: the plan declined the wizard's `values` and `data` as deep `$state` because they are "edited in place", but `threats/wizard.svelte.ts` only ever reassigns them whole
  (`:244,245,294,298,311,315,325`); consumers (`RecipeWizardSheet`) were not read, so the question stays OPEN, not decided, and it is item 8 of the deferred handle-open list. [Re-read in the handle-open run of the same day, `main` `743346d`:
  every non-test use of `values` and `data` in `wizard.svelte.ts` and `RecipeWizardSheet.svelte` is a read or a whole replacement; the only in-place writes (`RecipeWizardSheet.svelte:234,235`) are on a fresh local object that
  `wizard.setData` then takes whole. So "edited in place" is not borne out in those two files. Not read: whether a kit component mutates a value it is handed (`:401` passes one to the form). The choice what to do with it is the
  operator's: PLAN-11 is running and its spec is not edited.] PLAN-11's spec also carries both statements (the cleanup
  block (a) and the "Not collected, on purpose" entry), which contradict each other; PLAN-11 is running and its spec is not edited. Nothing else changed: PLAN-11 stays `running`, the other items stay open.
- 2026-12-05 — Handle-open paused by the operator: "so we start it now, and do the follow-ups later". PLAN-11 starts now, before the remaining handle-open items; nothing was decided about them and every one stays OPEN
  as recorded (the red sweeps on `main`, the screenshot critique with UA-110, the forms-kit and local-e2e port plans, the e2e coverage choices, the architecture data, the mock masking question, the Watches with keep markers). The red sweep
  is therefore not fixed before PLAN-11 and the release stays blocked on it; PLAN-11 is not widened for it. Presented again after PLAN-11 lands. `launched` and `running` are recorded when the operator confirms the start.
- 2026-12-05 — Cleanup and handle-open before PLAN-11 starts (operator's request: "does the plan contain all open issues"). Cleanup: corpus 1 row, 1 spec (PLAN-11, staged); 13 claims re-grounded at `87e129d`, 12 verdicts persisted (11 corroborated, 1 unverifiable: the 56 px
  bottom-bar reservation on desktop needs a browser; claim 11 corrected: `state.conflict` is an icon name, the sentence key is `save.conflict`), the 13th is the verify-first clause; surfaces 50 paths, 0 unresolved; Done-when lint 0; skills `emit_allowed`; compaction run. Handle-open (threshold 90, knob): inventory 1 defect,
  27 watches, the anchor's operator questions and the landings' follow-ups. DECIDED by the orchestrator (re-read this run): retired the PR-size watch, the CodeRabbit watch, PLAN-06 Done-when 3 (merge-queue run 47512150433) and the first-sweep entry; marked carried by PLAN-11 the two Sonar entries, the unanswered
  review items (now also #98), the PLAN-01 and PLAN-02 residue and the weakened assertions; folded two misses into PLAN-11 (the wizard's deep `$state`, the stale integration-lane sentences). ONE CORRECTION: the PLAN-03 landing said CodeRabbit never reviewed the final head `6f8ef5c`; `gh api pulls/94/reviews` lists a review on it
  (an in-thread reply at 13:37, merge at 13:43), and the report, the annotation and the Watch are corrected. ONE NEW OPEN DEFECT found by the read, not in any plan: the sweeps on `main` have been red since 2026-12-03 (Open Defects). Presented to the operator, one per turn: the red sweep, the screenshot critique (owed for PLAN-01, 02, 03, 04 and 05)
  with UA-110, the forms-kit cost and local-e2e port plans, the e2e coverage choices (owner points 165, 168, 169 and 170, Playwright in CI, baseline, PR #78), `-T 1C`, the architecture data (`doc/developer/test-impl-mapping.adoc` is still absent) and the mock's masking question. Consequence of the red sweep: PLAN-11 does not start until the operator has chosen.
- 2026-12-05 — PLAN-04 landing reconciled (#96 `0edcd5f` 4 files and #98 `df79aec` 63 files; `landings/PLAN-04.md`; `landing-check` `complete: false`, folded into the Open Defect). Row `running` → `shipped`, `pr` 98. Verified against git, the provider
  (0 threads; ONE CodeRabbit review-body finding undisposed on #98 although the lane reports it answered; Sonar 0 and gate OK by the SonarQube MCP) and a read-only three-layer leaf that also ran the scope sweeps; re-read at `df79aec`: 59 `:global` rules in 19 views
  (27 in PLAN-04's 10), `reasonAlign` exists on `Button` so 8 `.btn__reason` rules were removable, `mobile.spec.js:739,806` vacuous, `ThreatTable` `chooseKinds` comment false. No blocker. The rewritten `:global` Done-when overstated the kit gap: one capability per rule is PLAN-11's.
  Residue folded into PLAN-11 (points a to k). 10 candidate messages → 7 new lessons (`2026-12-05-11-001..007`) and 3 recurrence notes (`2026-12-04-07-005`, `-07-009`, `2026-12-03-07-004`). Operator-owned: dispose `additional-1` on #98, the screenshot critique (deferred by the owner), the repository's squash-message default.
- 2026-12-04 — PLAN-03 landing reconciled (#94 `dde328c`, 60 files; `landings/PLAN-03.md`; `landing-check` `complete: false`, folded into the Open Defect). Row `running` → `shipped`, `pr` 94. Verified against git, the provider
  (0 threads, 0 body findings, Sonar 0 and gate OK; CodeRabbit's last act on the final head was an in-thread reply, corrected 2026-12-05) and a read-only three-layer leaf that also ran the scope sweeps the plan's own checks could not; re-read at `dde328c`: 32 `:global(.btn|.chip|.link)`
  rules left in 9 views, `data-sveltekit-keepfocus` dead in SvelteKit 3.4.0 (one site and its attribute-only test), `mobile.spec.js:560-562` weakened. A layer-3 defect (UA-012) reported to the operator at once, not fixed inline. The spec's
  "no `:global` left" Done-when was unsatisfiable without a `Button` prop for the full-width status acts, and PLAN-04 carried the same sentence: PLAN-04 rewritten to what the kit can express, the prop and the 32 rules collected in PLAN-11. UA-069
  (shared by four lenses, pinned by five tests, not one) is the owner's wording decision. Residue folded into PLAN-11 (eight points) and PLAN-04 (two). 3 candidate messages → 1 new lesson (`2026-12-04-13-002`) and two recurrence notes
  (`2026-12-03-07-012`, `2026-12-04-07-009`). Sonar: one plan, three different reads of "open": the orchestrator reads status in the SonarQube MCP (lesson `2026-12-04-07-010`).

## Open Defects

> ↪ Archived to history.md § "Incomplete landings — the landing-check keys left unknown (retired 2026-12-05)" — the producer fix is plan-marshall's; filed as local lesson `2026-12-05-22-001` for the `lessons` verb
- Red `E2E Sweeps` on `main` (read 2026-12-05, `gh run list --workflow e2e-sweeps.yml --branch main`): every completed run since `bb31b9f` (2026-12-03) is `failure` — `bb31b9f`, `2a8f132`, `fe6a168`, `81909e5`, `dde328c`, `0edcd5f`; the run on `df79aec` was still running. In the four runs read (`fe6a168` to `0edcd5f`) the same two tests
  fail each time (`web-e2e/tests/a11y-sweep.spec.js:146`, "the keyboard": `categories at /categories (workshop)` and `catalogs at /catalogs (workshop)`; `helpers/a11y.js:312` "controls the Tab key does not reach", 14 stops, the shell controls from "Skip to content" to "Sign out" missed),
  1,232 pass. It predates PLAN-05, 03 and 04 (red at `fe6a168` already, and the tests of `bb31b9f` and `2a8f132` were not read), so the cause lies in PLAN-09, PLAN-01, PLAN-02 or PLAN-10, which landed after the last green run (`5c35a99`, 2026-12-01); not bisected. The release runbook
  requires a clean sweep result, so no release can be made. The handler is the project skill `/e2e-sweep-findings`; the orchestrator runs no builds and fixes nothing. [open 2026-12-05: the operator decides who takes it — Decisions 2026-12-05]
  [Decided 2026-12-05 (operator, handle-open item 1): run `/e2e-sweep-findings` AFTER PLAN-11 merges and BEFORE PLAN-12 is emitted; PLAN-11's surface holds `a11y-sweep.spec.js` and `helpers/a11y.js`, so one writer at a time.]
  [carried 2026-12-05: PLAN-11 merged as #101 and left `helpers/a11y.js` and `a11y-sweep.spec.js` unchanged (re-read); the operator started `/e2e-sweep-findings` in a separate session]
  [keep: open_item — owner: the operator, who runs `/e2e-sweep-findings` once PLAN-11 has merged; the latest sweep on `main` after PLAN-11 shows what is left]

The accepted findings of the UI audit are owned by PLAN-01 to PLAN-04; the finding-to-plan map is in each spec.

## Watches

- UA-110 (focus ring of the first list column possibly clipped) was not reproduced at 1440 — PLAN-01 checks it at 390
  and 1024 before fixing; re-check at its landing. [decided 2026-11-29: stands until PLAN-01's landing — see
  Decisions, handle-open watches] [2026-12-03: PLAN-01 landed; neither its landing message nor the three-layer read
  records the 390/1024 check, so the question is OPEN — not shown; the owner sees it in the screenshot critique, which
  was not run]
  [Decided 2026-12-05 (operator, handle-open item 2): PLAN-13 `screenshot-critique` is staged and takes UA-110 (at 390 and 1024), the margin column and the owed critique of PLAN-01 to PLAN-05 and PLAN-12.]
  [keep: open_item — not shown until PLAN-13 runs, after PLAN-12; PLAN-13 is staged, not emitted]
> ↪ Archived to history.md § "PLAN-01 and PLAN-04 — the PR-size watch (retired 2026-12-05)" — every PR of PLAN-01 (78, 72, 39, 18 files) and PLAN-04 (4 and 63) re-read; the cap stands as a PLAN-11 constraint
- Full end-to-end baseline (from the bootstrap report, 2026-11-30): the full e2e suite was never run end to end on
  #62's final head (2 of 2123 failed — a load timeout and a browser crash that left 111 phone tests unrun). `main`
  carries that code unchanged, so one full run on `main` before PLAN-01 or PLAN-02 lands is the baseline their
  landings compare against. The operator's run (the orchestrator runs no builds): the `e2e` canonical command of
  `CLAUDE.md`. Closes when the run is recorded here.
  [Re-scoped 2026-12-05 (handle-open item 4a): the comparison it was for (before PLAN-01 and PLAN-02 land) is gone, both landed. The baseline is now the CI run of the default target dispatched after PLAN-11 and the sweep fix (see 'Playwright in CI'); it closes when that run is recorded here.]
  [keep: open_item — closes when the dispatched default-target run is recorded]
> ↪ Archived to history.md § "PLAN-01 to PLAN-05, PLAN-10 — the CodeRabbit rate-limit watch (retired 2026-12-05)" — no quota stop after PLAN-10; reviews listed on #93, #94 and #98
- Unanswered review items (2026-12-03, PLAN-01): #82 merged with one unresolved CodeRabbit thread
  (`web-app/src/lib/components/Dialog.svelte:80`, "accepted announcements can be lost when a dialog closes during the
  pause", Functional Correctness) and #87's `review-gate` reads `merge_allowed: false`, `body_findings_undisposed`
  (`coderabbit/additional-1`). The orchestrator does not post to a pull request: the reply and the resolution are the
  operator's. The leaf reads the thread's mechanism as real but deliberate and tested (`shell.test.ts:388-425`, not
  re-read). [carried 2026-12-05: re-read at the provider, #82 has 1 unresolved thread and #87 and #98 read `body_findings_undisposed` (`coderabbit/additional-1`); the replies are the operator's (the orchestrator posts nothing) and PLAN-11's Done-when asks for all three — Decisions 2026-12-05 (cleanup and handle-open)]
  [carried 2026-12-05 after PLAN-11 (#101): re-read at the provider, #82 has 1 unresolved thread, #87 and #98 read `body_findings_undisposed`; PLAN-11 could not post, the replies stay the operator's]
  [keep: open_item — the replies at the provider are owed by the operator]
> ↪ Archived to history.md § "Sonar — PLAN-01's S7755 on the announcer (retired 2026-12-05)" — S7755 `AaI7ExQsKlemeWcGpcLH` (`announcer.svelte.ts:46`) reads CLOSED on `main` in the SonarQube MCP, re-read 2026-12-05 after PLAN-11 (#101)
> ↪ Archived to history.md § "PLAN-01 and PLAN-02 residue (retired 2026-12-05)" — PLAN-11 (#101) landed: the leaf traced every listed point to code and a test (announcer, `SaveState` `conflict`, `focusAfter`, UA-026/119/120 guards, stylelint bans, `Tre
> ↪ Archived to history.md § "PLAN-06 — the stale lane statements in two READMEs (retired 2026-12-05)" — PLAN-11 (#101) fixed both: `integration-tests/README.adoc:8-9` now says the lane runs in the merge queue, on a push to `main` and on a manual dispatch, not on pull reques
> ↪ Archived to history.md § "PLAN-06 — Done-when 3, the integration lane runs no upstream tests (retired 2026-12-05)" — shown by the merge-queue run 47512150433 of #98
> ↪ Archived to history.md § "PLAN-06 — `-T 1C` and the 15 s timeout (retired 2026-12-05)" — the read at a load of 40 or more was never taken; the trigger lives in item 3a's `forms/` plan, not here
- Owner point 165 (bootstrap report): the accessibility sweep adds about 20 minutes to the full e2e run, and its phone
  pass runs at 390 px in the desktop project, not the touch-emulated phone project. The speed-up
  is PLAN-08 (staged 2026-11-30, no test dropped); the coverage choice is still the owner's: drop the German-light
  pass, run the phone pass in the phone project, or both — a small plan after PLAN-08 once the owner chooses.
  [Decided 2026-12-05 (operator, handle-open item 4b: "1"): keep the sweep coverage as it is (the German-light pass stays, the phone pass stays in the `sweeps` project at 390 px). The speed premise is out of date: since PLAN-08 the sweeps are a target of
  their own (`playwright.config.js:12-14`), run after a merge and non-gating, 38 to 42 minutes in CI, not part of the default run. Revisit the phone pass in the `phone` project (Pixel 7) after the sweep is green.]
  [keep: open_item — only the phone-pass question, revisited after the sweep is green]
- Playwright in CI (2026-11-30): the full end-to-end suite runs nowhere in CI (`skipPlaywrightTests` is `true` unless
  `-Pe2e`; no workflow names it), so the 4:59 pull-request path and the Web E2E rows of the Build duration section say
  nothing about its ~2,240 tests, and nothing gates them but the local runs of the plans. Where it should run (merge
  queue, nightly, on demand) adds a lane and cost: the owner's decision, not PLAN-08's. Closes when decided. [2026-12-01: part answered by the operator in PLAN-08 — the sweeps
  run in `E2E Sweeps` on `main` after a merge, non-gating; the default target (about 18 min floor in CI) still runs in no
  CI job — still the owner's decision]
  [Corrected 2026-12-05 (handle-open item 4, re-read on `main` `743346d`): "runs in no CI job" is out of date. `e2e-sweeps.yml` takes a manual `workflow_dispatch` with `target` default (`-Pe2e`), sweeps or both, each in its own job; a push runs the
  sweeps only (`:63-65`). `gh run list --workflow e2e-sweeps.yml --event workflow_dispatch` lists NO run: the default target has never run in CI. The sweep runs take 38 to 42 minutes (11:05 to 11:46 on 2026-12-05).]
  [Decided 2026-12-05 (operator, handle-open item 4a: "1"): dispatch the default target ONCE in CI (`gh workflow run e2e-sweeps.yml -f target=default`, the operator's) after PLAN-11 merges and the sweep fix is in, then decide a merge-queue or nightly lane from that run's duration and flake rate. No workflow change is staged.]
  [keep: open_item — the cadence is decided after the dispatched run is recorded]
> ↪ Archived to history.md § "PLAN-08 — the first E2E Sweeps run on main (retired 2026-12-05)" — run 46702737918 completed/success; the later red runs are an Open Defect
> ↪ Archived to history.md § "PR #78 — merged without a bot review (retired 2026-12-05)" — later larger PRs (#94, #98) got CodeRabbit's review; no override was needed
- Residual (2026-12-02, PLAN-09): the rights test of `views/configuration/configuration.test.ts` can still time out at a
  load of about 40 (19 to 26 s; 15.5 s alone). Its time is the two row-editor dialogs and the save of the whole form;
  a fix is a component-side or concurrency change, outside PLAN-09. Staged as PLAN-10 (2026-12-02). CI is green. [2026-12-03: PLAN-10
  landed a test-side fix; the form kit's open and save, 46 % of the test, is the part left, and a change of `forms/` is its only
  remedy (`landings/PLAN-10.md`).]
  [Decided 2026-12-05 (operator, handle-open item 3a): no `forms/` plan now. TRIGGER: stage one only when the rights test, or any test, times out or runs above 7.5 s in a CI run or in a run at a load of 40 or more. Last figures read: rights test 437 and 1,354 ms, slowest 1,809 ms (PLAN-05, load 12.7 to 17.5).]
  [keep: open_item — no plan staged; the trigger above stages the `forms/` plan (the form kit's open and save, 46 percent of the rights test at load 27.5, SchemaForm 75 to 80 percent of a warm open)]
- Architecture data (2026-12-02, PLAN-09 messages 003 and 004): the `documentation` module has no `module_testing`
  profile, and a web-app test (module `audit-notary-web-app-maven`) paired with a web-app component
  (`audit-notary-web-app-npm`) is flagged by the test/impl validator because there is no row in
  `doc/developer/test-impl-mapping.adoc`. Both recur on every plan touching them until the architecture data declares
  them (`minimal`, or one mapping row for `web-app/src/lib/`). A repository change, not the orchestrator's: a one-line
  edit by the next plan that touches the architecture data, or by hand. [2026-12-03: recurred in PLAN-02 (message 004):
  the outline cannot name test files that pin changed wording, because `.svelte` and test content is outside the
  architecture content search; 14 such tests were scope creep. Folded here and in lesson `2026-12-03-07-001`. 2026-12-04: a third time in PLAN-05 (message 016): every dispatched leaf reported the same gap, a missed third `FormContext` provider and a missed wizard consumer both sit in `.svelte` files; lesson `2026-12-04-07-009` names the producer fix (index `.svelte`, settle which of three modules owns the `.ts` tests).]
  [Decided 2026-12-05 (operator, handle-open item 5, proposal 1): the one-row mapping file is added by a small docs PR with `skip-bot-review`, opened on the operator's word: PR #102 (branch `chore/test-impl-mapping`, `doc/developer/test-impl-mapping.adoc`, one row `web-app/src/lib/` to `web-app/src/lib/`). Re-read today: `which-module` resolves `web-app/src/lib/access/access.test.ts` to `audit-notary-web-app-maven` and `web-app/src/lib/brand/BrandMark.svelte` to `audit-notary-web-app-npm`. The `documentation` module's missing `module_testing` profile is not covered by it.]
  [keep: open_item — PR #102 is not merged yet; retire when it is on `main` and PLAN-12's outline passes the validator for a `web-app/src/lib/` pair]
> ↪ Archived to history.md § "Sonar — PLAN-02's S3776 on `periodWords` (retired 2026-12-05)" — S3776 `AaI6pP6BE5yn-6K6l1GE` (`period.ts:81`) reads CLOSED on `main` in the SonarQube MCP, re-read 2026-12-05 after PLAN-11 (#101)
- Local e2e ports (2026-12-03, PLAN-02 message 015): the mock and dev servers of a local e2e run use fixed ports, so a
  plan's e2e could not run beside the operator's dev server or another plan's worktree (5-execute wall 72 h 29 min against
  30 min worked). Until a plan gives every local run free ports (lesson `2026-12-03-07-010`), `next` does not pair two
  plans that both run the e2e target. Staging the port isolation is the operator's call.
  [Corrected 2026-12-05 (handle-open item 3b, re-read on `main` `743346d`): "fixed ports" is out of date since the sharded runner (#78). The base ports are set per run through `-Daudit-notary.e2e.webPort` and
  `-Daudit-notary.e2e.mockPort` or the env vars `AUDIT_NOTARY_WEB_PORT` and `AUDIT_NOTARY_MOCK_PORT` (`web-e2e/pom.xml:27,28,61,62,199-214`, `playwright.config.js:74,75`, `tests/helpers/ports.js:25,28`), each shard takes
  the base plus its index, and `web-e2e/README.adoc:548-549` says to give every concurrent run its own bases. What is NOT there: an automatic choice of free ports or a per-worktree offset, so a run that sets nothing uses 5173 and 7420.]
  [Decided 2026-12-05 (operator, handle-open item 3b: "add it to #12"): the automatic per-worktree port choice is deliverable 5 of PLAN-12 (staged, not emitted).]
  [keep: open_item — carried by PLAN-12 deliverable 5; open until it lands]
> ↪ Archived to history.md § "Weakened assertions (retired 2026-12-05)" — PLAN-11 (#101) made the one pass over the weakened e2e assertions: `mobile.spec.js:558-566` is now `expectTarget` plus `click({ trial: true })` (re-read
- Owner point 168: the configuration page is about 7,300 px high at 1440 px. PLAN-01's Disclosure heading variant
  (design question 18) is the building block for folded sections; if the owner chooses folding, a small plan after
  PLAN-01.
  [Decided 2026-12-05 (operator, handle-open item 4c: "1"): no fold plan yet. PLAN-13 (staged, the screenshot critique) measures the page at 1440 and 390 px and names the sections a person would fold with the `Disclosure` heading variant; the choice follows its finding.]
  [keep: open_item — the owner's choice whether to fold the configuration page, after PLAN-13's finding]
- Owner points 169 and 170 (and the matching accepted limits): a break point after the slashes of a web address in a
  table cell; an add label per table, and no up/down moving for a set. One small plan once the owner decides either.
  [Decided 2026-12-05 (the orchestrator, on the operator's word "you decide both now and record", handle-open item 4d; confidence 60, below the threshold of 90, decided on the delegation): no plan. The long-address break in a table
  cell at 390 px (169) and the add button's wording in a page with several tables (170) are owed points of PLAN-13, as findings with a capture. "No up/down moving for a set" stays an accepted limit, not looked at. Re-read: `Chip.svelte:34`
  has `<wbr>` after slashes, `GridTable.svelte:60` is `overflow-wrap: break-word`; not re-read: the add label's wording and what "a set" is.]
  [keep: open_item — only what PLAN-13 finds; a small plan follows if it names a defect]
> ↪ Archived to history.md § "The mock's recorded requests — masking beyond `password` (retired 2026-12-05)" — answered no: the README rule is the contract; reopen only if a request sends a credential under another member name or in a query
> ↪ Archived to history.md § "PLAN-04 landing note — PR size met, weakened assertions, the undisposed finding on #98 (retired 2026-12-05)" — The PR-size point was retired earlier
- PLAN-11 residue (2026-12-05, the three-layer read of #101, `landings/PLAN-11.md`): minors and unfinished collected entries that earn no plan yet. (a) the date-time overlap hour is met for a held value but not for 'edited away and back' through a committed edit (`dateTime.ts:79`, `DateTimeField.svelte:95`: 02:30 later, then 02:45, then 02:30 stores the earlier occurrence one hour early, no hint; re-read); (b) PLAN-05 c: a `Toggle` that never gets a `focusout` in Safari is neither checked nor named as a limit in `web-app.adoc` (`SchemaField.svelte` unchanged); PLAN-05 g: the reports e2e 'Response has been disposed' was not investigated; (c) PLAN-04 d: UA-059 asserts only the secondary Save; PLAN-04 h: whether Next stays enabled for an untouched invalid field needs a run; (d) latent minors: `ReleaseFlow.svelte:285` `retry()` has no `catch` (an `onreload` that rejects escapes as an unhandled rejection), `TargetsEditor.svelte:115` puts the practice id unescaped into an attribute selector, `display.ts:105` section members containing ', ' still read as two, `samm.js:224` still swallows a real failure that contains 'Test ended'; (e) UA-120 keeps nine known `bind:this` state refs (`components.test.ts:476-491`); (f) the quoting sentence `documents.value.quoted` and the 15 px to 14 px `TrendLine` value were not in the spec: owed to PLAN-13's critique. The wizard's `$state` question (cleanup a) is deliverable 6 of PLAN-12 (handle-open item 8, decided 2026-12-05).
  [keep: open_item — a small plan only if the operator picks one; PLAN-13 sees (f); (a) to (e) wait for a trigger or a choice]
