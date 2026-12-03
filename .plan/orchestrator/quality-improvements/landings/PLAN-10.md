# Landing: PLAN-10 — The rights test that still times out under load

epic: quality-improvements
plan: PLAN-10 (plan-marshall plan `plan-10-rights-test-under-load`)
pr: #88 `fe6a168`, 7 files (+184, -43), merged by the merge queue. The lane's `pr=#85` is the CLOSED first pull request: #85
was closed after CodeRabbit's account-scoped quota did not reset and replaced by #88 on the same head branch
landing message: `inbox/plan-10-rights-test-under-load-010.md` (kind `landing`; `landing-check`: `complete: false`, missing
`unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`, `sonar_open_new_issues`)

> Read from the message, `git diff ad960b1 fe6a168` (ad960b1 is the commit before the squash), `gh pr view 88`, the provider
> (`runbook_lane review-gate --pr-number 88`, `sonar_rest search` and `gate-status` for #85 and #88), and a read-only three-layer
> leaf (one per landing, level 3, 16 findings, 6 conformance rows). Not re-run by the orchestrator: any test, build or e2e run.
> Re-read by the orchestrator at `fe6a168`: the points marked "re-read"; the others are leads.

## Deliverable fidelity

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 Find where the time goes | `doc/development/README.adoc` § *The rights test and the threat-sheet test*: a before table (CI and three local runs), an eight-row split of the rights test (load 27.5, local) and an alternating before/after on the same terms | Partly. The split has no row for the two `waitFor` of `dialogNamed` or the save's re-validation; the factor between CI (about 1 s) and the local machine is not explained (the text says the sets "do not compare like for like"); none of the three hypotheses (fake timers with `shouldAdvanceTime`, the row editor validating the nested table, the workers beside `-T 1C`) is confirmed or refuted in the documents (re-read: no `shouldAdvanceTime` hit; the `-T 1C` hits are the older build section) |
| 2 Remove the cost | tests only: `rowField` (a label query inside the holder of the field, `data-pointer`), `addToListAct` (inside the editor's own acts, asserts `toHaveAccessibleName` and `toBeVisible`), one lookup of *Rights*, and the cached act and state lines in `sheet.test.ts`. `vite.config.ts` changed a comment only | Done as a test-side change; the component and runner hypotheses were not tried, the operator scoped `forms/` out, and a `ConfigurationView.svelte` change was tried and dropped for no gain |
| 3 Keep what PLAN-09 learned | each replaced query keeps its accessible name and visibility; the leaf compared them one by one and found nothing weakened (one marginal narrowing: `toBeVisible` does not look at an `aria-hidden` ancestor, which the role query refused) | Done |
| 4 Say what is now true | the figures in `doc/development/README.adoc`, `web-app/README.adoc`, the code comment; the two sentences "about 20 minutes" in `doc/concepts/web-app.adoc` and `doc/specification/rest-api.adoc` now say the sweep is its own target | Done; `git grep -n "20 minutes" doc/` at `fe6a168` finds nothing (re-read) |

`deliverables_total=3` in the landing facts, four in the spec: the lane counted three (lead; the message does not say which two were merged).

## Three-layer analysis

Dispatched to one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`); it wrote nothing.

**Layer 1 — specified: major.** The Done-when does not separate the base from the head. The documents' own pre-change local full run at a
load of 97.6 (85.2 during) has the rights test at 4,848 ms, 2,963 passed and none timed out, and the slowest test at 5,360 ms: that
run already meets "under 5 s", "no test timed out" and "no test above 7.5 s". The spec said the base "fails" them, from one run at a load
of about 41 that timed out at 26.0 s (re-read, `doc/development/README.adoc` rows 588-596 of the diff). "Loaded" and "a load of 40 or more" are
not defined: the doc uses the first `uptime` figure, a one-minute figure at the start of the run (minor). The checkable items
(`testTimeout` 15,000, the test count, nothing skipped) are checkable by reading.

**Layer 2 — implemented: tests and documents trace; the investigation is partial.**
- Met, stated in the documents: the rights test at most 1,646 ms, the threat-sheet test at most 1,875 ms, the slowest test at most 2,260 ms,
  2,963 passed in five of five runs, none timed out — at a load of 12.6 to 17.6 from other projects (local, not CI). `testTimeout: 15_000`
  at `web-app/vite.config.ts:132` (re-read; the spec said `:131`), no `it()` added or removed, nothing skipped, retried or `todo`.
- Not met, stated: the rights test under 5 s at a load of 40 or more (no run at that load after the change; the last figure under such a load
  is the one before it). Not met and NOT stated in the "Not met" list: five consecutive runs at the load the base failed at (they ran at 12.6 to
  17.6, a lighter machine than the 30 to 50 of the baseline); the documents say it in the sentence "the two sets do not compare like for like".
- The documents promise "the per-test figures after the change from CI are read from the run of the pull request" and record none (re-read,
  `doc/development/README.adoc`, after the five-run table): an unfilled promise.
- The part table adds to 3,297 ms; its total row says 3,299 (re-read; 2 ms, no explanation).
- The remaining cost is the form kit: opening and saving the configuration form is 46 % of the rights test at a load of 27.5, and "making them cheaper
  needs a change of the form kit" (`SchemaForm`, about 75 to 80 % of a warm open). The operator scoped `forms/` out.
- The owner's question in `rest-api.adoc` (German-light pass, phone pass) is kept; it is not reworded to say it "now concerns the sweep target" (the
  sentence before it says the sweep is its own target).
- Not shown by reading: the pull-request body's list of replaced queries, the alone-run of the configuration-editor e2e tests (none was required: no
  component changed).

**Layer 3 — correct: no defect.** No vacuous assertion: `rowField` and `addToListAct` throw when the holder or the acts are missing, and the test ends on the
body sent (13 rights, the last `auditors` / `samm-assessments` / `read`). The cached `act` and `state` lines in `sheet.test.ts` cannot pass vacuously (a
detached node would fail the first expectation); that the nodes are stable at every state is shown only by the passing runs (`not_shown_by_reading`). The
fake-timer setup is untouched by the diff.

Verdict line: layer 1 major (1) and minor (1), layer 2 gaps (the investigation, the loaded-run criterion, one unfilled CI promise, an arithmetic residual), layer 3 clean.

## Targets

| Target | Result |
|---|---|
| Rights test under 5 s at a load of 40 or more, or the figure and the part that cannot be removed | **Not shown at 40 or more**; the figure at 12.6 to 17.6 and the part (the form kit, 46 %) are recorded |
| Five consecutive full runs on a loaded machine without `Test timed out` | Five runs, none timed out, at a load of 12.6 to 17.6: met only under the weaker reading of "loaded" |
| No test above 7.5 s in a full run | Met: at most 2,260 ms |
| `testTimeout` 15,000, test count not lower than 2,963, nothing skipped | Met (2,963 in the five runs) |
| The documents name the same figures, and say what is not met | Met for the figures; "Not met" misses the load of the five runs |
| The two "20 minutes" sentences corrected | Met |
| Open Sonar findings at the head: 0 or operator-selected | **0 on #88** and gate `OK` (re-read at the provider, `sonar_rest search` and `gate-status`); #85 reads 0 too; the lane reported `unknown` (no Sonar step in the manifest) |
| Every review comment answered | Met on #88: `review-gate` reads 0 threads, 0 review-body findings, `merge_allowed: true`, `all_handled` |

## Conformance

- **Scope.** Seven files changed, all in the declared surface (the spec's HYPOTHESIS entries `forms/*`, `ConfigurationView.svelte` and `vite.config.ts` were
  not needed beyond a comment in the last); no dependency, `.github/project.yml` untouched.
- **Review.** #88: CodeRabbit (required) reviewed head `332960e` with no actionable comments; Sourcery (optional) refused on its hard quota. Then a rebase and a
  force-push at branch-cleanup (operator decision) and a loop-back to re-run the head-dependent steps on `e4f6f41`.
- **The cost of the review gate.** #85 sat behind an account-scoped CodeRabbit quota notice for about five hours (four armed waits of 28 min and 5400 s); the same
  notice stood for every window after the second; 6-finalize used 57 percent of the plan's tokens (lessons `2026-12-03-17-003`, `-004`, `-002`).
- **Incomplete landing.** The fifth in this epic (PLAN-06, PLAN-08, PLAN-02, PLAN-01, PLAN-10): folded into the Open Defect.

## Metrics

20,523,738 tokens, 86,056 s wall (23.9 h), three of three deliverables by the lane's count, `claude-sonnet-5-5`, effort `medium`. The retrospective's 5.08 M
counts only the five phases it could measure. Not re-derived by the orchestrator.

## Routing

- 9 candidate-lesson messages, all `live`: 5 new local lessons (`2026-12-03-17-001..005`): 001 → `…17-001` phase-3-outline (a measurement-only deliverable
  gets a non-mutating profile); 006 → `…17-002` automatic-review (settle the findings of a closed PR before the first pass on its replacement); 007 →
  `…17-003` automatic-review (a review wait stays under the foreground Bash limit); 008 → `…17-004` automatic-review (no blind re-arm on an unchanged
  quota notice); 009 → `…17-005` plan-marshall (map `escalate_ask` and a rate-window await to the right dispatch cause).
- Folded into an existing lesson: 005 and the three script-failure clusters 002 to 004 → a recurrence note in `2026-12-03-07-004` (the notation of
  `post_responses` is stated correctly in both skills, so it is a usage recurrence, not a documentation defect; the clusters name no verb or flag to quote).
- Residue → PLAN-11's Collected Issues (see the Decisions entry); PLAN-05 gets one Done-when for the form-kit cost.

## Follow-ups (the operator's)

1. The form-kit cost of the rights test (opening and saving the configuration form, 46 %): a change of `forms/` that the operator scoped out of PLAN-10; PLAN-05
   changes the same kit, so its Done-when now reads the two test figures back. A dedicated plan is the operator's call.
2. The documents' open points (an unfilled CI promise, a 2 ms residual, the missing line in "Not met") are collected in PLAN-11.
3. Nothing is open on #88 at the provider.
