# Landing Analysis: PLAN-22 — The documentation says what is true, and the configuration page folds its eight settings sections

epic: quality-improvements
workstream: WS-01
pr: #124 (merge commit `9f5eabe53b9fa695f2a6bd2c22e97a72d6d541c5`, merged 2026-12-08T15:23:57Z through the merge queue; merged head `b6b243d4ea5f1cdcb052344da92a39dcdba79f84`)

> Landing record for one shipped plan. Written by the `analyze` verb on the operator's word 'analyze landed' (2026-12-08), from the
> inbox message `rb-22-docs-and-config-fold-001` (`merge_state=merged`, `landing-check` `complete: false`, see Metrics),
> corroborated against git (`7ff3608..9f5eabe`), the provider (`ci pr view`, `ci pr comments`, `ci checks status`,
> `runbook_lane review-gate`), the Sonar MCP, the lane's progress file (`.plan/temp/rb-22-docs-and-config-fold/progress.md`)
> and a re-read of the cited lines in the merged tree. A message claim is a lead; each fact below says whether I read it.
> Nothing was built or run here: heights, test counts and sweep counts are the lane's figures, not re-measured.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| D1 five statements, agreement read | shipped-as-specified | (a)-(e) read against `.github/workflows/e2e-sweeps.yml` (push run, matrix, `continue-on-error`, both artifacts): `doc/development/README.adoc:160-189` (two jobs, `maxFailures=0` on a push, the default job red only on a manual run, both artifact names, runs `47956734685` and `48026453758`), `rest-api.adoc:7891-7893` (phone pass in `sweeps` with `hasTouch` and `isMobile`, the open decision about the phone project dropped, the German-light question kept). My own grep at `9f5eabe` for the three stale statements finds none outside the files the PR changed; the two remaining hits (`README.adoc:171` "runs on no pull request, in no merge queue" and `rest-api.adoc:7892` "the touch-emulated phone project (Pixel 7) runs `mobile.spec.js` only") are true |
| D2 opt-in fold of `SchemaForm` | shipped-as-specified, one premise did not hold on this page (L1-3) | `SchemaForm.svelte` (`foldSections` default `false`, `problemsWithin` of the context `:205`, `focusField` opens the folds first `:265-272`), `SchemaField.svelte:87-111` (`folded`, `opened`, the opens-itself effect, `registerFold`), `Disclosure.svelte` (`headingId`, bindable `expanded`, `--disclosure-body-padding-block` defaulting to the old padding), `ConfigurationView.svelte:349` (the only caller passing `foldSections`); the tests that can fail are named under Layer 2 |
| D3 tests and sweeps reach the folded sections | shipped-as-specified, with one weaker point (L1-1, L2-1) | `web-e2e/tests/helpers/configuration.js` (`openSection`, `openAllSections`, the folded list read from the rendered form), `sweep-views.js` (a second `SHELL_VIEWS` row, "settings.configuration with every section open", with a `reveal` step) and the matching theme state; forced-colors has one targeted test |
| D4 documentation | shipped-as-specified, one sentence false (L3-1) | `visual-design.adoc` open point 168 answered at `:653-655` and the heading-variant paragraph at `:256-260`; `web-app.adoc:476-489`, `rest-api.adoc:7927`, `web-app/README.adoc`, `web-e2e/README.adoc` |

Done-when, checked here:

