# Landing Analysis: PLAN-04 — A combobox in the form kit; the person picker types ahead and lists teams first

- **Plan:** PLAN-04 (`combobox-person-picker`), workstream WS-04
- **PR:** #133, merged through the merge queue as `fe2d086` (first parent `fcc1467`); 51 files, +3907/-351
- **Source:** inbox `combobox-person-picker-007.md` (landing), with six candidate lessons `-001` to `-006`
- **Drain-completeness:** `complete: false` — `missing_keys`: `unresolved_review_threads`, `review_body_findings_total`,
  `review_body_findings_handled` (all three `unknown`: no finalize step records them). Recorded as an Open Defect.
- **Analysed:** 2026-12-11, by the orchestrator, with one read-only leaf for the three-layer read (`execution-context-level-3`,
  resolved on `orchestrator.analyze`; reason: reading merged code is the depth the dispatch rule exists for)

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. `Combobox` in the kit | shipped-modified | `Combobox.svelte` (680 lines): roles and states, keys, groups (`:48-72`), narrowing chip, multiple mode, held-value marks, Dialog guard (`Dialog.svelte:203`); `Combobox.test.ts` (391 lines), `components.test.ts` +18. **Deviation:** the spec lists the result-count announcement as a Combobox feature; the component announces nothing itself (`Combobox.svelte:101`), the caller does. |
| 2. The person picker on `Combobox` | shipped-as-specified | `PersonPicker.svelte` rebuilt: name and initials, diacritics-insensitive, team groups, teams first as narrowing options, initials and role, truncated ask after 300 ms (`:164-178`); marks kept (unbound, former, unknown); `pickers.test.ts` rewritten. The spec's "states which and why" is met for the *what* only (see L1-1). |
| 3. The requests and the mock | shipped-as-specified | `rest-api.adoc:351` — `GET /api/v1/directory/persons?q&team`, `initials`, `PROVISIONAL`; `MockEngine.directoryPersons`, scenario state `large-directory` (138 persons, three team levels), `DirectoryPersonsHandlerTest`, `DirectoryAndCatalogsTest`, `MockEngineInitialsTest`. Whether the rows were committed before their first use cannot be read from a squash commit. |
| 4. Tests | shipped-as-specified | unit tests as above; e2e `samm-completion.spec.js:744` (by name without diacritics, and by team first, in a directory over 100 persons); `a11y-sweep.spec.js:359` (open popup, form and dialog, both themes and languages); `documents.spec.js:353-362` (Escape closes the list first). Not run by this analysis. |
| 5. Documentation and the design skill | shipped-as-specified | `SKILL.md:60-61` says `Combobox`, the old select-plus-field line is gone (the one remaining `Select` statement is the catalog picker); `web-app.adoc:376-382` (AUN-WEB-4), `visual-design.adoc`, `web-app/README.adoc`. |
| *added, not in the spec* | added-unplanned | `Dialog.svelte` (the Escape guard deliverable 1 needs), `PersonsView.svelte` (the `listPersons` signature), `Handler.java`, `scenarioFetch.ts` and its test, `PickerHarness.svelte`, three existing test files adapted (`SchemaForm.test.ts` +6, `errors.test.ts` +11, `table.test.ts` +43), `completion.test.ts`, `documents.spec.js` and `helpers/documents.js`, the mock and e2e READMEs, `test-impl-mapping.adoc`. All follow from replacing the select. |

Done-when, condition by condition: the Combobox and picker tests fail at `9a4ceb5` and pass at the head — **not shown by
reading** (the plan rebased onto `fcc1467`); the marks and the pseudonym rule hold at the head (checked); a person is
picked by name, initials and team in unit tests and one e2e check (checked); the REST rows exist and the mock's test
covers them (checked; the order not shown); lint, check and coverage — **not run** here (the PR says 1181 unit tests
passed); the design skill and the documents agree (checked); the Sonar read is `0` or operator-selected — **not met as
written**: Sonar was not composed into the manifest, the landing says `n/a`.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf, and the orchestrator re-read every point recorded as
`checked` at its `file:line` in `fe2d086` before writing it here (the points of (a) to (g) below; two citations drifted by
a few lines: the AUN-WEB-4 picker bullet is `web-app.adoc:376-382`, the initials test body is
`DirectoryAndCatalogsTest.java:740-749`). The reading is **by reading, no build, no test run, no write**: what only a
run could show is tagged `not shown by reading`.

