# History

## PLAN-01 and PLAN-04 — the PR-size watch (retired 2026-12-05)

- The PR-size rule (≤ 100 files) for PLAN-01 and PLAN-04 — re-check each landing's file count. [decided 2026-11-29:
  stands until the landings of PLAN-01 and PLAN-04 — see Decisions, handle-open watches] [2026-12-03: PLAN-01 changed
  156 unique files and shipped as four stacked PRs (78, 72, 39, 18), three of them by hand outside finalize, which ships one
  PR per plan branch; one merged with an unresolved thread and an open Sonar issue. PLAN-03 and PLAN-04 now state the PR
  grouping at outline and carry the duties of a hand-shipped slice. Re-check PLAN-04's count at its landing.] [RETIRED 2026-12-05 on a positive account: PLAN-01 shipped as #82, #84, #86, #87 (78, 72, 39, 18 files), PLAN-04 as #96 and #98 (4 and 63), re-read with `gh pr view`; PLAN-03 60, PLAN-05 15, PLAN-10 7; PLAN-11 carries the cap as a Standing Constraint — Decisions 2026-12-05 (cleanup and handle-open)]

## PLAN-01 to PLAN-05, PLAN-10 — the CodeRabbit rate-limit watch (retired 2026-12-05)

- CodeRabbit, the required reviewer of a plan-marshall merge, was often rate-limited or skipping in the bootstrap
  (report of 2026-11-30) — check at the landings of PLAN-01 and PLAN-02 whether it held either merge up. [2026-12-03:
  CodeRabbit reviewed #81 (three rounds) and #82, #84, #86, #87; PLAN-01's note: a bot with a one-review-per-hour allowance
  reviews the new head an hour after a review-fix commit (lesson `2026-12-03-15-004`). Neither merge was held up beyond that;
  retire after PLAN-03 and PLAN-04. 2026-12-03, PLAN-10: it DID hold a merge up. CodeRabbit's account-scoped quota notice kept #85
  waiting about five hours (four armed waits, the same notice for every window after the second, 57 percent of the plan's tokens
  in 6-finalize), until the operator closed #85 and opened #88 on the same head; the quota did not reset, and the findings of #85
  came back as foreign unanswered findings at the barrier (lessons `2026-12-03-17-002`, `-003`, `-004`). PLAN-05, 03 and 04 are
  exposed to the same account quota; keep this Watch until they land. 2026-12-04, PLAN-05 (#93, beside PLAN-03): no quota stop; CodeRabbit reviewed with no actionable comment, but its
  in-place edited summary reopened a triaged finding twice at the barrier and the plan's own status comment was ingested as a finding (lessons `2026-12-04-07-002`, `-003`).] [RETIRED 2026-12-05 on a positive account: no quota stop after PLAN-10; `gh api pulls/N/reviews` lists CodeRabbit reviews on #93, on #94 (`4dd6aaf`, `18d9def`, and an in-thread reply on the final head `6f8ef5c` at 13:37, merged 13:43; the PLAN-03 landing's "never reviewed the final head" was wrong and is corrected) and on #98 (`8aac15a`, `988b22a`, `d339842`) — Decisions 2026-12-05 (cleanup and handle-open)]

## PLAN-06 — Done-when 3, the integration lane runs no upstream tests (retired 2026-12-05)

- PLAN-06 landing (2026-11-30): Done-when 3 (the integration lane runs no upstream tests, Vitest, lint or type check)
  is shown only by the first merge-queue run of `integration-tests / test` after #73, since pull requests no longer run
  the lane. Read it in the merge-queue run of the next pull request and record it here; closes when recorded. [RETIRED 2026-12-05 on a positive account: the merge-queue run 47512150433 of #98 ran `verify -Pintegration-tests -pl integration-tests -am -Dskip.surefire=true -Dskip.npm.test=true -Dskip.lint=true -Dskip.typecheck=true`, its only npm step is `npm run build`, no Vitest, lint or type check ran, and its 27 failsafe tests passed (success) — Decisions 2026-12-05 (cleanup and handle-open)]

## PLAN-08 — the first E2E Sweeps run on main (retired 2026-12-05)

- E2E Sweeps first run on `main` (2026-12-01, run 46702737918 on `5c35a99`, sweeps target): not finished when PLAN-08 was
  reconciled. CLOSED 2026-12-01: the run ended `completed/success` (the job fails on a finding, so the sweeps are clean on `5c35a99`); `sweep-result.json` itself not read by the orchestrator. Later findings go through `/e2e-sweep-findings`. [RETIRED 2026-12-05 on a positive account: run 46702737918 `completed/success` at `5c35a99` (re-read with `gh run view`). The LATER runs are red: see Open Defects, the red sweep — Decisions 2026-12-05 (cleanup and handle-open)]

## Local e2e runs — the failures under load (retired 2026-12-05)

- Local e2e runs (2026-11-30): two runs had 4 and 9 failures at 55 % and 75 % progress and took 5 to 14 s for tests that
  take 3 s, while both daemon slots and the machine were shared. PLAN-08 took no idle baseline (the operator
  dropped the serial run); in its 4-shard local run 3 non-sweep tests failed and sweep tests took 6 to 33 s each;
  PLAN-09 deliverable 3 decides load or race; PLAN-01 and PLAN-02 re-run the suite after PLAN-08 and record their failures.
  [2026-12-02: decided by PLAN-09 — `samm.spec.js:98` and `incidents.spec.js:1355` were races, fixed; `documents.spec.js:762`
  passed 5 of 5 alone, load. Two of five sharded e2e runs were made and neither finished cleanly at a load of about 40:
  PLAN-01 and PLAN-02 record theirs. 2026-12-03, PLAN-02 (#81): the final sharded run passed 1005; earlier local runs used
  a deviating command and ports 5373/7620; four sweep tests (three a11y, one theme) failed once under load and passed
  alone (13/13); PLAN-01 still records its own.] [RETIRED 2026-12-05 on a positive account (handle-open, the orchestrator; its three asks are answered): (1) PLAN-09's load-or-race question is decided for all three failures, re-read at `landings/PLAN-09.md:21,44-46` (`samm.spec.js:98` and `incidents.spec.js:1355` were races, fixed at the cause and 5 of 5 after; `documents.spec.js:762` passed 5 of 5 alone: load); (2) PLAN-01 recorded its run, re-read at `landings/PLAN-01.md:46,75` (1018 of 1020 sharded e2e before a helper hardening, no second full run); (3) PLAN-02 recorded its run (the final sharded run passed 1005, four sweep tests failed once under load and passed alone, 13 of 13; the counts are the lane's, not re-run, `landings/PLAN-02.md:57`). The remaining concern, the default e2e target's stability, is now the CI baseline dispatched after PLAN-11 and the sweep fix (see 'Playwright in CI').]

## PR #78 — merged without a bot review (retired 2026-12-05)

- PR #78 merged without a bot review (2,281 changed lines; Sourcery's cap is 150,000 characters, CodeRabbit was off by the
  operator's label). The operator's ruling stands; for later large e2e or infrastructure PRs of this epic, split below
  the cap or state the `skip-bot-review` exception in the spec so the barrier needs no override. Re-check at the next
  landing.
> ↪ Archived to history.md § "Local e2e runs — the failures under load (retired 2026-12-05)" — PLAN-09 decided load or race, PLAN-01 and PLAN-02 recorded their runs; the stability question moves to the CI baseline run [RETIRED 2026-12-05 on a positive account (handle-open, the orchestrator, confidence 91): the rule it set, split a later large e2e or infrastructure PR or state the `skip-bot-review` exception, was not needed. The later PRs larger than #78 (2,281 changed lines) are #94 (3,130 lines, 60 files) and #98 (2,999 lines, 63 files; read with `gh pr list --state merged`): each got CodeRabbit's review, which is the required reviewer, and the barrier needed no override (`review-gate` read `merge_allowed: true` on #94; on #98 it read one undisposed review-body finding, which is tracked under 'Unanswered review items', not a missing review). Sourcery refused #94 for its size; that is the cap the entry named and it did not stop the merge. PLAN-11 is one pull request of 77 files and PLAN-12 groups its work below 100 files; CodeRabbit is the reviewer for both.]

## PLAN-06 — `-T 1C` and the 15 s timeout (retired 2026-12-05)

- PLAN-06 landing (2026-11-30): `-T 1C` (`.mvn/maven.config`) applies to every build, the quality gate included, and
  `testTimeout: 15_000` has a 1.76× margin over the slowest test, which the README measures at a 1.7× slowdown under
  load. Not shown by reading; watch for a flaky Vitest timeout (`editors.test.ts`, 200 rows) or a race in a parallel
  `-Ppre-commit` run at the next landings of PLAN-01 and PLAN-02; retire after both are clean. [2026-12-01: the timeout
  OBSERVED — six runs of PLAN-08, 13 files, 16 to 44 s against 15 s; 2026-12-02: PLAN-09 landed (#79), failures under
  load 12 → 1 (the rights test of `configuration.test.ts`, a residual); 2026-12-03: PLAN-02's pre-push gate saw 4
  configuration-view tests time out at 15 s at a load of about 81 (1.4 to 2.2 s alone), the re-run was green and CI was
  green on #81; 2026-12-03, PLAN-10 landed (#88): five full runs at a load of 12.6 to 17.6, none timed out, the slowest test at most
  2,260 ms, the rights test at most 1,646 ms; NOT shown at a load of 40 or more (the base's own run at 85 to 97 had met the 5 s
  line at 4,848 ms, so the Done-when did not separate base from head); retire after PLAN-05 changes the form kit and the suite is
  read at a load of 40 or more once. 2026-12-04, PLAN-05 changed the form kit (#93): the rights tests 437 and 1,354 ms and the slowest test 1,809 ms at a load of 12.7 to 17.5;
  still not read at 40 or more]
  [the keep marker 'open_item — not read at a load of 40 or more' is dropped with the relocation]

[RETIRED 2026-12-05 by the operator's word at handle-open item 4g (proposal 1, confidence 75): the question 'does the suite hold at a load of 40 or more' stays UNANSWERED, and this entry says so; it is no longer a standing task. Its trigger moves to item 3a's: a Vitest test that times out or runs above 7.5 s in a CI run or at a load of 40 or more stages the `forms/` plan then. The default-target CI dispatch (item 4a) adds a read on CI's own load.]

## The mock's recorded requests — masking beyond `password` (retired 2026-12-05)

- The mock's recorded requests: whether query values and other credential members should be masked is an owner
  question recorded in no file (the current behaviour is, at `web-mock/README.adoc:501`). Needs one line among the
  open questions — a repository doc edit, so by the next plan that touches `web-mock/` or by hand, not by the
  orchestrator.

[RETIRED 2026-12-05 by the operator's word at handle-open item 6 (proposal 1, confidence 65): answered NO. The documented rule (`web-mock/README.adoc:500-503`: no credential under another member name or in a query string) is the contract. Re-read at `743346d`: `MockEngine.java:774` masks `password` and `j_password` at any depth; the client sends no other credential (`client.ts:4`, AUN-AUTH-1: the session is a cookie, the anti-CSRF token is a header that `/mock/acts` does not record; `csrfToken` at `types.ts:24` is a response field); the scenario passwords are fixtures. REOPEN TRIGGER: a request that sends a credential under another member name or in a query string; its author adds the member to `CREDENTIAL_FIELDS` and the README sentence.]

## Incomplete landings — the landing-check keys left unknown (retired 2026-12-05)

- Incomplete landing `plan-06-build-pipeline-duration-011.md` (`landing-check`: `complete: false`): the required keys
  `unresolved_review_threads`, `review_body_findings_total` and `review_body_findings_handled` were `unknown` — no
  finalize step records them as facts (the lane says so itself). The landing was reconciled as far as it goes; the
  analysis re-read the three numbers from the provider (0 threads, 4 body findings, `handled` not re-verified — see
  `landings/PLAN-06.md`, Routing). The producer fix is a plan-marshall matter (finalize steps recording the review
  counts), not this epic's. Recurred in `quality-improvements-plan-08-e2e-duration-014.md` (2026-12-01, same three keys
  `unknown`; merged without a bot review, so there was nothing to count): folded here, not a second entry. Recurred a
  third time in `plan-02-logic-modules-020.md` (2026-12-03: `unresolved_review_threads`, `review_body_findings_total`,
  `review_body_findings_handled`, `sonar_open_new_issues` and `effort` all `unknown`; the manifest carried no
  `review-gate` and no Sonar step). The orchestrator re-read the numbers from the provider: 0 threads, 0 body findings,
  Sonar one open CRITICAL (see Watches). Folded here, not a fourth entry. Recurred a fourth time in
  `quality-improvements-plan-01-shared-kit-010.md` (2026-12-03: `effort`, `review_body_findings_total`,
  `review_body_findings_handled`, `sonar_open_new_issues` `unknown`; the counts describe PR #87 only): folded here too.
  An eighth time in `plan-04-views-samm-incidents-threats-011.md` (2026-12-05: `effort`, `unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`, `sonar_open_new_issues` `unknown`; no `review-gate` and no Sonar step in the manifest; the provider read 0 threads, ONE undisposed review-body finding and 0 Sonar issues on #98): folded here too. A seventh time in `plan-03-views-documents-directory-004.md` (2026-12-04: `effort`, `review_body_findings_total`, `review_body_findings_handled` `unknown`, `sonar_open_new_issues` `n/a`; no `review-gate` and no Sonar step in the manifest; the provider read 0 threads, 0 body findings, Sonar 0 on #94): folded here too. A sixth time in `plan-05-validation-timing-018.md` (2026-12-04: the same three keys `unknown`; `sonar_open_new_issues=0` was read through the SonarQube MCP by the plan, not by a finalize step; the provider read 0 threads, 0 body findings, Sonar 0 on #93): folded here too. A fifth time in `plan-10-rights-test-under-load-010.md` (2026-12-03: the same four keys `unknown`, the manifest had no Sonar
  step; the provider read 0 threads, 0 body findings and 0 Sonar issues on #88): folded here too. Eight landings in this epic
  carried the gap; the producer fix (finalize recording the review and Sonar counts) is a plan-marshall matter, not this epic's.
  [the keep marker 'open_item — the producer fix … is plan-marshall's and not made' is dropped with the relocation]

[RETIRED 2026-12-05 by the operator's word at handle-open item 7 (proposal 1, confidence 70): the producer fix is plan-marshall's, not this epic's, so the defect leaves the ledger as a local lesson `2026-12-05-22-001` (component `plan-marshall:phase-6-finalize`, filed with `--allow-foreign-store`, body written) that the `lessons` verb routes to plan-marshall. The epic keeps the workaround: each `landings/PLAN-NN.md` records the manual provider read.]

## Sonar — PLAN-01's S7755 on the announcer (retired 2026-12-05)

- Sonar (2026-12-03, PLAN-01): #82 merged with one open MINOR, `AaI7Bt_H4ZwFvnaUeQS1` (`typescript:S7755`,
  `web-app/src/lib/shell/announcer.svelte.ts:46`, `scopes[scopes.length - 1]`; `.at(-1)` needs a fallback to type-check);
  #84, #86 and #87 read 0. With the PLAN-02 CRITICAL (`period.ts:81`) two open issues sit on `main` from this epic. [carried 2026-12-05: `AaI7ExQsKlemeWcGpcLH` (S7755, `announcer.svelte.ts:46`) is OPEN on `main` in the SonarQube MCP; PLAN-11 deliverable 1 — Decisions 2026-12-05 (cleanup and handle-open)]
  [the keep marker is dropped with the relocation]

[RETIRED 2026-12-05 on a positive account, analyze of PLAN-11 (the orchestrator, confidence 92): S7755 `AaI7ExQsKlemeWcGpcLH` (`announcer.svelte.ts:46`) reads CLOSED on `main` in the SonarQube MCP, re-read 2026-12-05 after PLAN-11 (#101); the leaf read `.at(-1)` with the root-scope fallback at `announcer.svelte.ts:62-64` and the pull request reads 0 open issues.]

## Sonar — PLAN-02's S3776 on `periodWords` (retired 2026-12-05)

- Sonar (2026-12-03, PLAN-02): PR #81 merged with the quality gate `OK` and one OPEN issue, `AaI5EYImvFTT2OaWfPwv`
  (`typescript:S3776`, CRITICAL code smell, `web-app/src/lib/configuration/period.ts:81`, cognitive complexity 16 against
  15), which the plan's Done-when 3 did not allow without the operator's selection; the lane had dropped the Sonar step
  (lesson `2026-12-03-07-008`). Decision for the operator: a small fix-plan or fold into a later plan that touches
  `configuration/period.ts`. The staged PLAN-03, 04 and 05 now require a numeric Sonar read at the head. PLAN-01 (parked,
  already launched) and PLAN-10 (running) are checked by the orchestrator at their landing. [2026-12-03: PLAN-10's #88 reads 0 open
  issues and gate OK; the lane had no Sonar step. 2026-12-04: PLAN-05's #93 reads 0 open (its two S5906 issues are CLOSED; `sonar_rest search` lists closed
  issues too, lesson `2026-12-04-07-010`). The two issues of this epic on `main` are OPEN in the SonarQube MCP under the branch keys `AaI6pP6BE5yn-6K6l1GE` (S3776, `period.ts:81`,
  CRITICAL) and `AaI7ExQsKlemeWcGpcLH` (S7755, `announcer.svelte.ts:46`, MINOR); both are PLAN-11's. `main` also carries about fifty older open issues from before the epic (Java
  test-class assertion counts, nested ternaries, S6551, S5906 in `views/categories/editor.test.ts:507`): not this epic's.] [carried 2026-12-05: `AaI6pP6BE5yn-6K6l1GE` (S3776, `period.ts:81`) is OPEN on `main` in the SonarQube MCP; PLAN-11 deliverable 3 — Decisions 2026-12-05 (cleanup and handle-open)]
  [the keep marker is dropped with the relocation]

[RETIRED 2026-12-05 on a positive account, analyze of PLAN-11 (the orchestrator, confidence 92): S3776 `AaI6pP6BE5yn-6K6l1GE` (`period.ts:81`) reads CLOSED on `main` in the SonarQube MCP, re-read 2026-12-05 after PLAN-11 (#101); `periodWords` is split into `parsePeriod`, `durationWords` and `periodWords` (`period.ts:79,103,129`). The gate on `main` reads OK. About 124 other issues are OPEN on `main`, 122 created in November and two in the `web-mock` tests: none is this epic's.]

## PLAN-01 and PLAN-02 residue (retired 2026-12-05)

- PLAN-01 and PLAN-02 residue (2026-12-03): announcer drops text written into a closing dialog and `announce('')` leaves
  pending text; `SaveState` never speaks `conflict`; `focusAfter` and `RowEditor.firstField` can pick an unfocusable element;
  UA-026, UA-119, UA-120 have no test; most stylelint bans have no self-test and the disable-reason rule is convention; a
  stale `TrendLine` disable reason; the PLAN-02 list in `landings/PLAN-02.md`. [2026-12-03: `firstField` is PLAN-05
  deliverable 2; everything else is collected in PLAN-11 (staged), which also takes the open findings of the next landings.] [carried 2026-12-05: PLAN-11 deliverables 1 to 5 and the Collected Issues; one miss found and folded (the wizard's deep `$state`, `threats/wizard.svelte.ts:66,69`) — Decisions 2026-12-05 (cleanup and handle-open)]
  [Corrected 2026-12-05 (handle-open item 7, re-read: `queue/PLAN-11.json` status `running`): PLAN-11 has started; it is RUNNING.]
  [the keep marker is dropped with the relocation]

[RETIRED 2026-12-05 on a positive account, analyze of PLAN-11 (the orchestrator, confidence 92): PLAN-11 (#101) landed: the leaf traced every listed point to code and a test (announcer, `SaveState` `conflict`, `focusAfter`, UA-026/119/120 guards, stylelint bans, `TrendLine`); the one partial item, UA-120 (nine `bind:this` refs kept as state in `KNOWN_STATE_REFS`, `components.test.ts:476-491`, re-read), and the minors found are in the Watch 'PLAN-11 residue'.]

## Weakened assertions (retired 2026-12-05)

- Weakened assertions (2026-12-02, PLAN-09): a plan that makes tests cheaper replaced role queries by text or raw
  counts and lost the accessible-name and visibility checks; only the review bot caught it (lesson `2026-12-02-16-002`).
  For PLAN-03 and PLAN-04, which rewrite view tests, the spec of each should carry "keep visibility and accessible name"
  as a check. Re-check at their landings. [carried 2026-12-05: hit by PLAN-03 and PLAN-04; PLAN-11 makes one pass (PLAN-03 point d, PLAN-04 point b) — Decisions 2026-12-05 (cleanup and handle-open)]
  [the keep marker is dropped with the relocation]

[RETIRED 2026-12-05 on a positive account, analyze of PLAN-11 (the orchestrator, confidence 92): PLAN-11 (#101) made the one pass over the weakened e2e assertions: `mobile.spec.js:558-566` is now `expectTarget` plus `click({ trial: true })` (re-read; no longer trivially true), PLAN-04 b fixed at `mobile.spec.js:725-757`, `reports.spec.js:347-361` restored. What is left (UA-059 asserts only the secondary Save; whether a fixed bar covers the act) is in the Watch 'PLAN-11 residue'.]

## PLAN-06 — the stale lane statements in two READMEs (retired 2026-12-05)

- PLAN-06 landing (2026-11-30): `integration-tests/README.adoc:8-9` still says CI runs the lane "on pull requests", and
  the Targets table of `doc/development/README.adoc:156-170` has no head column and one stale sentence (`:167-169`).
  Both are repository doc edits — by the next plan that touches `integration-tests/` or `doc/development/`, or by hand. [carried 2026-12-05: still stale at `main` (`integration-tests/README.adoc:9`, `doc/development/README.adoc:200-202`; the workflow triggers `merge_group`, `push` and `workflow_dispatch`); folded into PLAN-11 — Decisions 2026-12-05 (cleanup and handle-open)]

[RETIRED 2026-12-05 on a positive account, analyze of PLAN-11 (the orchestrator, confidence 92): PLAN-11 (#101) fixed both: `integration-tests/README.adoc:8-9` now says the lane runs in the merge queue, on a push to `main` and on a manual dispatch, not on pull requests; `doc/development/README.adoc:199-203` says the native integration tests run in the merge queue and on `main` (both re-read at `b8ab9f1`).]

## PLAN-04 landing note — PR size met, weakened assertions, the undisposed finding on #98 (retired 2026-12-05)

- PLAN-04 (2026-12-05): the PR-size watch is met (63 and 4 files; PLAN-01 was 156 in four PRs, PLAN-03 60) and is retired. The weakened-assertions watch hit a second time (PLAN-03 `mobile.spec.js:560-562`, PLAN-04
  `mobile.spec.js:739,806` and `sheets.test.ts:233`, assertions on elements that no longer exist): PLAN-11 makes one pass. CodeRabbit left one review-body finding undisposed on #98 although the lane reported it answered (as #87):
  the provider and the lane count it differently. The squash message carries the PR body and the bot summary (second landing).
  [Corrected 2026-12-05 (handle-open item 7, re-read: `queue/PLAN-11.json` status `running`): PLAN-11 has started; it is RUNNING.]
  [the keep marker is dropped with the relocation]

[RETIRED 2026-12-05 on a positive account, analyze of PLAN-11 (the orchestrator, confidence 92): The PR-size point was retired earlier; the weakened-assertions point was carried by PLAN-11, which landed (see 'Weakened assertions (retired 2026-12-05)'). The undisposed CodeRabbit review-body finding on #98 is tracked under 'Unanswered review items'; the squash message that carries the bot block (now four landings: #93, #94, #98, #101) is the operator's repository setting, listed in the landing report's follow-ups.]

## Red `E2E Sweeps` on `main` since 2026-12-03 (retired 2026-12-06)

- Red `E2E Sweeps` on `main` (read 2026-12-05, `gh run list --workflow e2e-sweeps.yml --branch main`): every completed run since `bb31b9f` (2026-12-03) is `failure` — `bb31b9f`, `2a8f132`, `fe6a168`, `81909e5`, `dde328c`, `0edcd5f`; the run on `df79aec` was still running. In the four runs read (`fe6a168` to `0edcd5f`) the same two tests
  fail each time (`web-e2e/tests/a11y-sweep.spec.js:146`, "the keyboard": `categories at /categories (workshop)` and `catalogs at /catalogs (workshop)`; `helpers/a11y.js:312` "controls the Tab key does not reach", 14 stops, the shell controls from "Skip to content" to "Sign out" missed),
  1,232 pass. It predates PLAN-05, 03 and 04 (red at `fe6a168` already, and the tests of `bb31b9f` and `2a8f132` were not read), so the cause lies in PLAN-09, PLAN-01, PLAN-02 or PLAN-10, which landed after the last green run (`5c35a99`, 2026-12-01); not bisected. The release runbook
  requires a clean sweep result, so no release can be made. The handler is the project skill `/e2e-sweep-findings`; the orchestrator runs no builds and fixes nothing. [open 2026-12-05: the operator decides who takes it — Decisions 2026-12-05]
  [Decided 2026-12-05 (operator, handle-open item 1): run `/e2e-sweep-findings` AFTER PLAN-11 merges and BEFORE PLAN-12 is emitted; PLAN-11's surface holds `a11y-sweep.spec.js` and `helpers/a11y.js`, so one writer at a time.]
  [carried 2026-12-05: PLAN-11 merged as #101 and left `helpers/a11y.js` and `a11y-sweep.spec.js` unchanged (re-read); the operator started `/e2e-sweep-findings` in a separate session]
  [keep: open_item — owner: the operator, who runs `/e2e-sweep-findings` once PLAN-11 has merged; the latest sweep on `main` after PLAN-11 shows what is left]

[RETIRED 2026-12-06, confidence 95, claims re-read this run at the provider: the run `47580915560` of `E2E Sweeps` on `713ba5a6` (event push, 2026-12-05 23:10 UTC) is `completed`/`success`, and `origin/main` is still `713ba5a`, so no web commit is uncovered; the three runs before it (`b8ab9f1`, `df79aec`, `0edcd5f`) are `failure`. The fix is PR #104 `713ba5a` (6 files: `focus.ts`, `TriagePage.svelte`, `templates.test.ts`, `CatalogsView.svelte`, `DocumentsView.svelte`, `visual-design.adoc`): `TriagePage.svelte` takes a mark (`takeOpeningByPage`) for an object the page opens by itself and then skips the move of focus to the heading, so the Tab key starts at the skip link again on a fresh `/categories` and `/catalogs` (read in the diff). The cause was never bisected here; the operator's session reports it as the lens that opens its first object, and the diff bears that out. NOT read by the orchestrator: `sweep-result.json` (the operator's session reports 1234 tests passed, no failure, flaky or skip) and the two review comments on #104 (the session reports both answered and resolved). The release gate 'a clean sweep result' now holds on `713ba5a`; the default target has still run in no CI dispatch (item 4a), and #102 is still open.]

## Full end-to-end baseline (retired 2026-12-06)

- Full end-to-end baseline (from the bootstrap report, 2026-11-30): the full e2e suite was never run end to end on
  #62's final head (2 of 2123 failed — a load timeout and a browser crash that left 111 phone tests unrun). `main`
  carries that code unchanged, so one full run on `main` before PLAN-01 or PLAN-02 lands is the baseline their
  landings compare against. The operator's run (the orchestrator runs no builds): the `e2e` canonical command of
  `CLAUDE.md`. Closes when the run is recorded here.
  [Re-scoped 2026-12-05 (handle-open item 4a): the comparison it was for (before PLAN-01 and PLAN-02 land) is gone, both landed. The baseline is now the CI run of the default target dispatched after PLAN-11 and the sweep fix (see 'Playwright in CI'); it closes when that run is recorded here.]
  [keep: open_item — closes when the dispatched default-target run is recorded]
  [Retired 2026-12-06: the run is recorded. `E2E Sweeps` run 47640014364, `workflow_dispatch` with `target=default`, on `fad2563`: job `e2e (default)` success in 19 min 10 s (10:44:04 to 11:03:14 UTC). One run: the flake rate was not read, so it is a baseline of duration and a pass, not of stability. The cadence question stays open under 'Playwright in CI'.]

## Unanswered review items (retired 2026-12-06)

- Unanswered review items (2026-12-03, PLAN-01): #82 merged with one unresolved CodeRabbit thread
  (`web-app/src/lib/components/Dialog.svelte:80`, "accepted announcements can be lost when a dialog closes during the
  pause", Functional Correctness) and #87's `review-gate` reads `merge_allowed: false`, `body_findings_undisposed`
  (`coderabbit/additional-1`). The orchestrator does not post to a pull request: the reply and the resolution are the
  operator's. The leaf reads the thread's mechanism as real but deliberate and tested (`shell.test.ts:388-425`, not
  re-read). [carried 2026-12-05: re-read at the provider, #82 has 1 unresolved thread and #87 and #98 read `body_findings_undisposed` (`coderabbit/additional-1`); the replies are the operator's (the orchestrator posts nothing) and PLAN-11's Done-when asks for all three — Decisions 2026-12-05 (cleanup and handle-open)]
  [carried 2026-12-05 after PLAN-11 (#101): re-read at the provider, #82 has 1 unresolved thread, #87 and #98 read `body_findings_undisposed`; PLAN-11 could not post, the replies stay the operator's]
  [keep: open_item — the replies at the provider are owed by the operator]
  [Retired 2026-12-06, on the operator's word to take the replies over: the #82 thread (CodeRabbit comment 4781798987 on `Dialog.svelte:80`, reply 4816352628) was answered and RESOLVED: #101 (`b8ab9f1`) added `written` and `READ_WINDOW_MS`, so `leaveAnnouncementScope` says again, in the scope beneath, what was written into the closing scope within the window, and `shell.test.ts` covers the pending and the already-written case (re-read `announcer.svelte.ts:56-153`). #87 and #98 had 0 unresolved threads; their review-body findings were disposed by one comment each (`#87` issuecomment-7455992586: `visual-design.adoc:191-193` not valid, the paragraph names `.stylelintrc.json` as the sole holder; `#98` issuecomment-7455992822: `ThreatTable.svelte:521` fixed on `main`, `:526-527` filter by `STRIDE_CATEGORIES` before the slugs). Re-read after posting: `runbook_lane review-gate` for #87 and #98 STILL answers `merge_allowed: false`, `body_findings_undisposed` (`coderabbit/additional-1`), because a review-body finding is disposed through the lane's `--disposition` argument, not by a comment at the provider; with `--disposition "coderabbit additional additional-1 — {reason}"` both answer `merge_allowed: true`, `all_handled`. Both PRs are merged, so the gate decides nothing for them; the comments are the provider-side record.]

## Local e2e ports (retired 2026-12-06)

- Local e2e ports (2026-12-03, PLAN-02 message 015): the mock and dev servers of a local e2e run use fixed ports, so a
  plan's e2e could not run beside the operator's dev server or another plan's worktree (5-execute wall 72 h 29 min against
  30 min worked). Until a plan gives every local run free ports (lesson `2026-12-03-07-010`), `next` does not pair two
  plans that both run the e2e target. Staging the port isolation is the operator's call.
  [Corrected 2026-12-05 (handle-open item 3b, re-read on `main` `743346d`): "fixed ports" is out of date since the sharded runner (#78). The base ports are set per run through `-Daudit-notary.e2e.webPort` and
  `-Daudit-notary.e2e.mockPort` or the env vars `AUDIT_NOTARY_WEB_PORT` and `AUDIT_NOTARY_MOCK_PORT` (`web-e2e/pom.xml:27,28,61,62,199-214`, `playwright.config.js:74,75`, `tests/helpers/ports.js:25,28`), each shard takes
  the base plus its index, and `web-e2e/README.adoc:548-549` says to give every concurrent run its own bases. What is NOT there: an automatic choice of free ports or a per-worktree offset, so a run that sets nothing uses 5173 and 7420.]
  [Decided 2026-12-05 (operator, handle-open item 3b: "add it to #12"): the automatic per-worktree port choice is deliverable 5 of PLAN-12 (staged, not emitted).]
  [keep: open_item — carried by PLAN-12 deliverable 5; open until it lands]

[Retired 2026-12-06 by the landing of PLAN-12 (#112, `8c9e8d2`, `landings/PLAN-12.md`): deliverable 5 is shipped as specified with a 10-shard ceiling the spec had not named. `web-e2e/tests/helpers/ports.js` derives an offset 10 x (1 + FNV-1a-32(path) mod 100) on both default bases in a linked worktree (not in CI, not in the main checkout), an explicit base always wins for its own base, a port above 65535 is refused with its name, and `PORTS_ASSIGNED` is true for a derived offset; `web-e2e/unit/ports.test.js` pins the cases; the README states the rule, the 10-shard limit and the 1-in-100 slot collision (documented, not silent). The statement of this Watch that `next` does not pair two plans that both run the e2e target is lifted for plans that run in linked worktrees. Not run by the orchestrator: a real two-worktree run.]
