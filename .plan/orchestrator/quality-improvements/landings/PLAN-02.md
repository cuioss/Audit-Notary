# Landing: PLAN-02 — Logic modules: locale formatting, save stamps, cross-tab state, deadlines, API errors and state idiom

epic: quality-improvements
plan: PLAN-02 (plan-marshall plan `plan-02-logic-modules`)
pr: #81, merged by the merge queue as `c64b46e` on 2026-12-03 (73 changed files, +1,399 / −236)
landing message: `inbox/plan-02-logic-modules-020.md` (kind `landing`; `landing-check`: `complete: false`, missing `effort`,
`unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`, `sonar_open_new_issues`)

> Read from the message, `git diff 9b57a17 c64b46e`, `gh pr view 81`, the provider (`runbook_lane review-gate`,
> `sonar_rest search` and `gate-status` for PR 81), and a read-only three-layer leaf (one per landing, level 3,
> 34 findings, 12 conformance rows). Not re-run by the orchestrator: any test, build or screenshot critique.
> The orchestrator re-read at `c64b46e` the points marked "re-read" below; the others are leads.

## Deliverable fidelity

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 Numbers, durations and lists in the locale; one sign-in verb pair | `formatList` on `Intl.ListFormat`, `Intl.NumberFormat` for sizes and counts, `periodWords` on `Intl.DurationFormat` with a fallback, English "Log in / Log out" pair | Done. UA-076 asked for a list conjunction; the unit list reads "1 year, 2 months" without "and" (a separator only). Hand-built glue is left in `documents/display.ts:65,78` (re-read), outside the four files UA-067 names |
| 2 Save stamps that say the day | `formatStamp` at all five sites | Done; midnight lags one clock tick (60 s) |
| 3 Theme and language across tabs and quick switches | `watchStoredTheme`, `watchStoredLocale` (`storage` event, cleanup in `+layout.svelte`), a request counter in `showLocale` | Done, with two defects (layer 3) |
| 4 Deadlines and date-time entry | `spanOf` floors the time left; `localInputStatus` reports a non-existent time; the zone is in the hint | Done, with two defects (layer 3) |
| 5 API body errors and state idiom | body read inside the `try`; `$state.raw` in two editors and in one of three answers of the wizard; `toSorted` / `toReversed` | Done in part: the wizard keeps `values` and `data` as deep `$state` (re-read `threats/wizard.svelte.ts:66-70`), so UA-121 is delivered for one answer of three there |
| Declined: UA-085 | not touched | As specified |

The request listed nine UA findings plus UA-115 (logic part) and UA-121; each traces to code and a test (layer 2).

## Three-layer analysis