- **Dispatch:** one read-only leaf per landing — reason: the merged code is 3,900 changed lines across a component, a mock engine and tests, which is the depth the dispatch rule exists for
- **Verdict:** layer 1 findings (2, minor); layer 2 findings (3: one deviation, one info, one minor); layer 3 findings (9, all minor, none blocker or major).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec asks the plan to state which sub-team members a team choice keeps "and why", and to decide once per team group versus once overall "and record why". The code and the documents state the *what* (the team and the teams below it; a person once per team group, counted once); no place records the *reason* for either decision. | checked | refutes | `web-app.adoc:376-382`, `PersonPicker.svelte:11-28` |
| L1-2 | The declared surface omits `Dialog.svelte` and `PersonsView.svelte`, yet deliverable 1 ("Escape closes the popup first, not the dialog") cannot hold without the Dialog guard, and the `listPersons` signature change touches `PersonsView`. The Done-when is stated against `9a4ceb5`, but the plan rebased onto `fcc1467`, so "fails at `9a4ceb5`" cannot be checked from the merge. The observed anchor `SKILL.md:60` held at `fcc1467`. | checked | refutes | spec `## Expected Surface`; `Dialog.svelte:200-216` |

No Claim Labels entry of the spec was contradicted, so no corpus verdict is persisted (a finding that names no corpus
claim persists nothing). The spec is archived with this landing.

**Layer 1 verdict:** findings — 2

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 Combobox | `Combobox.svelte:260-322` keys, `:48-72` groups, `:351` chips, `:363-370` marks, `Dialog.svelte:203` | `Combobox.test.ts`, `components.test.ts` | the announcement is the caller's, not the component's (L2-1) | checked |
| 2 Person picker | `PersonPicker.svelte:195-242` rows and team options, `:168-178` truncated ask | `pickers.test.ts:367-575` (name, initials, diacritics, teams, sub-teams, truncated ask, unbound, former, unknown, announcements) | no picker test covers a stale or out-of-order answer, unmount, or team plus text on a truncated list | checked |
| 3 Requests and mock | `MockEngine.java:387-413`, `Handler.DIRECTORY_PERSONS`, `rest-api.adoc:351` | `DirectoryPersonsHandlerTest`, `DirectoryAndCatalogsTest`, `MockEngineInitialsTest` | order of rows before first use: not shown | checked / not_shown_by_reading |
| 4 Tests | `samm-completion.spec.js:744-767`, `a11y-sweep.spec.js:359-487`, `documents.spec.js:353-362` | the e2e specs (not run here) | — | checked |
| 5 Documents | `SKILL.md:60-61,78-81`, `web-app.adoc:376-382` | agreement read: no old-shape wording left | ~440 blank-line-only added lines in `rest-api.adoc` (549 changed; 88 when blank lines are ignored), blank lines in `doc/concepts/web-app.adoc` (53 → 12) and `doc/specification/web-app.adoc` (27 → 15), new header attributes `:toc-title:` and `:source-highlighter:` in `web-app/README.adoc` (L2-3) | checked |

- **L2-1** (deviation, info) — the result-count announcement is not a Combobox feature, contrary to deliverable 1 and its "announcer" test; `PersonPicker` announces (`:333-342`, `pickers.test.ts:523-554`). The PLAN-07 and PLAN-08 tag callers must announce themselves. Watch below.
- **L2-2** (info) — the narrative's "8 unit tests in 3 undeclared files" reads as three existing files adapted, not new tests.
- **L2-3** (minor) — formatting noise in a feature PR, as in the table; the rendering effect is not checked.

