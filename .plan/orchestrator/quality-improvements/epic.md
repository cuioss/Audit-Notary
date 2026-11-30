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
- PLAN-02 — The logic modules. Independent of PLAN-01; wave 1 pairs PLAN-01 with PLAN-02. They share four files
  (`PersonPicker.svelte`, `ReadValue.svelte`, `messages_en.properties` and `messages_de.properties`), so `next` asks
  the operator before running both together. Expected answer: yes, because the catalogue changes are appends of
  different keys.
- PLAN-03 — Views I (documents, directory, catalogs, categories, configuration, access, start pages). Depends on
  PLAN-01 and PLAN-02.
- PLAN-04 — Views II (SAMM, incidents, threats, ISMS, reports). Depends on PLAN-01 and PLAN-02. It can run beside
  PLAN-03: they share only the two message catalogues.

- PLAN-05 — Validation timing in the forms kit (design question 11, the operator's option 2). Depends on PLAN-01;
  disjoint from PLAN-02, PLAN-03 and PLAN-04, so it pairs with whichever view plan is free.
- PLAN-06 — Build and test duration: baseline and targets, the Maven reactor, the Vitest runner, the integration-test
  lane, the CI levers the operator picks, and (deliverable 6, merged in from PLAN-07 on 2026-11-30) the slowest Vitest
  files without real-time waits and the lower `testTimeout`. Runs first while PLAN-01 and PLAN-02 are parked; PLAN-01
  and PLAN-02 resume after it lands, PLAN-03 to PLAN-05 start after it. SHIPPED 2026-11-30 as #73 (`315a123`); landing
  `landings/PLAN-06.md`. PLAN-01 and PLAN-02 are running again (the operator, 2026-11-30).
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

## Open Defects

- Incomplete landing `plan-06-build-pipeline-duration-011.md` (`landing-check`: `complete: false`): the required keys
  `unresolved_review_threads`, `review_body_findings_total` and `review_body_findings_handled` were `unknown` — no
  finalize step records them as facts (the lane says so itself). The landing was reconciled as far as it goes; the
  analysis re-read the three numbers from the provider (0 threads, 4 body findings, `handled` not re-verified — see
  `landings/PLAN-06.md`, Routing). The producer fix is a plan-marshall matter (finalize steps recording the review
  counts), not this epic's.

The accepted findings of the UI audit are owned by PLAN-01 to PLAN-04; the finding-to-plan map is in each spec.

## Watches

- UA-110 (focus ring of the first list column possibly clipped) was not reproduced at 1440 — PLAN-01 checks it at 390
  and 1024 before fixing; re-check at its landing. [decided 2026-11-29: stands until PLAN-01's landing — see
  Decisions, handle-open watches]
- The PR-size rule (≤ 100 files) for PLAN-01 and PLAN-04 — re-check each landing's file count. [decided 2026-11-29:
  stands until the landings of PLAN-01 and PLAN-04 — see Decisions, handle-open watches]
- Full end-to-end baseline (from the bootstrap report, 2026-11-30): the full e2e suite was never run end to end on
  #62's final head (2 of 2123 failed — a load timeout and a browser crash that left 111 phone tests unrun). `main`
  carries that code unchanged, so one full run on `main` before PLAN-01 or PLAN-02 lands is the baseline their
  landings compare against. The operator's run (the orchestrator runs no builds): the `e2e` canonical command of
  `CLAUDE.md`. Closes when the run is recorded here.
- CodeRabbit, the required reviewer of a plan-marshall merge, was often rate-limited or skipping in the bootstrap
  (report of 2026-11-30) — check at the landings of PLAN-01 and PLAN-02 whether it held either merge up.
- PLAN-06 landing (2026-11-30): `integration-tests/README.adoc:8-9` still says CI runs the lane "on pull requests", and
  the Targets table of `doc/development/README.adoc:156-170` has no head column and one stale sentence (`:167-169`).
  Both are repository doc edits — by the next plan that touches `integration-tests/` or `doc/development/`, or by hand.
- PLAN-06 landing (2026-11-30): Done-when 3 (the integration lane runs no upstream tests, Vitest, lint or type check)
  is shown only by the first merge-queue run of `integration-tests / test` after #73, since pull requests no longer run
  the lane. Read it in the merge-queue run of the next pull request and record it here; closes when recorded.
- PLAN-06 landing (2026-11-30): `-T 1C` (`.mvn/maven.config`) applies to every build, the quality gate included, and
  `testTimeout: 15_000` has a 1.76× margin over the slowest test, which the README measures at a 1.7× slowdown under
  load. Not shown by reading; watch for a flaky Vitest timeout (`editors.test.ts`, 200 rows) or a race in a parallel
  `-Ppre-commit` run at the next landings of PLAN-01 and PLAN-02; retire after both are clean.
- Owner point 165 (bootstrap report): the accessibility sweep adds about 20 minutes to the full e2e run, and its phone
  pass runs at 390 px in the desktop project, not the touch-emulated phone project. Candidate PLAN-08 in WS-03 (not
  folded into PLAN-06, which has five deliverables), staged once the owner chooses: drop the German-light pass, run the
  phone pass in the phone project, or both.
- Owner point 168: the configuration page is about 7,300 px high at 1440 px. PLAN-01's Disclosure heading variant
  (design question 18) is the building block for folded sections; if the owner chooses folding, a small plan after
  PLAN-01.
- Owner points 169 and 170 (and the matching accepted limits): a break point after the slashes of a web address in a
  table cell; an add label per table, and no up/down moving for a set. One small plan once the owner decides either.
- The mock's recorded requests: whether query values and other credential members should be masked is an owner
  question recorded in no file (the current behaviour is, at `web-mock/README.adoc:501`). Needs one line among the
  open questions — a repository doc edit, so by the next plan that touches `web-mock/` or by hand, not by the
  orchestrator.
