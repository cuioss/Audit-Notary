# Landing Analysis: PLAN-11 — A tooltip in the kit, and tooltips where the app hides information (the maturity seal first)

epic: ui-extensibility
workstream: WS-07
pr: #143 (https://github.com/cuioss/Audit-Notary/pull/143), merged as 07ad3f4 through the merge queue

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth. The
> inbox message (plan-11-tooltips-and-guidance-021) and the 20 candidate-lesson messages (001-020) were treated as leads.

## Deliverable Fidelity vs Spec

Verified against the PR read through the CI abstraction (`pr view`, `pr queue-state`), the merge-commit diff
`a6a841c..07ad3f4` (27 files) and the files at 07ad3f4.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 `Tooltip` in the kit | shipped-modified | `web-app/src/lib/components/Tooltip.svelte` (new), kit tests in `components.test.ts`; adds a `repeatsName` mode (no `aria-describedby`, `aria-hidden`) that the spec did not foresee, documented as an owner decision of 2026-12-11 in the design skill and AUN-WEB-10 |
| 2 The seal explains itself | shipped-as-specified | `web-app/src/lib/samm/figures.ts` (`practiceFigures`), used by the seal and the table in `AssessmentSheet.svelte` and `SammReleaseView`; `figures.test.ts`, `sheets.test.ts` (tip against table row for every practice of one fixture, en only); 12 new keys with identical sets in `messages_en/de.properties` |
| 3 The sweep and a sensible set | shipped-modified (partial) | tooltips on `IconButton`, `NavRail` (collapsed), `ScoreMeter`, `SeriesChart` points; visible sentence `due.summary.basis` in `DueView`; native `title` remains on `Avatar` and `GapStrip`; about 20 lens views not surveyed (named in the PR) |
| 4 Tests | shipped-modified | kit, figures and sheets tests present; the end-to-end check and the a11y rows run on `/samm/payments/2026-q4` and one lobe, not on `/samm/shop/2026-q4` as the spec names |
| 5 Documentation and design skill | shipped-as-specified | `.claude/skills/audit-notary-design/SKILL.md`, `doc/concepts/visual-design.adoc`, `doc/specification/web-app.adoc` (AUN-WEB-10), `web-app/README.adoc` |

Added unplanned: the table's target cell now also shows the due date of a dated target (`targetCell`; covered by
`sheets.test.ts`); the comparison lookup in the sheet went from index to id; blank-line noise in the Dialog bullets of
`web-app.adoc`.

## Three-Layer Analysis