- The five corrections agree with the workflow file: read (above). Not run: the AsciiDoc validation and the link check (lane's figures: only the existing list-formatting warnings, 0 broken links).
- The eight sections fold, the three tables stay open, an error opens its section, the other forms render as before: by reading, yes (Layer 2, Layer 3). Not run: the unit suite (the lane: 3,518 green), `lint`, `check`, the e2e lint, the declared subset; CI at the PR head was green on all 15 checks (`ci checks status`: `build / build (25)`, `build (27)`, `sonar-build`, `quarkus-alignment`, CodeRabbit, Sourcery, `license/cla`, `dependency-review`).
- The sweeps cover the configuration page with every section open: yes for the accessibility sweep (axe, keyboard, reduced motion, phone) and the theme sweep; not for forced colors (L1-1).
- No workflow, no `.github/project.yml`, no dependency: read from the file list of `9f5eabe` (23 paths: eight `.adoc`/`.md`, eight in `web-app/`, seven in `web-e2e/`; no pom, lock file, workflow or project file).

Surface: 15 observed paths and 9 hypothesised ones declared, 23 touched. All 15 observed paths were touched. Of the hypothesised ones the diff touches three: `mobile.spec.js`, `forced-colors.spec.js` and `web-app/README.adoc`; `leave.test.ts`, `settings.test.ts`, `review.test.ts`, `helpers/directory.js`, `doc/specification/configuration.adoc` and `doc/specification/web-app.adoc` were not touched. Five touched paths are in neither list: `web-app/src/lib/forms/context.ts` (the form context's `problemsWithin` and `registerFold`), `web-app/src/lib/components/components.test.ts` (the `Disclosure` bound-state test), `web-e2e/tests/helpers/sweep-views.js` (the `reveal` step), `web-e2e/README.adoc` and `doc/concepts/web-app.adoc` (the spec's hypothesis named `doc/specification/web-app.adoc`; the statements stood in the concept page). The PR body itself names `problemsWithin` as "not named by the spec": the declaration was short for the form kit and the sweeps.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (`execution-context-level-3`, resolved for `orchestrator.analyze`), by reading only: no build, no test run, no write. The leaf returned 22 findings and 9 conformance rows. I re-read the points below at their `file:line` in the merged tree before recording them: `visual-design.adoc:249-259`, `CategoryEditorView.svelte:340-350`, `rest-api.adoc:7891` (also at `7ff3608`), `ConfigurationView.svelte:349` and a grep of `showMissing` outside `forms/`, `a11y.js:46-50`, `web-app.adoc:472-476`, `SchemaField.svelte:85-125`, `SchemaForm.svelte:200-210,265-280`, the `forced-colors.spec.js` diff and a grep of `forcedColors` in the two sweep specs, `sweep-views.js` diff, the five statements in `doc/development/README.adoc`. Points I did not re-read (the counts 120/128, the heights, the durations) are recorded as not shown by reading.

- **Dispatch:** one read-only leaf per landing — reason: reading merged code across eight Svelte and test files plus eight documents is the depth the Dispatch Decision Rule reserves for a leaf, and the leaf's context does not share with another landing's.
- **Verdict:** layer 1 findings (L1-1 refuted premise, L1-2 and L1-3 info, L1-4 info); layer 2 findings (one minor); layer 3 findings (three minors, no blocker or major).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | Spec D3(c) and Done-when: "the accessibility, contrast, forced-colors and theme passes of the sweeps on the configuration page cover the folded content". There is no forced-colors pass in the sweeps and no contrast pass besides axe's colour-contrast rule and the theme-readability sweep; `forced-colors.spec.js` holds targeted tests. The premise names a pass that does not exist | checked | refutes | grep `forcedColors`/`forced-colors` in `a11y-sweep.spec.js` and `theme-readability.spec.js`: no hit; `forced-colors.spec.js` diff |
| L1-2 | Spec D4 asks that the heading-variant paragraph name the configuration form "as a user". That premise holds: `CategoryEditorView` was an earlier user, the spec says "a user", not "the one". The false sentence is the lane's own (L3-1), not a spec premise. The leaf's layer-1 reading of this was an over-reach and is not recorded as a spec fault | checked | confirms | `CategoryEditorView.svelte:346` (`<Disclosure heading={2}>`, since #94 `dde328c`) |
| L1-3 | Spec D2(d): a section opens for "the browser's error at a field the person left" or a missing field. On this page a field of a folded section cannot be left, `ConfigurationView` passes no `showMissing`, so only a `422 VALIDATION` verdict or `focusField` opens a section; the `showMissing` path is reached by the unit tests only. Not wrong, but part of the premise is reachable only in a test | checked | refutes | `ConfigurationView.svelte:349`; `showMissing` has no non-test caller outside `forms/` |
| L1-4 | Two figures for one workflow stand side by side: `web-app.adoc:474` and `rest-api.adoc:7890` say "39 min 10 s at two shards" (the Maven time of an earlier run), `doc/development/README.adoc:170-172` says 41 to 45 minutes (the sweeps job's span). Both are labelled and both from CI, but the spec's Done-when ("agrees with the cited source") did not ask the lane to reconcile the second | checked | refutes | `web-app.adoc:474`, `doc/development/README.adoc:171` |

Persisted corpus verdicts: none. L1-1 and L1-3 name text of the Deliverables, not a bullet of the spec's `## Claim Labels`, and the Claim Labels bullets (the `hidden="until-found"` hypothesis, the keyed instance, the page list) were confirmed by the lane's own tests and by my reading of `SchemaField.svelte` — a layer-1 finding that names no corpus claim persists nothing (analyze Step 4). The spec is a closed, shipped spec and is not edited.

**Layer 1 verdict:** findings — 4 (one minor premise error, three info)

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| D1 | the five documents (above) | the agreement read: my grep | none | checked |
| D2 (opt-in, default off) | `SchemaForm.svelte` prop `foldSections = false`; `ConfigurationView.svelte:349` | `SchemaForm.test.ts` "draws no disclosure by default" asserts `container.querySelector('.disclosure')` is null | none | checked |
| D2 (opens by itself, re-fold sticks) | `SchemaField.svelte:96-102` compares the section's problem lines against `knownProblems` | `SchemaForm.test.ts` (appear, same verdict again, changed code, a verdict arriving after `null`) and `configuration.test.ts` "a refusal opens its section and a re-fold sticks": an effect that opened on any change would fail the re-fold assertion | none | checked |
| D2 (state survives a save, read-only folds) | keyed `{#each}` over `child.pointer` (`SchemaField.svelte`) keeps the instance; the read-only form is independent of `folded` | `configuration.test.ts` "keeps it as the person left it through a save"; "folds the read form the same way" | none | checked |
| D2 (outline unchanged) | `aria-labelledby` = heading id via `headingId`; button inside the heading with `aria-expanded` and `aria-controls` | `SchemaForm.test.ts` "keeps each section a section named by its heading, at the same level and in the same order" | none | checked (the look, focus rings and `hidden="until-found"` in a real browser: not shown by reading) |
| D3 helper | `helpers/configuration.js` `openSection`, `openAllSections`; the folded set is read from the rendered form | `configuration.spec.js` asserts `toHaveCount(FOLDED_SECTIONS.length)` on `section.section--folded[data-pointer]` | the toggle locator is repeated in three specs to assert state or to press the toggle, not to open (the lane's F8); no spec re-implements opening | checked |
| D3 sweeps | second `SHELL_VIEWS` row with a `reveal` step; theme state with `inGermanToo` | the sweep rows themselves (CI after the merge) | forced-colors: one targeted test (`/drafts`, folded then open, the toggle and a field), no all-open pass | shortfall against L1-1, not against the lane's report (the lane's F4 says the same) |
| D4 | the five documents | the link check (lane) | none | checked, with L3-1 |

Claims of the report the diff does not bear out: none found. Checked and borne out: `problemsWithin` replaces `hasMissingWithin` with no remainder; `FOLDED_SECTIONS` is the expectation of two specs only; `toggled` in `Disclosure` is redundant when `expanded` is bound (F9), harmless; `--disclosure-body-padding-block` defaults to `var(--space-2)`, the old padding, and is set only on `.section--folded`; the six other `Disclosure` users pass no `headingId` or `expanded` and fall through to the old state chain; `RowEditor` and `DiffValue` build contexts with no `foldSections`.

Not shown by reading, but settled afterwards by the push run on `main` (see Routing): the sweep-check count (+8 sweeps tests, 1,234 to 1,242, and +1 default test, 1,028 to 1,029, as read in the CI logs). Not shown by reading: the heights of the lane's table (the all-open German figure at 1440 px, 7,494, is below PLAN-13's 7,570 although headings and toggles were added; only a run could explain it), and the screenshot critique of `/audit-notary-design` (no artifact is committed, by the critique's own rule).

**Layer 2 verdict:** findings — 1 (L2-1, minor: no forced-colors pass over the page with every section open); the rest not shown by reading — 3

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `doc/concepts/visual-design.adoc:257` | the sentence "The configuration form is the one user" | false: `CategoryEditorView.svelte:346` is a heading-variant user and has been since #94; the design reference misstates who uses the pattern. Fix: "a user", or name both | minor |
| L3-2 | `doc/specification/rest-api.adoc:7891` | "(341 tests)" for `a11y-sweep.spec.js` | stale: the PR added one row that four per-row passes run (+4 by the lane's own count); the same figure stood at `7ff3608`, so whether 341 was right then is not shown by reading | minor |
| L3-3 | `web-app/src/lib/forms/SchemaField.svelte:96-102` | any keystroke or verdict in any of the eight other forms | the opens-itself `$effect` and the `problems` derivation run in every field of every `SchemaForm`, not only in a folded section: the effect reads `problems`, builds a `Set` and splits a string before it tests `folded`. No visible change, only wasted work; an effect that synchronises `$state` is also what the Svelte best-practice lens discourages. Fix: derive `problems` only when `folded` | minor |
| L3-4 | `web-app/src/lib/forms/SchemaForm.svelte:272` | a future caller of `focusField` from an `$effect` on the configuration page | `flushSync()` runs only when a folded section was opened, so the eight other forms never reach it, and the sole folding caller is `ConfigurationView.jump` from a button handler; Svelte's rule on `flushSync` inside an effect was not checked against its documentation | info |
| L3-5 | `web-e2e/tests/helpers/a11y.js:48` | the comment "the Pixel 7 of the `phone` project" | false since #118; named out of scope by the spec and already a Watch in the ledger (the phone-pass guard) | info |

**Layer 3 not shown by reading:** unit, lint and e2e-lint passing, the declared subset, the full default target and the sweeps in CI, find-in-page and hash opening of `hidden="until-found"` in a real browser, the focus ring, axe on hidden content, the look at 1440/390 px. No blocker or major defect found by reading.

**Layer 3 verdict:** findings — 5 (three minor, two info)

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` Project | every statement about an external product cites its source, comments included | conforms | new comments in `SchemaField`, `SchemaForm`, the `Disclosure` CSS and the helpers state the code's own behaviour; the `hidden="until-found"` claim stands in the pre-existing `Disclosure` header and in `visual-design.adoc` with MDN's browser-compat-data; the comment "a role query ... costs seconds in jsdom" in `configuration.test.ts` is the lane's own measurement, uncited |
| `AGENTS.md` Conventions | no dependency | conforms | the file list of `9f5eabe` has no pom, `package.json`, lock file |
| `AGENTS.md` Releases, spec Standing Constraints | no workflow, no `.github/project.yml` | conforms | same file list |
| `AGENTS.md` / spec | documentation agrees with the workflow file and the artifact contract | deviates | statements (a)-(e) agree; L3-1 and L3-2 are in files the PR changed |
| `CLAUDE.md` | a change to the look goes through `/audit-notary-design`, with its screenshot critique | not_shown_by_reading | the heights are quoted, no artifact is committed |
| spec D2 | opt-in, default off, other forms unchanged, a test pins the default | conforms | `SchemaForm.svelte`, `SchemaForm.test.ts` |
| spec D2 | opens itself for an error, a re-fold is not reopened except by a new error | conforms | `SchemaField.svelte:96-102` and its tests |
| spec D3 | one helper opens the sections; sweeps cover the folded content | conforms for the helper and the two sweeps; forced-colors one targeted test (L1-1, L2-1) | `helpers/configuration.js`, `sweep-views.js` |
| svelte lens | runes, keyed `{#each}`, effects | deviates | `$bindable expanded` and the keyed each are right; L3-3 |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 / L2-1 no forced-colors pass over the configuration page with every section open (the sweeps have none on any page) | minor | `web-e2e/tests/forced-colors.spec.js` (the added test) |
| L1-3 the `showMissing` path is reached only by the unit tests on this page | info | `ConfigurationView.svelte:349` |
| L1-4 two durations for one workflow (39 min 10 s at two shards, 41 to 45 min) | info | `web-app.adoc:474`, `rest-api.adoc:7890`, `doc/development/README.adoc:171` |
| L3-1 "the one user" is false | minor | `visual-design.adoc:257` |
| L3-2 "(341 tests)" is stale | minor | `rest-api.adoc:7891` |
| L3-3 the opens-itself effect runs in every field of every form | minor | `SchemaField.svelte:96-102` |
| L3-4 `flushSync` in `focusField` has not been checked against Svelte's documentation | info | `SchemaForm.svelte:272` |
| L3-5 the comment above `PHONE_VIEWPORT` | info | `web-e2e/tests/helpers/a11y.js:48` (already a Watch) |
| the lane's F7, F8, F9, F10 (a dated PLAN-13 critique text left as a historic record; the toggle locator repeated in three assertions; the redundant `toggled` state; `hasMissingWithin` also opened a section, named in the PR body) | nit | as the lane reports them |

## Metrics and Anomalies

- Tokens: `unknown` (the lane measured none). Model and effort: `unknown` in the message; `resolve` returned none, so `landing-check` reports `missing_keys` `total_tokens`, `model`, `effort` and the landing is incomplete (`complete: false`). It is reconciled as far as its facts go; the Open Defect below records the keys.
- Duration: the first push reached CodeRabbit at 12:55 and the merge landed at 15:23:57Z, about 2 hours 30 minutes; about 50 minutes of it was CodeRabbit's quota (below).
- Anomaly, Sonar: the message says `sonar_open_new_issues=n/a`, and the lane's `resolve` line says `sonar not_configured`. The project has Sonar: the check `build / sonar-build` ran at the head (267 s, success) and the Sonar quality gate reads OK at pull request 124 (`new_reliability_rating` 1, `new_security_rating` 1, `new_maintainability_rating` 1, `new_duplicated_lines_density` 0.0, `new_security_hotspots_reviewed` 100.0) and on `main` (`new_coverage` 94.7, duplicated 0.1); open issues at the pull request: none found. The lane's `n/a` therefore asserts "a project without Sonar", which is not so; the true figure is 0, measured here and not by the lane. It does not change the verdict of the landing, it is the lane's resolver reading `not_configured` for a project that is analysed.
- Anomaly, `self-review:budget-exhausted`: the message says it is "the nearest of two allowed values", not a claim that a budget ran out. Recorded as the message's own statement.
- Anomaly, one command slip in the lane (an empty `python3` heredoc, no effect), reported by the lane itself.

## Routing and Merge Behavior

- Review: required `coderabbit`, optional `sourcery`. Re-read at 2026-12-08T16:09Z (about 45 minutes after the merge): `review-gate` `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`; the landing says 0, 0, 0: no difference. `ci pr comments` lists 13 review threads, all resolved, 44 records; one CodeRabbit thread has a single comment and no reply from the lane and is resolved (it was a bot comment resolved by the provider or the bot: not read here). `review_body_findings_handled` is 0 against a total of 0, so there is nothing to re-verify; the lane's progress file records 12 inline `finding:` lines (7 Sourcery, 5 CodeRabbit), disposed at `c7f12e7`, `a6f972f`, `b6b243d` or declined with a reason (two Sourcery threads, one CodeRabbit thread).
- The merging-head rule: CodeRabbit's summary comment carries `coveredCommitId` `b6b243d4ea5f1cdcb052344da92a39dcdba79f84`, read at the provider here, and it equals the merged head the message names. The rule of the spec and of `AGENTS.md` (git workflow, step 6) held: unlike #115, #118 and #123, this PR did not merge on an earlier reviewed head. `review-gate` said `merge_allowed: true` already at `a6f972f` and the lane did not take it as the proof; it waited about 50 minutes for CodeRabbit's quota window (one included review an hour) and re-triggered. The `a6f972f` review was refused on quota at `c7f12e7` and at `b6b243d` once each. This is the third plan merged on a reviewed head (#117, #121, #124), and the first after the waiver of #123: three of nine plan merges.
- CI/merge: `ci checks status` for pull request 124: `overall_status: success`, 15 checks (two skipped by design: `deploy-snapshot`, `covering-run-check`; one skipped `auto-merge`). Merge path: the merge queue (merge-group run `48093124364`, success per the message; I did not read the run). Squash commit `9f5eabe`, parent `7ff3608`, 23 paths, +764/-64.
- Sonar: see Metrics: the lane's `n/a` against a measured gate OK and no open issue.
- Post-merge runs on `main` for `9f5eabe`: read afterwards, on the operator's `gh run list --branch main --limit 15` (run ids as the operator gave them; the logs through `ci checks logs --run-id … --scope full`; each figure below is a line of those logs).
  - **E2E Sweeps `48094361024`: success, 30 min 35 s.** Sweeps job: `1242 tests, 0 failed` (the previous push run, `48026453758`, read 1,234: +8, which is the lane's +4 accessibility and +4 theme checks, so the claim 120 to 128 is borne out by the count). Default job: `1029 tests, 0 failed` (previously 1,028: +1, the one targeted forced-colors test), `Tests run: 1048, Failures: 0` for the Maven unit part of each job. This is the first run whose sweeps include the configuration page with every section open and folded: no finding. The wall time of the sweeps job was 28 min 46 s here, against the 41 to 45 minutes `doc/development/README.adoc:171` states from the two earlier runs: one more data point that the figure varies by run.
  - **Maven Build `48094361762`: FAILURE, 8 min 18 s, in the `deploy-snapshot` job only** (`build / conclusion` failed because of it: "deploy-snapshot job failed"). The log: `[FATAL] Non-resolvable parent POM for de.cuioss.notary.audit:audit-notary-parent:0.1.0-SNAPSHOT: ... de.cuioss:cui-quarkus-parent:pom:1.7.7 (present, but unavailable): Could not transfer artifact ... from/to central (https://repo.maven.apache.org/maven2): status code: 429, reason phrase: Too Many Requests`. Maven Central rate-limited the parent POM download in the snapshot deploy; the failed view names no other job, so the build and test jobs did not fail (that they passed is read from their absence in the failed view, not from their own logs). Cause: a transient limit of an external service, not the change. Effect: the SNAPSHOT of `9f5eabe` was not deployed to the Sonatype snapshot repository (`maven-build.enable-snapshot-deploy: true`; not a release), and the release runbook's gate (`.claude/skills/release/SKILL.md:232`, `Maven Build` must be `completed`/`success` for the `$MAIN_SHA` it releases) would refuse `9f5eabe` as a release commit. The ledger land that follows is a new `main` commit with its own run.
  - Integration Tests `48094361744` and Scorecard `48094361621`: success.
- Collision: none. The queue held no other live row; the spec's declared surface was one file short for the form kit and one for the sweeps (`context.ts`, `sweep-views.js`), recorded under Surface, not a collision.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-22 --status shipped`
- [x] row `pr` stamped — `orchestrator queue --set-row PLAN-22 --field pr --value 124`
- [x] row `landing` stamped — `orchestrator queue --set-row PLAN-22 --field landing --value landings/PLAN-22.md`
- [x] row `plan_marshall_plan_id` stamped — `rb-22-docs-and-config-fold` (the sender, as for PLAN-21)
- [x] epic.md narrative reconciled: the Watch "PLAN-15 and PLAN-18 merge findings" statements and the owner point 168 retired as done; the four sweep-premise and documentation residues opened as one Watch; the Sonar `n/a` and the incomplete landing recorded as defects; the post-merge runs read (sweeps green; Maven Build red in `deploy-snapshot` on a Maven Central 429) and kept as a Watch
- [x] resume anchor updated in `resume_anchor.md`
- [x] `queue-view.md` regenerated
- [x] inbox message archived (`inbox archive`), then `archive-plan` for PLAN-22

## Follow-Ups

Routing applied: the `default` plan profile (`standards/plan-profiles/default.md`), Handling leftovers: no layer-3 defect above minor, so nothing is reported as a defect to be fixed at once; layer-1 and layer-2 findings name the text to correct, and no corpus claim was settled; minors and infos stay in this record and are not separately chased; no follow-up becomes a spec without the operator's word.

- **Decision for the operator:** whether the four small text and code points (L3-1 "the one user", L3-2 "(341 tests)", L3-3 the effect in every field, L1-4 the two durations) are worth one tiny plan or stay here. They are all minors; none is staged.
- **Decision for the operator (L1-1 / L2-1):** the sweeps have no forced-colors pass over any view, so the spec's premise named something that does not exist. Whether such a pass is wanted is a question of scope and cost (the sweeps already run about 41 to 45 minutes), not a defect of this landing; it stays an open question in the ledger.
- **Post-merge runs, read (see Routing):** E2E Sweeps green with no finding on the configuration page; Maven Build red only in `deploy-snapshot` on a Maven Central HTTP 429. For the operator: re-run that one run (an outward write: `ci checks rerun`, only on the operator's word), or leave it, since the next push to `main` deploys a newer snapshot and the run of the following land is a fresh one.
- Still open and not from this plan: the default-target CI lane decision (does the default end-to-end target gate a PR or the merge queue), the not-seen rendering checks (Firefox, WebKit), the phone-pass guard and `a11y.js:48`, the Owner-role picker note, the merge-head lesson for plan-marshall (the rule held here; the resolver and the `land-pr.sh` gap remain), the `sonar not_configured` reading of `runbook_lane resolve` (a recurrence of the gap PLAN-12's landing recorded), `lessons`, `condense`, `close`, and the pending `land`.
