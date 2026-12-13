# Landing Analysis: PLAN-11 — Residue collector: the open findings the landed kit and logic plans left

epic: quality-improvements
plan: PLAN-11 (plan-marshall plan `plan-11-residue-collector`)
pr: #101 `b8ab9f1` (merged through the merge queue 2026-12-05 21:43), 82 files (+2,313, -317), about 2,630 changed lines
landing message: `inbox/plan-11-residue-collector-018.md` (kind `landing`; `landing-check`: `complete: false`, missing `effort`,
`unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`, `sonar_open_new_issues`)

> Read from the message, `git diff 743346d b8ab9f1` (743346d is the ledger landing before it), `gh pr view 101`, the provider
> (`runbook_lane review-gate --pr-number 101`, `sonar_rest gate-status`, the SonarQube MCP) and a read-only three-layer leaf
> (one landing, level 3, 40 findings, 8 conformance rows). The spec was handed to the leaf as a COPY outside `.plan/`
> (`PLAN-11-spec.md` in the session scratchpad), because the leaf may not open a `.plan/` path; the repository was read through
> `git show` on the object database. Not re-run by the orchestrator: any test, build, e2e run or screenshot critique.
> Re-read by the orchestrator at `b8ab9f1`: the points marked "re-read"; the others are the leaf's leads.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|---|---|---|
| 1 Announcer says what it accepted; `conflict` is spoken | shipped-as-specified | `announcer.svelte.ts:62-64,96-101,130-149`, `SaveState.svelte:28`; tests `shell.test.ts:456-500` |
| 2 `focusAfter` tries the fallback | shipped-as-specified | `focus.ts:24-27`, `focus.test.ts:48-80` |
| 3 `periodWords` under the limit | shipped-as-specified | `period.ts:79,103,129`; S3776 CLOSED on `main` (SonarQube MCP, re-read) |
| 4 Logic-module residue | **partly**: the date-time overlap hour is met for a held value, not for "edited away and back" through a committed edit | `dateTime.ts:79-82` with `DateTimeField.svelte:95` (re-read); `plainValue` gained an unspecified quoting sentence (`display.ts:83-112`, `documents.value.quoted`) |
| 5 Tests and lint rules | shipped-as-specified, UA-120 incomplete by the plan's own account | `components.test.ts:404,419,476-491` (nine refs in `KNOWN_STATE_REFS`, re-read); `.stylelintrc.json:3,22-25,42-47`; `stylelint.test.ts:100-160` |
| 6 Collected Issues | **mixed**: most entries fixed; moved out: PLAN-03 a and h, PLAN-04 a, i, j, k (to the kit-API sweep, now PLAN-12); not found: PLAN-05 c and g, PLAN-04 d (UA-059), the cleanup block's a; declined: PLAN-05 h | table in Layer 2 |

## Three-Layer Analysis