- **Dispatch:** one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`), by reading the merge commit —
  reason: reading merged code is the depth the dispatch rule exists for, and this is the only landing in the drain. The leaf
  wrote nothing. The orchestrator re-read the cited points of `Tooltip.svelte` at 07ad3f4 (lines 215-226, 239-245, 294-296,
  354-355) before recording them; the other `checked` points are the leaf's reading and are recorded as such (their line
  numbers are approximate to ±3).
- **Verdict:** layer 1 findings (3 minor, 1 not shown); layer 2 findings (2 minor); layer 3 findings (1 major, 4 minor, 1 not shown by reading).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L1-1 | The spec says the tooltip text is the trigger's description; the landing adds `repeatsName` (no description, `aria-hidden`) | checked | refutes | design `SKILL.md`, AUN-WEB-10 |
| L1-2 | The spec never says what Escape does for a tooltip open inside a dialog; the landing swallows the first Escape (see L3-1) and the Done-when has no test for it | checked | refutes | `Tooltip.svelte:239-245` (re-read) |
| L1-3 | "Walk every lens" next to "sensible, not exhaustive" states no cut-off; about 20 views were left unsurveyed | not_shown_by_reading | none | PR sweep table not read |
| L1-4 | "Tests fail at 9a4ceb5" holds by construction (the files they import did not exist) | checked | confirms | `components.test.ts`, `figures.test.ts` |

**Layer 1 verdict:** findings — 3 minor, 1 not shown by reading.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `Tooltip.svelte` | `components.test.ts` | none | checked |
| 2 | `figures.ts`, `MaturitySeal.svelte`, `AssessmentSheet.svelte` | `figures.test.ts`, `sheets.test.ts` | none | checked |
| 3 | `IconButton`, `NavRail`, `ScoreMeter`, `SeriesChart`, `DueView` | `charts.test.ts`, `shell.test.ts`, `due.test.ts` | native `title` remains on `Avatar.svelte` (~36) and `GapStrip.svelte` (~49): the lane's "partly delivered" is borne out | checked |
| 4 | `samm.spec.js` (~28), `a11y-sweep.spec.js` (~495) | e2e | Done-when names `/samm/shop/2026-q4`; the e2e uses `/samm/payments/2026-q4` and one lobe, so "every lobe on hover and focus" rests on `sheets.test.ts` alone | checked |
| 5 | four documents | — | none | checked |

**Layer 2 verdict:** findings — 2 minor. `npm run lint`, `check`, `vitest --coverage` and the Sonar claim are not shown by reading.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `Tooltip.svelte:239-245` with `:294-296` (re-read) | A dialog whose initial focus is an `IconButton` (its close act): `onfocusin` sets `focusIn` for any focus with no `:focus-visible` test (the followFocus holder has one, `:152`), so the tooltip opens on programmatic or mouse focus | The capture-phase Escape handler cancels the key, so the dialog needs two Escapes; only one e2e test (`configuration.spec.js`) was adapted; other suites that press Escape with an IconButton focused are exposed. Whether they break is not shown by reading | major |
| L3-2 | `Tooltip.svelte:294-296` | A mouse click or a tap on an `IconButton` | The tooltip stays open until blur | minor |
| L3-3 | `Tooltip.svelte:225, 204` (re-read) | The tooltip closes before `tick()` resolves | `place` still sets `placement` while hidden; the next show starts from a stale placement | minor |
| L3-4 | `Tooltip.svelte:354-355` (re-read) | — | `overflow-block` is not Baseline widely available; the `overflow-y: auto` before it already does the job and is pinned by a test, so the extra declaration only breaks the design skill's rule | minor |
| L3-5 | `MaturitySeal.svelte:~230` | Destroy while the linger timer runs | `lingerTimer` is not cleared (`SeriesChart` clears its timer in an `$effect`); the callback only sets local state, so harmless but inconsistent | minor |
| L3-6 | `Tooltip.svelte:252` | — | Every instance registers three window listeners, one a scroll capture; scales with the rows. No leak: the cleanups pair up | minor |

**Layer 3 not shown by reading:** L3-7: layout at 390 px after wrapping `IconButton`, `ScoreMeter` and the collapsed rail
entries in `.tooltip-trigger` (inline-flex), and the "Series, : value" text for a chart point with no tick label; only a
run shows them.

**Layer 3 verdict:** findings — 1 major, 5 minor; 1 not shown by reading. No blocker.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | no dependency, no positioning library | conforms | no package change; `placeTooltip` uses `getBoundingClientRect` |
| AGENTS.md | at most 100 files per PR | conforms | 27 files |
| AGENTS.md / spec | every text a catalogue key in both languages | conforms | 12 new keys in both files |
| design `SKILL.md` | Baseline widely available CSS only | deviates | `overflow-block` (L3-4) |
| design `SKILL.md` / WCAG 2.5.3 | accessible name contains the visible label; the tooltip is never the only name | conforms | lobe keeps its `aria-label`; the tip is `aria-describedby` |
| WCAG 2.1 SC 1.4.13 | hoverable, dismissible, persistent | conforms | tooltip is a DOM child of the trigger wrapper; Escape dismisses and keeps the focus; hub and chart tips are pointer-only, backed by visible text or a table |
| design `SKILL.md` | no native `title` in a change | deviates | `Avatar`, `GapStrip` (known follow-up, not added by this change) |
| design `SKILL.md` | visible text wins where it fits | conforms | `due.summary.basis` |

## Minors kept here (no deliverable)

Per the epic's plan profile `default` ("Minors and infos stay in the landing record and are not separately chased").

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1, L1-2, L1-3 | minor | spec, `Tooltip.svelte:239-245` |
| L2 (e2e path; `Avatar`/`GapStrip`) | minor | `samm.spec.js:~28`, `a11y-sweep.spec.js:~495`, `Avatar.svelte:~36`, `GapStrip.svelte:~49` |
| L3-2 | minor | `Tooltip.svelte:294-296` |
| L3-3 | minor | `Tooltip.svelte:225` |
| L3-4 | minor | `Tooltip.svelte:354-355` |
| L3-5 | minor | `MaturitySeal.svelte:~230` |
| L3-6 | minor | `Tooltip.svelte:252` |
| unplanned: `web-app.adoc` blank lines near 233-243 | info | `doc/specification/web-app.adoc` |

## Metrics and Anomalies

- Tokens: 23,088,845 in the landing facts, over six phases (`totals_tokens_population: mixed`). The retrospective (messages 017-019) reported 5.9M as a floor before 6-finalize closed, against a 2.5M multi-module-feature anchor; 53% of that floor sat in 6-finalize.
- Duration: 114,308 s wall clock (about 31.75 h elapsed, including waits); the retrospective measured 3 h 1 min worked time against a 180 min anchor.
- Anomalies: three CodeRabbit review rounds, each looping back into 5-execute (TASK-10..16) and re-running the push, CI and review cycle; four loop-backs from 6-finalize. Two automatic-review firings ended `result_bearing_wait_backgrounded` after the host's ~180 s foreground limit (already tracked by lesson 2026-12-06-19-010). The dispatch-boundary record has no rows for the loop-back executes and the failed firings (tracked by 2026-12-06-22-009 and 2026-12-11-17-006).

## Routing and Merge Behavior

- Review: CodeRabbit, three rounds, 10 findings fixed in the run (messages 004-013). Re-read at the provider by `runbook_lane review-gate --pr-number 143` at this analysis: `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`, `reason: all_handled`. The landing carried all three as `unknown`, so there is nothing to compare: the landing recorded no claim, and the re-read is the first figure. `review_body_findings_handled` is not re-verified (the progress file was not read). One of the fixed findings (f77c57) was a review-body finding rather than an inline one, yet the provider now reports a body-finding total of 0; the figure describes the current state of the review and is read as such, not as a difference.
- CI/merge: merged as 07ad3f4 through the merge queue (`pr queue-state`: `pr_state: merged`, newest `merge_group` run 48993857168 concluded `success`), after CodeRabbit reviewed the merged head ea90b58 (landing message). No rebase conflict reported.
- Sonar: the landing says `n/a` (`sonar-roundtrip` was not in the plan's manifest); not re-read here.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-11 --status shipped`
- [x] row `pr` stamped — `orchestrator queue --set-row PLAN-11 --field pr --value 143`
- [x] row `landing` stamped — `orchestrator queue --set-row PLAN-11 --field landing --value landings/PLAN-11.md`
- [x] row `plan_marshall_plan_id` already `plan-11-tooltips-and-guidance`
- [x] epic.md narrative reconciled (queue annotations, defects, watches)
- [x] resume anchor updated in `resume_anchor.md`
- [x] `queue-view.md` regenerated

Landing completeness: `inbox landing-check` returned `complete: false`, missing `effort`, `unresolved_review_threads`,
`review_body_findings_total`, `review_body_findings_handled` (recurrence of the landing producer gap; lesson
2026-12-11-12-001).

## Follow-Ups

Routed under the plan profile `default` (`standards/plan-profiles/default.md`, Handling leftovers): no follow-up became a spec, none is staged without the operator's word.

- L3-1 (major): reported to the operator in this turn; a fix-plan spec only on the operator's word. Likely scope: `Tooltip.svelte` gating own focus on `:focus-visible`, plus the Escape contract for a tooltip in a dialog; PLAN-12 (keyboard shortcuts) touches `Dialog.svelte`, `Button.svelte` and `CommandPalette.svelte` and is held by the operator, so the fix may belong in its spec.
- The unsurveyed lens views, and the native `title` on `Avatar` and `GapStrip` (the PR named them as follow-ups): a Watch.
- The seal-versus-table coverage on `/samm/shop/2026-q4` and the German tooltip text in `sheets.test.ts`: a Watch.
- The 20 candidate lessons: 17 consolidated or recorded as recurrences, 3 promoted (see the decision log).