**Layer 2 verdict:** findings — 3

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `Combobox.test.ts:261-274` | the dialog contract rests on a cancelled keydown sending no close request; jsdom has none | the test shows `preventDefault` and an `open` attribute only and cannot fail for a real close; the second Escape (clear) inside a dialog and a *changed* dialog with typed text have no test. Chromium e2e covers the real browser; Firefox and WebKit are not shown | minor |
| L3-2 | `DirectoryPersonsHandlerTest.java:101-109` | `?team=` with 2,000 blanks | asserts results only; a quadratic reimplementation passes (2,000² is a few ms), so the test cannot fail for the defect it is named after | minor |
| L3-3 | `Combobox.svelte:351` | a caller passes `values` with a duplicate value in multiple mode | the chip `each` is keyed by value: `each_key_duplicate` in dev, wrong render in production; `choose()` guards its own path only, no test for the prop | minor (not shown by reading) |
| L3-4 | `services.ts:181` | a bound or unbound person row with `name: null` | `personName` falls back to the pseudonym, which `PersonPicker` shows (`:248`, `:294`) — AUN-DP-5 fails open instead of closed; `name` is null only for a former member (`types.ts:833`), who is excluded from rows, so a conforming server never reaches it. `Combobox.svelte:195` has the same fallback for an undescribed held value | minor |
| L3-5 | `PersonPicker.svelte:176-178` | choosing a team on a truncated list, while the narrowed answer loads | `answer` falls back to the cut-off everyone list, so the options can be empty and the popup closes until the answer arrives; a held person absent from it shows "Loading" briefly; no `AbortController` (a dropped request still completes, extra server load only) | minor (not shown by reading: needs a run) |
| L3-6 | `MockEngine.java:395` | a fixture person with JSON `null` name | Jackson `asText()` gives the text `null`, so `q=nu` matches it; no shipped fixture has one | minor (not shown by reading) |
| L3-7 | `DirectoryAndCatalogsTest.java:740-749` | a one-word name in a fixture | the test expects two letters (first of the first and of the last word), the REST row, `MockEngine.initials` and the web app give one; the mock returns fixture initials verbatim, so this test is the only guard; latent | minor |
| L3-8 | `scenarioFetch.ts` (562) | a change to a rule of `MockEngine` (folded, initials, `teamAndBelow`, ordering) | the rules are implemented a second time in TypeScript for the unit-test fake and `scenarioFetch.test.ts` pins only the handler names, so the two copies can diverge silently; declared in the comments | minor |
| L3-9 | `Combobox.svelte:427-429` | the comment "the pattern's own examples give the listbox no tabindex" | cites no page, unlike the class doc; `AGENTS.md` asks for a source or the claim dropped | minor |

Settled points (checked, confirming; no defect): (a) **Escape.** With the list open the Combobox calls `preventDefault` and closes only the list (`Combobox.svelte:301-306`); `Dialog.svelte:200-216` asks the discard question only when `!event.defaultPrevented` (`:203`), so neither the question nor a close follows. A second Escape with text typed clears it and prevents default (`:307-310`); a third, with an empty field and a closed list, passes, so a changed dialog asks and an unchanged one closes. Escape does not clear the narrowing chip; only Backspace in an empty field does (`:313-318`). (b) **`blanksTrimmed`** (`MockEngine.java:504-515`) is linear for every input (two scans of one-character regions on a single-character class); `BLANKS` and `COMBINING_MARKS` are single-class greedy runs; no quadratic pattern is left in the diff. (c) **Duplicate keys:** `groupEntries` (`Combobox.svelte:48-72`) appends `#n` until a key is unique within the group; tested at `Combobox.test.ts:113-122`. (d) **Pseudonym:** it is only an option `value` and a Map and `each` key, never text, `aria-label`, id, title, announcer text, log line or address; the typed text goes only to `?q=`, team ids to `?team=` (`PersonPicker.svelte:168-172`). (e) **Truncation:** a team choice asks the server at once, typed text after 300 ms; a superseded answer is dropped (`lookup.svelte.ts:19-33`), the debounce is cleared on teardown.

**Layer 3 not shown by reading:** L3-3, L3-5, L3-6 and the Firefox and WebKit behaviour of the cancelled keydown; axe, lint and Sonar results.

**Layer 3 verdict:** findings — 9, all minor; none blocker, none major

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md Conventions | never add a dependency | conforms | no `package.json`, lockfile or `pom.xml` in the 51-file diff |
| AGENTS.md / AUN-DP-5 | pseudonym never displayed | conforms | `PersonPicker.svelte:288-302`; caveats L3-4 |
| design skill, Copy | every visible text a catalogue key in both languages | conforms | the same 9 keys added and 3 removed in `messages_en` and `messages_de` |
| AGENTS.md Conventions | every `/api/v1` request a row, `SPECIFIED` or `PROVISIONAL`, before the mock | conforms (order not shown) | `rest-api.adoc:351` |
| AGENTS.md Project | every statement about an external product cites its source | deviates | `Combobox.svelte:427-429` (L3-9); other claims cite APG, MDN, WHATWG, Oracle pages |
| design skill, Accessibility | keyboard, accessible name, forced colours, target size, end-state announcements | conforms (axe not run) | `Combobox.svelte` roles, chip `aria-label` `:356`, `forced-colors` block |
| AGENTS.md Conventions | Javadoc on every public type and method; license header; no `System.out`; null safety | conforms | the new Java carries Javadoc and the header |
| AGENTS.md Git Workflow, spec | at most 100 files per PR | conforms | 51 files; the outline's three stacked PRs were not needed under the limit |

