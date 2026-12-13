# Landing Analysis: PLAN-23 — The leftovers of the last landings are fixed in one small change

epic: quality-improvements
workstream: WS-01
pr: #125 (merge commit `5913f1ab363b1009304544a24c428056cfc2c7b2`, merged 2026-12-08 through the merge queue; merged head `b00376a25ab0cae65f34625734cf41613298a1d1`, base `9f5eabe`)

> Landing record for one shipped plan. Written by the `analyze` verb on the operator's word 'analyze landed' (2026-12-08), from the
> inbox message `rb-23-residue-fixes-001` (`merge_state=merged`, `landing-check` `complete: false`, see Metrics), corroborated
> against git (`9f5eabe..5913f1a`, 15 files), the provider (`ci pr view`, `ci pr comments`, `ci pr reviews`, `ci checks status`,
> `runbook_lane review-gate`), the Sonar MCP, the lane's own build logs (`.plan/local/plans/NO_PLAN/build-results/default/`) and a
> re-read of the cited lines in the merged tree and in the installed Svelte source. A message claim is a lead; each fact below says
> whether I read it. Nothing was built or run here.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| D1 four documentation statements and the agreement read | shipped-as-specified | (a) `visual-design.adoc:256-258` names `SchemaField`'s heading variant and `CategoryEditorView.svelte:346` (`heading={2}`); (b) `rest-api.adoc:7892` says 347 tests, dated and said to be a measurement of the day (the leaf derived 84 rows x 4 + 11 = 347 by reading; 345 at `9f5eabe`); (c) the three pages agree on the figures and run ids (`47956734685`, `48026453758`, `48094361024`), each saying what it measures; `39 min 10 s` stays only with run `46628688161`; (d) `doc/development/README.adoc:455-457` limits the sentence to the indented lines of single tests. Agreement read: the hits left are dated measurements and `web-e2e/README.adoc:14` (a file the plan did not change), listed in the message |
| D2 fold guard, `flushSync` comment, redundant `toggled` | shipped-as-specified, one premise did not hold (L1-1) | `SchemaField.svelte:96-113` (`problems` read only when `folded`, the effect returns first), `foldGuard.test.ts` (2 tests), `SchemaForm.svelte:272-276` (comment citing the `flushSync` page), `Disclosure.svelte:38-56` (`expanded = $bindable(open)`, `toggled` gone) |
| D3 toggle locator, phone guard, two comments | shipped-as-specified | `toggleOf` in `helpers/configuration.js:204-206`, used by three specs and `openSection` (`:247`); two tests in the phone block of `a11y-sweep.spec.js:246-267`; `a11y.js:48-52` and `web-e2e/pom.xml:25-27` say what is true (the leaf read them against `playwright.config.js` and `ports.js`) |

Done-when, checked here:

- The four statements are corrected and read against the code, the listing or the run: by reading, yes (the leaf, and my re-read of `rest-api.adoc:7888-7893` and `README.adoc:453-458`). The CI figures against the logs are the lane's (`ci checks logs --scope full`); not re-read here.
- The new guard test fails against `9f5eabe` and passes at the head: **read in the lane's own logs.** `npm-2026-12-08-175435.log` (`foldGuard.test.ts`, 2 failed: "expected [ '/alpha/name', …(7) ] to deeply equal []" and "expected Set{ '/alpha/name', …(7) } to deeply equal Set{ '/alpha', '/beta' }"), `npm-2026-12-08-175923.log` (24 files, 502 tests passed). The lane ran it on the branch at a commit whose `SchemaField.svelte` is byte-identical to `9f5eabe`'s, which it says itself.
- The phone pass asserts the two media features and has a negative control: the lane's `npm-2026-12-08-180335.log` shows both tests passed (`a11y-sweep.spec.js:246` and `:257`, 165 ms and 116 ms), so the hypothesis "(pointer: coarse) and (hover: none) match in the phone context" is confirmed by a run, read in that log. A run on CI after the merge repeats it (pending, see Routing).
- Lint, `svelte-check`, the quality gate and the declared e2e subset: the lane's figures, not re-run. CI at the PR head: 15 of 15 checks green (`ci checks status`).
- No workflow, no `.github/project.yml`, no dependency: read from the file list of `5913f1a` (15 files: 4 `.adoc`, 3 in `web-app/src`, 1 new test there, 6 `web-e2e/tests`, `web-e2e/pom.xml`, a comment only).