Dispatched to one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`); it wrote nothing. The orchestrator
re-read the points marked "re-read" at `c64b46e`; the rest are recorded as leads.

**Layer 1 — specified: two real flaws.**
- "Each finding has a Vitest test that fails without its change" cannot be met for UA-121 and the logic part of UA-115:
  `$state.raw`, `$derived` and `toSorted` are behaviour-neutral for the inputs the spec names (lead; consistent with
  the lane's own admission that the red run was argued, not run). A criterion no step can observe should have been
  flagged at outline time (lesson `2026-12-03-07-013`).
- The UA-121 premise that the categories editor recomputed `dirty` with `JSON.stringify` is false on `main`: `unkept`
  was a key-wise getter and the configuration editor already used `jsonEqual` (lead).
- The five stamp sites exist as specified; the `storage` event is the right mechanism for the other-tab case and the
  request counter covers two quick switches in one tab (lead, confirms). The TypeScript `lib` setting was not readable
  (the SvelteKit-generated `tsconfig` is not in the tree): `not shown by reading`.

**Layer 2 — implemented: seven of seven deliverables trace; four gaps.**
- Done-when 3 (open Sonar findings at the head): **not met at merge.** The orchestrator read the provider on
  2026-12-03: gate `OK`, one open issue `AaI5EYImvFTT2OaWfPwv`, `typescript:S3776`, CRITICAL, `period.ts:81` (cognitive
  complexity 16 against 15). The lane dropped the Sonar step (message 013; lesson `2026-12-03-07-008`) and reported
  `sonar_open_new_issues=unknown`. Nobody selected it.
- The UA-121 tests (configuration and categories editors) and the UA-115 tests pass on the old code (leads; the
  `reports.test.ts` input is frozen, re-read the test, not the old code). `threats/wizard.test.ts:98` is the one test
  that fails without its change.
- Of the 73 files, 25 were declared and 48 were not; every one is explained (19 test files for the new required
  `formatString` locale argument, the review-fix tests, `lib/format.ts` which hosts `formatStamp` and `formatList`,
  `ImportView`, `PracticeSheet`, `ScopeSheet`, `+layout.svelte`, four `web-e2e` specs). The declared surface missed them
  because `.svelte` and test content is outside the architecture content search (Watch, lesson `…07-001`).
- The lane's CodeRabbit fixes (zero-unit display, `RangeError` fallback, the DST error reset, the stored-language read at
  listener time, the `$now` clock of the recipe draft, the `relocalise` test) are in the diff.
- Not shown by reading: the suite counts (3017 unit, 1005 e2e), the `Intl.DurationFormat` branch tests (run only
  `it.runIf`; the engines floor may lack the API), the rest of the message catalogues for another "log in" pair.

**Layer 3 — correct: no blocker or major; five minor defects, reported to the operator at once, none fixed inline.**

| # | Where | Trigger | Effect | Basis |
|---|---|---|---|---|
| 1 | `views/SettingsView.svelte:20` | theme chosen in another tab while Settings is open | `applyTheme` changes the document, the theme control keeps the old selection (`theme` is local `$state(readThemeChoice())`) | re-read |
| 2 | `i18n/index.ts:191` | a `storage` notification or a failed load | `showLocale` increments `latestLocaleRequest`, so it overtakes an in-flight local `setLocale`, which then neither shows nor stores its language and returns `false` | re-read (the increment); the listener path at `:239` is a lead |
| 3 | `forms/dateTime.ts:60` | the autumn overlap hour, a later-occurrence instant retyped and edited away and back | `new Date(y,m,d,h,…)` picks the earlier occurrence, so the value is stored one hour earlier with no hint | re-read |
| 4 | `incidents/model.ts:242` | less than a minute left, or exactly at the due instant | `Math.floor` gives count 0: "Due in 0 minutes" where the old code said 1; the docblock says "less than a minute left is no minute", so by design, but the wording is odd | re-read |
| 5 | `format.ts:139` and `web-e2e/tests/configuration.spec.js` | English list | the docblock example reads "Read, Edit and Approve" while `Intl.ListFormat` gives "Read, Edit, and Approve"; the e2e asserts the ambiguous "Read, Edit, and Approve and release". The Oxford comma is the owner's decision per the PR body | re-read (docblock) |

Also read as correct (leads): the client body read inside the `try` maps `TimeoutError` to `TIMEOUT` and any other throw
to `NETWORK` with no double read; `dirty` as `$derived` over the deep value and the raw baseline stays correct; `formatStamp`
compares local-zone getters with the zone `Intl.DateTimeFormat` defaults to.

Verdict line: layer 1 flawed (2), layer 2 gaps (4, one a Done-when not met), layer 3 minor (5).

## Targets

| Target | Result |
|---|---|
| Each finding has a Vitest test that fails without its change | **Not shown**: argued, not run (PR body says so); the leaf reads three of the new tests as passing on the old code |
| Quality gate passes | Reported green on `513fc78`; not re-run. Under a load of about 81 the pre-push gate saw four configuration-view tests time out at 15 s (1.4 to 2.2 s alone); the re-run was green and CI green on #81 |
| Open Sonar findings read at the head: 0 or operator-selected | **Not met**: one open CRITICAL (above), gate `OK` |
| No new dependency, no polyfill, PR ≤ 100 files | Met (`package.json` not in the diff; 73 files) |
| Every new text a key in both catalogues | Met in the lines read; the rest of the catalogue was not scanned |
| Design checklist and screenshot critique for `DateTimeField` | **Not done**; disclosed in the PR body. The zone hint repeats on every date-time field of a form (design rule: a sentence is said once on a screen) |

## Conformance

- **Scope.** 25 declared, 73 changed. Accepted by the operator at the pre-merge gate (finding `7c4d4a`, 19 test files outside
  the footprint); the third scope-creep warning of one plan (`08011b`, `2d10e6`, `7c4d4a`).
- **Review.** `review-gate` re-read on 2026-12-03: `unresolved_review_threads=0`, `review_body_findings_total=0`,
  `review_body_findings_handled=0` (the lane said `unknown`). CodeRabbit raised 15 findings over three rounds, all fixed in-run
  (the DST-gap state took four rounds). Both numbers are the current state of the pull request, read after the merge.
- **Surface delta.** `landing-check` reported `unmeasured` (declared and realized paths not supplied); computed here
  from the diff: 25 declared, 48 not declared.
- **Incomplete landing.** The third in this epic (PLAN-06, PLAN-08, PLAN-02): the review-gate step was not in the manifest.
  Folded into the existing Open Defect.

## Metrics

27,205,677 tokens (measured-plus-estimated, `totals_tokens_population: mixed`; the retrospective's earlier 5.17M was taken
before the 6-finalize row closed and is a lower bound), 305,322 s wall (84.8 h; the retrospective reports 72 h 29 min of
5-execute against 29 min 59 s worked), 7 of 7 deliverables, `claude-sonnet-5-5`, effort `unknown`. Not re-derived by
the orchestrator. 22 of 23 dispatch-boundary rows have no `step_id`; the 5-execute total is again the larger boundary sum
(2,022,187 against 678,289), the defect of lesson `2026-12-02-16-005`. The wait-region triage loop-back budget
read spent 3, granted 0.

## Routing

- 19 candidate-lesson messages, all `live`: 13 local lessons (`2026-12-03-07-001..013`):
  001+002+004 → phase-3-outline (enumerate callers and tests that pin changed wording); 003+005 → phase-5-execute
  (carry a scope-creep disposition forward, extend the footprint with review-fix tests); 006 → project lesson on the web-app
  tests (state matrix for UI derived from a parent value plus a local marker); 007+008+010 → plan-marshall (quote the
  invocation); 009 → build-npm (`node_modules` in a fresh worktree; npm builds resolved `in_process`); 011+012+019 →
  manage-logging (first failure line per notation); 019 (second half) → manage-status (loop-back budget spent 3
  against granted 0); 013 → manage-execution-manifest (Sonar step dropped; this landing corroborates it); 014 →
  manage-execution-manifest (no verify step for the e2e canonical); 015 → web-e2e (fixed ports); 016 → phase-6-finalize
  (finalize leaf in the main checkout); 017 → manage-metrics (`--step-id`; the 005 defect recurred); 018 → execute-task
  (an observed red run).
- Folded into staged specs: PLAN-03, 04 and 05 now carry a numeric Sonar read at the head and an observed red run
  (Done-when lint clean). PLAN-01 (launched) and PLAN-10 (running) are read by the orchestrator at their landing.
- Epic knowledge in `epic.md` Watches: the Sonar CRITICAL, the fixed e2e ports, the architecture data recurrence.

## Follow-ups (the operator's)

1. The Sonar CRITICAL at `period.ts:81` and the five layer-3 defects plus the layer-2 gaps (wizard `values` and `data` as
   deep state, the glue in `documents/display.ts`, tests that pass on the old code): one small fix-plan on the
   operator's word. The orchestrator stages none unasked.
2. The `DateTimeField` screenshot critique and the repeated zone hint (design rule), the owner's Oxford-comma decision.
3. PLAN-01 is already in finalize in another session; it rebases onto `c64b46e`.