## Minors kept here (no deliverable)

Under the `default` profile (**Handling leftovers**) minors and infos stay in the landing record: L1-1, L1-2, L2-1 to
L2-3 and L3-1 to L3-9 above. None is a layer-3 defect above minor, so nothing is reported as one. Three are carried as
Watches because a later plan meets them: L2-1 and L3-3 (PLAN-07, PLAN-08), L3-4 (a null `name`).

## Metrics and Anomalies

- Tokens: 36,727,269 in total (**a mixed population**: main-context and sub-agent spend, not a dispatched total); billing-weighted 158,354,239. By phase: 5-execute 16.7M, 6-finalize 8.3M, 4-plan 7.8M, 3-outline 3.4M. The 7.6M of the retrospective's `plan_efficiency` (lesson `2026-12-06-19-008`) is another population.
- Duration: 53h20m wall, of which 28h idle (5-execute 26h5m idle, the plan waited); 2h8m worked (n = 4 of 6 phases).
- Anomalies: 5-execute was re-entered (a finalize loop-back); the loop-back budget of the unified-triage wait region was spent 5 of 5 with two operator grants; the `ci-verify` executor reported `decision_log_error` twice with CI green; 25 dispatch-boundary rows carry no step key; 22 tasks, 44 files at metrics time (51 in the merged diff). The outline's three stacked PRs became one without a recorded decision (lesson `2026-12-11-07-004`).

## Routing and Merge Behavior

- Review: CodeRabbit produced 12 inline findings on `Combobox.svelte` (4), `PersonPicker.svelte` (1), `a11y-sweep.spec.js` (1) and `MockEngine.java` (5), all remediated. CodeRabbit **never reviewed the merged head** `6f9fede`: its last review is of `990e94d`, its check on the head said "Review rate limited"; Sourcery refused the diff (over its 150,000-character cap). `AGENTS.md` (Git Workflow, 6) asks for a review of the merged head: the merge was the **operator's explicit exception** ("having at least one CodeRabbit review is enough"). The participation gate reported complete through `review_complete_after_handling`, so no merge authorization was recorded and the merge record reads as clean (lesson `2026-12-11-07-002`). The three review numbers of the landing are `unknown`; re-read at 2026-12-11T07:13Z with `runbook_lane review-gate --pr-number 133`: 0 unresolved threads, 0 review-body findings, handled 0 (not re-verified, the progress file is not read here). No contradiction — the landing measured nothing.
- CI/merge: 15 PR-head checks green; `merge_group` run 48661456975 completed with success; merged through the merge queue, squash message from the queue's default (title and trailer not set explicitly). **No run on `main` after the merge was observed** and the `ci` abstraction has no verb for one; the PR says the sweeps run after the merge on `main`.
- Sonar: `n/a` (not composed into the manifest); the spec's Done-when asks for `0` or operator-selected, so the condition is unmet as written (above).

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-04 --status shipped`
- [x] row `pr` stamped — `133`
- [x] row `landing` stamped — `landings/PLAN-04.md`
- [x] row `plan_marshall_plan_id` stamped — `combobox-person-picker`
- [x] epic.md narrative reconciled: decision entry, Open Defect (landing facts), Watches (review-bot capacity; PLAN-07/08 callers; PLAN-04 Escape retired)
- [x] six candidate lessons dispositioned: four promoted (`2026-12-11-07-001` to `-004`), two folded (`2026-12-06-19-008`, `2026-12-06-22-009`)
- [x] resume anchor updated; `queue-view.md` regenerated and committed with the row change
- [ ] message `-007` archived, then `archive-plan --plan-id PLAN-04` (last act)

## Follow-Ups

Routing applied under the `default` plan profile (`standards/plan-profiles/default.md`, **Handling leftovers**): no layer-3 defect above minor; no follow-up becomes a spec without the operator's word.

- PLAN-07 and PLAN-08 (multiple mode for tags): the Combobox announces nothing, the caller must; a duplicate in `values` throws in dev — **Watch** (epic.md).
- L3-4 (`personName` pseudonym fallback) — **recorded in this landing**; a candidate for a fix when a plan next touches `services.ts`; staged only on the operator's word.
- The post-merge sweep on `main` for `fe2d086` — **Watch**: run `/e2e-sweep-findings` when a run on `main` exists.
- The review-bot limits and the merged-head rule — **Watch** (epic.md).
- Lessons for the plan-marshall side — filed (`2026-12-11-07-001` to `-004`), routed by the `lessons` verb.