Dispatched to one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`); it wrote nothing. The orchestrator re-read the points marked "re-read".

### Layer 1 — Specified

Verdict: major (3), minor (3), info (2).

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---|---|---|---|---|
| L1-1 | The spec contradicts itself on the wizard state: Collected Issues cleanup (a) says use `$state.raw` where an answer is replaced whole; the paragraph "Not collected, on purpose" says `values` and `data` are edited in place. The code replaces both whole on every write; the premise "edited in place" is false (re-read: six writes, all `this.values = …` or `this.data = …`, no `bind:` onto either) | checked | refutes | `wizard.svelte.ts:244,245,296,300,317,327` |
| L1-2 | Done-when "`npm run lint` rejects each ban in its self-test" cannot hold as worded: lint is eslint + stylelint + the text-literal self-test; the stylelint self-tests are Vitest, run by `npm test` (re-read) | checked | refutes | `package.json:17,22` |
| L1-3 | The sequencing premise "after PLAN-03 and PLAN-04 removed the `:global` reach-ins" is false: 83 `:global(` lines in 24 view files at `743346d` and at `b8ab9f1`, 49 of them `:global(.btn` (re-read, both commits) | checked | refutes | `git grep -F ':global(' …/views` |
| L1-4 | Done-when 1 ("every fixed finding has a test that fails without it") conflicts with deliverable 4's "or say argued" and with UA-026, which PLAN-01 had already fixed, so its scan can never be red | checked | refutes | spec l.70-72, 99; `Dialog.svelte:117-119` |
| L1-5 | Done-whens on provider state (the two Sonar keys closed, Sonar open count 0, the CodeRabbit threads of #82, #87 and #98 answered, "red run observed once", the PR body) are not repository facts | not_shown_by_reading | none | spec l.103-111 |
| L1-6 | The Expected Surface over-declares nine files the diff did not touch: `Dialog.svelte`, `Button.svelte`, `Link.svelte`, `Notice.svelte`, `GridTable.svelte`, `SchemaField.svelte`, `base.css`, `helpers/a11y.js`, `a11y-sweep.spec.js` (re-read: `git diff` empty for all nine) | checked | refutes | spec l.264-316 |
| L1-7 | The `--bottom-bar-height` hypothesis (labelled unverifiable) is settled in part by reading: `.bottom-bar` is `display: none` outside 767 px and `barHeight.ts:33-35` removes the property at height 0, so the old fallback applied beside the rail; the pixel effect is not shown | checked | confirms | `BottomBar.svelte:69-71` |

### Layer 2 — Implemented

Verdict: all five deliverables trace to code and a test; the gaps are in the collected entries. Landing claims corroborated: 82 files (`git diff --stat`), nine `bind:this` refs kept as state (re-read), `.trend__value` 15 px to `var(--text-base)` 14 px and the 11 px tick to `--text-2xs`, the UA-012 test importing an internal SvelteKit function behind `@ts-expect-error`, the retry guard of `ReleaseFlow` as a `SvelteSet` of addresses (re-read). Not shown by reading: "10 deliverables, 25 tasks" (plan records).

| Entry | Result | Where |
|---|---|---|
| D1 announcer drop, `announce('')`, S7755, `conflict` | fixed | `announcer.svelte.ts:62-64,96-101,130-149`; `SaveState.svelte:28`; `shell.test.ts:456-500` |
| D2 `focusAfter` | fixed | `focus.ts:24-27`; `focus.test.ts:48-80` |
| D3 `periodWords` | fixed | `period.ts:79,103,129` |
| D4 `SettingsView` theme, `showLocale`, under a minute, `formatList` docblock, UA-121/115 tests | fixed (reports test argued) | `SettingsView.svelte:26`; `i18n/index.ts:178-232`; `model.ts:289-294`; `format.ts:139`; `editor.test.ts:91`, `categories/editor.test.ts:78`, `reports.test.ts:32` |
| D4 date-time overlap hour | **partly** | `dateTime.ts:79-82`; `DateTimeField.svelte:95`; the "away and back" test passes a stale fixed `held` (`dateTime.test.ts:42-50`) |
| D4 `plainValue` glue | fixed, plus an unspecified quoting feature | `display.ts:83-112`; en `:467`, de `:466` |
| D5 UA-026, UA-119, UA-120; stylelint bans; `TrendLine`; bottom-bar fallback; stylelint widening; outline guard | done; UA-120 keeps nine known refs; UA-026 scan is a regression guard only | `components.test.ts:404,419,476-491`; `.stylelintrc.json`; `tokens.css:111` |
| PLAN-10 a, b, c | fixed | `doc/development/README.adoc:628,670,674`; `rest-api.adoc:7892,7923` |
| PLAN-05 a, b, d, e, f | fixed | `FieldFrame.svelte:36-43`; `threat-model-wizard.spec.js:653-698`; `wizard.svelte.ts:294`; `table.test.ts:18,151`; `web-app.adoc:311-318` |
| PLAN-05 c (Toggle never gets a `focusout` in Safari) | **not found**: `SchemaField.svelte` unchanged, no limit named in the specification, not listed as declined | `SchemaField.svelte:233` |
| PLAN-05 g (reports e2e "Response has been disposed") | **not shown**: only `patchRead` was narrowed | `samm.js:190-232` |
| PLAN-05 h | declined (landing only, no repository trace) | — |
| PLAN-03 b (UA-012), c, e, f, g | fixed (UA-012 re-read: `data-sveltekit-reset="false"` and `isPlainClick`, the test asserts the focus) | `ConfigurationHistory.svelte:208-211`; `RevisionPicker.svelte:129-141`; `NotFoundView.svelte` |
| PLAN-03 d | fixed, weak: `expectTarget` plus `click({ trial: true })` (re-read), no longer trivially true; whether a fixed bar covers the act is not shown without a run | `mobile.spec.js:558-566` |
| PLAN-03 a, h | moved out (the kit-API sweep, PLAN-12) | `Button.svelte` unchanged |
| PLAN-04 b, c, e, f, g | fixed | `mobile.spec.js:725-757`; `reports.spec.js:347-361`; `ScopeSheet.svelte:111-165`; `TargetsEditor.svelte:98-118`; `ThreatTable.svelte:208,284`; `SinceList.svelte:37` |
| PLAN-04 d | **partly**: UA-004 and UA-037 tests added, the UA-001 tag corrected; UA-059 "asserts only the secondary Save" not addressed | `sheets.test.ts`, `completion.test.ts` |
| PLAN-04 h | partly (the wizard timing e2e added); "Next stays enabled for an untouched invalid field" needs a run | `views/threats/wizard.test.ts:447` |
| PLAN-04 a, i, j, k | moved out (PLAN-12 and PLAN-13): 24 `join(', ')` and 6 `join('; ')` non-test sites remain | `SammTrendView.svelte:144,146,337` |
| Cleanup a (wizard `values` and `data`) | **not found**: neither fixed nor declined in code; the decline sits only in the spec paragraph whose premise is false (L1-1) | `wizard.svelte.ts:69,71` |
| Cleanup b (integration-lane sentences) | fixed (re-read) | `integration-tests/README.adoc:8-9`; `doc/development/README.adoc:199-203` |
| Cleanup c (red sweep) | moved out to `/e2e-sweep-findings`; `a11y.js` and `a11y-sweep.spec.js` unchanged (re-read) | — |

Files outside the declared Expected Surface (all explained by a Collected Issues entry): `routes/[...path]/+page.svelte` (PLAN-03 f), `doc/concepts/visual-design.adoc`, `documents.spec.js`, `threat-models.spec.js`, `threat-model-wizard.spec.js`, `barHeight.ts` and `barHeight.test.ts`. Additions with no spec line behind them: the quoting sentence in `plainValue`, the 15 px `TrendLine` change, the back link of `IncidentSheet` keeping the stage (`IncidentSheet.svelte:523`).

### Layer 3 — Correct

Verdict: no blocker, no major defect; minors below. The announcer, `showLocale`, the overlap logic for a held value, `focusAfter`, the `periodWords` split and the retry guard were traced on the orders the leaf could construct and found correct.

| Defect | File:line | Triggering input | Effect | Severity |
|---|---|---|---|---|
| L3-1 | `dateTime.ts:79`, `DateTimeField.svelte:95` (re-read) | autumn overlap hour: type 02:30 (later occurrence), then 02:45, then 02:30 again | each valid entry is committed, so the held value is no longer the later instant; 02:30 reads as the earlier occurrence and is stored one hour earlier, with no hint | minor |
| L3-2 | `announcer.svelte.ts:96` (re-read) | `announce('')` | empties the region and drops other producers' waiting text; the docblock says so ("drops what is still waiting for it"), so the leaf's "against the docblock" is a tension between two sentences, not a defect; no production caller passes an empty text | info |
| L3-3 | `ReleaseFlow.svelte:285` (re-read) | `onreload()` that rejects | `try/finally` without `catch`: the rejection escapes `void retry()` as an unhandled rejection; the callers catch internally, so latent | minor |
| L3-4 | `TargetsEditor.svelte:115` (re-read) | a practice id containing `"` or `\` | the attribute selector throws a `SyntaxError` inside the effect; practice ids are model identifiers, so latent | minor |
| L3-5 | `display.ts:105` | a section member value containing `, ` | still reads as two members; only array entries got the boundary guard | minor |
| L3-6 | `samm.js:224` | a real fetch failure whose message contains "Test ended" or a Playwright phrase | still swallowed, narrower than before | minor |
| not shown | `RevisionPicker.svelte:135`, `ScopeSheet.svelte:111`, `mobile.spec.js:563`, `tokens.css:111`, stylelint pass | order of re-key against `goto` resolving; two scopes sharing a `modelVersion`; a fixed bar covering the act; the pixel effect of `scroll-padding`; `npm run lint` | not shown by reading | — |

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|---|---|---|---|
| AGENTS.md, CLAUDE.md | no dependency, `.github/project.yml` untouched | conforms | no `package.json`, lockfile, `pom.xml` or `.github` path in the diff |
| CLAUDE.md | every new text a catalogue key in both languages | conforms | `documents.value.quoted` en `:467` / de `:466`; `incidents.clock.left-under-minute` en `:1380` / de `:1379` |
| CLAUDE.md | no sentence glue in code | conforms | `formatList` and catalogue sentences; the remaining `join` sites are the moved-out PLAN-04 i |
| AGENTS.md | login and session belong to Token Sheriff | conforms | no change under `security/` or the auth code |
| AGENTS.md | no PR above 100 files | conforms | 82 files |
| AGENTS.md | JSDoc on every public function | conforms | new functions carry it |
| CLAUDE.md | look or interaction changes go through `/audit-notary-design`, with the screenshot critique | not_shown_by_reading | a spoken `conflict`, the under-a-minute sentence, the announced `FieldFrame` error, `NotFoundView` on `EmptyState` and the 14 px `TrendLine` need the critique; PLAN-13 owes it |
| CLAUDE.md | canonical build and test commands; quality gate and e2e pass | not_shown_by_reading | no run |

## Minors kept here (no deliverable)

L3-3, L3-4, L3-5, L3-6 and the PLAN-05 c, PLAN-05 g and PLAN-04 d entries are kept in `epic.md` as one Watch, "PLAN-11 residue" (profile: below the severity that earns a deliverable). L3-1 belongs there as well, as the one minor with a reachable input.

## Metrics and Anomalies

27,344,167 tokens (the whole-run figure with cache reads; the retrospective's 4.4 M is the dispatched work of five of six phases), 44,745 s wall (12.4 h), `claude-sonnet-5-5`, effort `unknown` (never stamped). Review: three CodeRabbit follow-up rounds (the whole loop-back ceiling, 3 of 3), 14 pr-comment findings handled, a fourth at the merge barrier (the walkthrough edited in place at an unchanged HEAD, found at the barrier and cleared by a hand-run triage); Sourcery refused the PR as too large (150,000-character cap against 2,630 changed lines). Not run locally: the full e2e suite (CI runs it), WebKit and Firefox (the Playwright config has no such projects). Tests argued, not seen red: TASK-2, TASK-4, the `DateTimeField` and reports tests, the e2e assertions, and all but the first planted case of the TypeScript-assertion guard.

## Routing and Merge Behavior

- Merged through the merge queue; `review-gate` re-read 2026-12-05 after the merge: 0 unresolved threads, 0 review-body findings, `merge_allowed: true`. The lane's own store held ONE review-body finding (47b242) `deferred_until_commit` that the provider does not list: the same disagreement as on #98 (lesson `2026-12-05-22-001`, recurrence).
- Sonar: 0 open issues on the pull request (SonarQube MCP); the gate on `main` reads `OK`; the two issues of this epic (S7755 `announcer.svelte.ts:46`, S3776 `period.ts:81`) read CLOSED. About 124 other issues are OPEN on `main`, 122 created in November (before this epic's first merge) and two in the `web-mock` tests: none is this epic's.
- Still open at the provider and the operator's: the #82 thread (1 unresolved) and the review-body findings of #87 and #98 (`body_findings_undisposed`), re-read after the merge. PLAN-11's Done-when asked for them; the plan could not post.
- 16 candidate-lesson messages (`-002` to `-017`): 11 promoted to new local lessons (`2026-12-05-22-002` to `-012`, excluding `-001`), four folded as recurrence notes on `2026-12-04-07-002`, `2026-12-04-07-005`, `2026-12-04-13-001` and `2026-12-05-11-007`, one folded into PLAN-12 as a size constraint (message `-005`: the binding PR size is changed lines, not files). `-001` (finding) was archived earlier. Message `-018` carries a ninth incomplete landing: recurrence note on lesson `2026-12-05-22-001`.
- Squash message: the repository default `PR_BODY` put the CodeRabbit release-notes block into the commit (fourth landing, #93, #94, #98, #101); the repository setting is the operator's.

## Reconciliation Actions

- Queue row `PLAN-11`: `running` to `shipped`, stamped `pr` 101, `landing` `landings/PLAN-11.md`, `plan_marshall_plan_id` `plan-11-residue-collector`.
- `epic.md`: a Decisions entry for the landing; the two Sonar Watches, the Weakened-assertions Watch, the PLAN-01/PLAN-02 residue Watch and the PLAN-06 documentation Watch retired to `history.md` on the positive accounts above; one new Watch "PLAN-11 residue"; the spec contradiction (L1-1) goes to handle-open item 8.
- PLAN-12 (staged): the changed-lines constraint added (message `-005`), surface unchanged (`corpus surfaces`: 43 entries, declarative).
- PLAN-12 is NOT emitted: the operator runs `/e2e-sweep-findings` first (the red `E2E Sweeps` on `main`; `a11y.js` and `a11y-sweep.spec.js` are unchanged by PLAN-11).

## Follow-Ups

1. The operator: `/e2e-sweep-findings` (running in another session), then the default-target CI dispatch (`gh workflow run e2e-sweeps.yml -f target=default`), then PLAN-12 may be emitted.
2. The operator: reply to the #82 thread and dispose the review-body findings of #87 and #98 at the provider; UA-069 (the key `documents.revision.back` still exists at `messages_en.properties:490`; the landing says the notice's link stays, the leaf says the `RevisionPicker` link is gone: not reconciled); the repository's squash-commit-message default.
3. Handle-open item 8 (the wizard's `$state`): the leaf's reading says `values` and `data` could be `$state.raw` without a behaviour change; the spec's decline rests on a false premise.
4. PLAN-13 owes the critique over everything this landing changed that a browser shows (the 14 px trend value, the spoken `conflict`, `NotFoundView`, the announced field error).