Surface: 15 observed and 2 hypothesised paths declared (17), 15 touched. Of the 17, 14 were touched. Three declared paths were not touched: `SchemaForm.test.ts` (observed; the lane wrote a new file, `foldGuard.test.ts`, because the mock it needs is file-scoped), `components.test.ts` and `configuration.test.ts` (both hypothesised). One touched file was undeclared: the new `web-app/src/lib/forms/foldGuard.test.ts`. No collision.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (`execution-context-level-3`, resolved for `orchestrator.analyze`), by reading only: no build, no test run, no write. The leaf also read the installed Svelte source (`web-app/node_modules`) for how `$bindable` and `flushSync` behave. It returned 17 findings and 7 conformance rows. I re-read at their `file:line`: `SchemaField.svelte:84-122` (and the old code at `9f5eabe`), `SchemaForm.svelte:183-200` and `:266-280`, `Disclosure.svelte:24-58`, `foldGuard.test.ts:1-68`, `a11y-sweep.spec.js:238-270`, `rest-api.adoc:7888-7893`, `README.adoc:453-458`, the `toggleOf` sites (`grep` of `web-e2e/tests`), `helpers/configuration.js` at `9f5eabe` (`openSection`), `errors.js:272-282` and `:435-437` and `props.js:283-288`, `:318-330` and `:390-397` of the installed Svelte, and `web-e2e/README.adoc:14`. Not re-read (the leaf's reading stands as a lead): the `playwright.config.js` project definitions (`:106-107`), `ports.js:9-11,128-129` and the layout claims about the five native-`<details>` users of `Disclosure`.

- **Dispatch:** one read-only leaf per landing — reason: reading merged code across seven source and spec files, four documents and the installed Svelte is the depth the Dispatch Decision Rule reserves for a leaf, and the leaf's context does not share with another landing's.
- **Verdict:** layer 1 one minor finding (L1-1); layer 2 findings: none that needs action (all traced; two points settled afterwards by the lane's logs); layer 3 three minors or infos (L3-1, L3-2, L3-3), no blocker or major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | Spec D2(b) asks for "one comment that says what the function may not be called from, with the page it was read at". The premise that the page `https://svelte.dev/docs/svelte/svelte#flushSync` names such a restriction is **my spec's, and unverified**: the lane read the page and found none, so it claimed none. The restriction exists elsewhere: the runtime error `flush_sync_in_effect`, "Cannot use `flushSync` inside an effect" (`web-app/node_modules/svelte/src/internal/client/errors.js:272-282`, published at `https://svelte.dev/e/flush_sync_in_effect`). The leaf found no page text to compare the quote with (no network): whether the live `flushSync` page says the same stays not shown | checked (for the installed source), not shown (for the live page) | refutes | `SchemaForm.svelte:272-276`; `errors.js:272-282` |
| L1-2 | The spec's other premises hold: the 17-path surface, the 12 claims, the hypotheses (bindable, coarse pointer, guard test without a new dependency) are all confirmed by the lane's logs or by the leaf's reading (`Disclosure.svelte:38-56`, `foldGuard.test.ts:1-68`, `npm-2026-12-08-180335.log`) | checked | confirms | as listed |

Persisted corpus verdicts: none. L1-1 names the text of Deliverable 2(b), not a bullet of the spec's `## Claim Labels`, and the Claim Labels bullets were all confirmed (their evidence above); a layer-1 finding persists a corpus verdict only when it names a Claim Labels bullet.

**Layer 1 verdict:** findings — 1 (L1-1, minor, an unverified premise of mine in the spec); the rest sound

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| D1 | the four `.adoc` files | the agreement read (the lane); my re-read of the figures | none | checked |
| D2(a) guard | `SchemaField.svelte:96-113` | `foldGuard.test.ts`: the Proxy wraps `provideForm`, `useForm` and `setContext` come from `importOriginal`, so the real form still runs; test 2 is the control (`{'/alpha','/beta'}` exactly), so a mock that never applied fails it; **red against `9f5eabe` read in `npm-2026-12-08-175435.log`** | `foldGuard.test.ts` is undeclared (new file; `SchemaForm.test.ts` untouched) | checked |
| D2(b) comment | `SchemaForm.svelte:272-276` | none (a comment) | none | checked, with L3-2 |
| D2(c) `toggled` removed | `Disclosure.svelte:38-56` (`expanded = $bindable(open)`); two heading users: `SchemaField` (binds, `:197-202`) and `CategoryEditorView.svelte:346` (binds nothing); five other users take the native `<details {open}>` branch | `components.test.ts:1064-1079` (the unbound choice is kept) and `:1081-1101` (the bound setter) pass unedited | none | checked, with L3-3 |
| D3(a) `toggleOf` | `helpers/configuration.js:204-206`, `openSection:247`; the three specs call it (`configuration.spec.js:152`, `mobile.spec.js:2569`, `forced-colors.spec.js:209`) | the three specs themselves | none; no duplicate configuration toggle locator is left (`categories.spec.js:688` and `helpers/categories.js:203` locate the `CategoryEditorView` fold, a different widget) | checked |
| D3(b) phone guard | `a11y-sweep.spec.js:246-267`, inside the phone block (`test.use` at `:242`), neither test opens a row or needs the mock | the second test has a positive half (a page that fits passes) and a negative half (`rejects.toThrow(/the page scrolls sideways/)`, the message of `helpers/a11y.js:122`); both passed in `npm-2026-12-08-180335.log` | none | checked |
| D3(c), (d) | `a11y.js:48-52`, `pom.xml:25-27` | none (comments) | none | checked (leaf) |

Claims of the report the diff does not bear out: none found. One lane statement is borne out in a way I did not expect: "the sweeps count is 347" is derived by the leaf (84 rows, four passes each, plus 11 other tests: table 1, motion control 1, targets control 1, keyboard walk 2, new phone 2, dialogs 4); the CI sweeps run on `5913f1a` repeats the count (pending): 1,242 + 2 = 1,244 sweeps tests is what it should read.

Not shown by reading, and unchanged by the lane's logs: the lint and `svelte-check` outcomes, the quality gate, the subset of 88 and 86 passes the lane reports.

**Layer 2 verdict:** no finding that needs action; everything traced

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-app/src/lib/forms/SchemaField.svelte:99-113` | a field whose `folded` changes after mount (`foldSections`, `headingLevel` and `untitled` are read through getters of the form context, `SchemaForm.svelte:187-198`, and `untitled` depends on `fields.length`), for example folded, unfolded, folded again | the old effect (`9f5eabe`) rebuilt `knownProblems` on every run, also while unfolded, so a field that became a folded section with standing problems did not open; the new effect returns first and keeps the set it had, so such a field opens, and after a folded-unfolded-folded sequence the set is stale. This contradicts the spec's "no change of what a folded section does" in that one case. Re-read: old `SchemaField.svelte` at `9f5eabe:85-112` (the effect sets `knownProblems` before testing `folded`) against the new one. No current caller reaches it: `ConfigurationView.svelte:347-349` passes constants | minor |
| L3-2 | `web-app/src/lib/forms/SchemaForm.svelte:272-276` | a reader of the comment "That page names no place the function may not be called from, so none is claimed here" | true of the page the lane read, but Svelte does forbid `flushSync` inside an effect (`errors.js:272-282`, `flush_sync_in_effect`), and `focusField` is an exported function with 11 call sites; only `ConfigurationView.jump` folds anything (from a button handler), so the restriction is not reached today. The comment can be read as "there is none". Same root as L1-1 | minor |
| L3-3 | `web-app/src/lib/components/Disclosure.svelte:47` | a heading-variant holder that does not bind `expanded` and changes `open` later; or `bind:expanded={undefined}` | (a) the lazy fallback of `$bindable(open)` is a derived over `open` (`props.js:283-288`), so a later change of `open` now resets the person's choice, where `expanded ?? toggled ?? open` ignored `open` after a toggle; (b) `bind:expanded={undefined}` throws `props_invalid_value` (`props.js:318-330`, `errors.js:435-437`), where it fell back before. The comment states (b) (`Disclosure.svelte:27-32`), not (a). No heading user passes a dynamic `open`, and both bind or pass a defined value | info |

**Layer 3 not shown by reading:** the quality gate, lint, `svelte-check` and the unit and e2e runs (the lane's), whether the `!` in `foldGuard.test.ts:22` passes the lint rules, the `svelte-check` behaviour of `$bindable(open)`, `(hover: none)` and the wide-element negative control on a browser other than the lane's Chromium run. No blocker or major defect found by reading.

**Layer 3 verdict:** findings — 3 (two minor, one info)

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` Project | every statement about an external product, comments included, cites its source | conforms, with L3-2 | `SchemaForm.svelte:272-275` cites the `flushSync` page with a read date; `Disclosure.svelte:27-32,43-46` cite the `$bindable` page and say that the keep-the-choice behaviour rests on `components.test.ts`, not on the page; whether the quoted phrases match the live pages is not shown (no network) |
| `AGENTS.md` Conventions | documentation is AsciiDoc | conforms | only `.adoc` files changed in `doc/`; new lines run to about 150 columns (`README.adoc:865-866`, `visual-design.adoc:258`), which the lane's self-review F2 names; `AGENTS.md` sets no column limit |
| `AGENTS.md` Conventions | Javadoc on every public type and method | conforms | `toggleOf` has JSDoc with `@param`; `foldGuard.test.ts` adds no public API |
| `CLAUDE.md` | a change to the look goes through `/audit-notary-design` | conforms | the look is declared unchanged; the markup of `Disclosure` is untouched (`disclosure--open`, `aria-expanded`, `hidden`, `onbeforematch`), no CSS or token changed |
| `AGENTS.md` Conventions / Releases | no dependency, no workflow, no `.github/project.yml` | conforms | the file list of `5913f1a` has none; `pom.xml` changed in a comment only |
| `AGENTS.md` Git Workflow | one PR, under 100 files | conforms | 15 files, 164 insertions, 36 deletions |
| `AGENTS.md` | no unverified figure in documentation | not_shown_by_reading | 347 is derived by reading; the CI durations and run ids are the lane's `ci checks logs` reads |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 the spec premise that the `flushSync` page carries a restriction (mine) | minor | `plans/archive/PLAN-23-residue-fixes.md` D2(b) |
| L3-1 a field whose `folded` changes after mount keeps a different `knownProblems` than before | minor | `SchemaField.svelte:99-113` |
| L3-2 the `flushSync` comment does not say Svelte forbids it inside an effect | minor | `SchemaForm.svelte:272-276` |
| L3-3 `Disclosure`: a later `open` resets an unbound choice; `bind:expanded={undefined}` throws | info | `Disclosure.svelte:47` |
| `web-e2e/README.adoc:14` still says "1,234 tests" for the sweeps project (undated; 1,242 at `9f5eabe`, 1,244 expected at `5913f1a`) | minor | `web-e2e/README.adoc:14` |
| `doc/development/README.adoc:777` "The two sweeps are 1,234 of the 2,239 tests" is present tense inside a paragraph dated 2026-12-01 | info | `README.adoc:777` |
| new documentation lines of about 150 columns | nit | `README.adoc:865-866`, `visual-design.adoc:258` |
| Sourcery (optional): `openSection` may refold a section that opened itself between the read and the click; out of scope, the sequence is unchanged from `9f5eabe`; replied and resolved | nit | `helpers/configuration.js:244` |
| the lane's own rule slips (one shell heredoc append, `grep`/`awk` reads, `cd … &&` forms) and an `npx playwright` that fetched `playwright@1.65.2` into the npx cache of the user's home before `npm ci` ran (no repository file, no dependency changed) | nit | the message, section 7 |

## Metrics and Anomalies

- Tokens: `unknown` (the lane measured none). Model and effort: `unknown` (the message: no `runtime_stamp_reason`). `landing-check` reports `complete: false`, `missing_keys` `total_tokens`, `model`, `effort`: the same three keys as for PLAN-21 and PLAN-22. It is reconciled as far as its facts go; the recurrence is recorded on the existing Open Defect.
- Duration: lane message at 18:52:27Z; the review trigger at 18:36:22Z; the post-merge runs started 18:50:59Z. The lane's `harness=claude`, plugin and executor `0.1.2248`, `executor-skew` verdict `match`.
- Anomaly, Sonar: the message says `sonar_open_new_issues=0` (measured by the lane through the session's Sonar tools) while `runbook_lane resolve` still reads `sonar not_configured`: the producer gap recorded since PLAN-12. Read here: `get_project_quality_gate_status` for pull request 125 is OK (`new_reliability_rating` 1, `new_security_rating` 1, `new_maintainability_rating` 1, `new_duplicated_lines_density` 0.0, `new_security_hotspots_reviewed` 100.0) and `search_sonar_issues_in_projects` for pull request 125 finds no issue. The figure is a measured 0, not an `n/a`.
- Anomaly, the guard log: the message says `guard: present` and `.plan/temp/guard.log` does not exist; the count of guard events rests on the lane's own account. Recorded as the message's statement.

## Routing and Merge Behavior

- Review: required `coderabbit`, optional `sourcery`. Re-read at 2026-12-08T18:53Z (about three minutes after the merge): `review-gate` `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`; the landing says 0, 0, 0: no difference. `ci pr comments`: one review thread (Sourcery, replied by the operator's account, both comments `resolved: true`), two Sourcery review bodies (approved at 18:38:34Z, commented at 18:38:45Z), the operator's two trigger comments, CodeRabbit's summary and one "Action not completed" reply. `ci pr reviews`: three reviews, none of CodeRabbit's account (its review is the summary comment and the check).
- The merging-head rule: CodeRabbit's summary comment carries `coveredCommitId` `b00376a25ab0cae65f34625734cf41613298a1d1`, read at the provider here, and it equals the head the message names and the head the provider reports for the pull request (`git ls-remote origin refs/pull/125/head`: `b00376a2…`). The rule held: **fourth pull request merged on a reviewed head** (#117, #121, #124, #125), against three waivers (#115, #118, #123).
- CI: `ci checks status` for pull request 125: `overall_status: success`, 15 checks (`deploy-snapshot`, `covering-run-check` and `auto-merge` skipped by design).
- Post-merge runs on `main` for `5913f1a` (started 18:50:59Z): Scorecard `48135093735` success; Integration Tests `48135093592` completed with no failed step (the `ci checks logs --scope failed` read returned zero lines); **Maven Build `48135093508` and E2E Sweeps `48135092707` were still in progress when this record was written** and were read afterwards (the operator's `gh run list --branch main --limit 15`, then `ci checks logs`): Maven Build success in 11 min 20 s, `deploy-snapshot` BUILD SUCCESS at 19:02:05Z; E2E Sweeps success in 32 min 36 s, sweeps job `run-shards: total 1244 passed; wall time 30m 43s` (1,242 + the two new phone tests, as derived by the leaf and by me), default job `total 1029 passed; wall time 25m 19s`. The first CI evidence for the two new phone tests: the log carries the pass line of the negative-control test; the pass of `meets a coarse pointer that cannot hover` rests on the run's total (0 failed). `counts.flaky` was not read. The ledger land's own commit `45b8ffb` ran Maven Build `48140063977`, Integration Tests `48140064280` and Scorecard `48140063996`, all success in under a minute (path-filtered).
- Collision: none.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-23 --status shipped`
- [x] row `pr` stamped — `orchestrator queue --set-row PLAN-23 --field pr --value 125`
- [x] row `landing` stamped — `orchestrator queue --set-row PLAN-23 --field landing --value landings/PLAN-23.md`
- [x] row `plan_marshall_plan_id` stamped — `rb-23-residue-fixes` (the sender)
- [x] epic.md narrative reconciled (see the Decisions entry of 2026-12-08 for PLAN-23): the Watch 'PLAN-22 residue' items taken by PLAN-23 retired, the phone-pass Watch retired, the PLAN-18 sentence retired from the Watch 'PLAN-15 and PLAN-18 merge findings', a new Watch 'PLAN-23 residue', the incomplete-landing recurrence, the merge-head bracket (fourth reviewed-head merge)
- [x] resume anchor updated in `resume_anchor.md`

## Follow-ups

- The leftovers above are small and have no deliverable: under the `default` profile they stay in this record and in one Watch. A further residue plan is the operator's choice, and the better home for the three source minors (L3-1, L3-2, L3-3) is the next change that touches `SchemaField.svelte`, `SchemaForm.svelte` or `Disclosure.svelte`.
- The lesson for plan-marshall about the merge head (the rule held on #117, #121, #124 and #125; waivers #115, #118, #123) and the producer gap (`runbook_lane resolve` reads `sonar not_configured` for a project Sonar analyses) are the operator's to route through `lessons`.
