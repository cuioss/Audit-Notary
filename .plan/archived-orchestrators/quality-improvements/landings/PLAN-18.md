# Landing Analysis: PLAN-18 — A Vitest test that runs longer than 7.5 s shows in the CI log

epic: quality-improvements
workstream: WS-01
pr: #116 (https://github.com/cuioss/Audit-Notary/pull/116)

> Landing record for PLAN-18, shipped 2026-12-07 as #116 (`adc70ff3c0fde4f6f327747a7e9b478874dac48f`, squash through the merge queue, 2 files, +29/-8: `web-app/vite.config.ts` +6, `doc/development/README.adoc` +31/-8 as git counts them). Written by the `analyze` inbox scan from `rb-18-vitest-slow-tests-001.md`. Lane: `runbook` (plan `rb-18-vitest-slow-tests`, plugin and executor `0.1.2248`; `model`, `effort` and `total_tokens` are `unknown`). The message's claims are leads; the facts below were read at `adc70ff` and at the provider.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. `slowTestThreshold` at 7,500 ms in the one config | shipped-as-specified | `web-app/vite.config.ts:133-138`: the option sits in the `test` block after `testTimeout: 15_000` (line 132), with a comment that carries the sentence the spec asked for and a Vitest source link. No `reporters` entry; `web-app/package.json:17-19` `test` and `test:ci` still `vitest run`. The diff touches no test and no source file. The throwaway 8 s test and the real-suite pass (138 files, 3,500 tests, no per-test line) are the plan's own runs and were not re-run. |
| 2. One sentence on the page saying where to read a slow test | shipped-modified | The spec says "one sentence" and also "the page agrees with the config and the log line". `doc/development/README.adoc` changed by five hunks (about +31/-8 lines): the new paragraph at `:418-426`, the rewritten baseline paragraph at `:437-440`, the re-measure advice at `:527-534`, a JSON-reporter caveat, and `:626-627`. Each is explained by "agrees": the page said "the config does not set it", "Re-measure ... lines of its log" and "Vitest prints one time per test", all false once the config sets 7,500. One sentence could not satisfy "agrees", so the spec's constraints allowed the diff only by reading "agrees" over "one sentence" (layer 1). |

## Three-Layer Analysis

One read-only leaf read the landing by reading only; the orchestrator re-read the points marked `re-read` at `013b5e7` and `adc70ff`. The leaf returned 16 findings (0 blocker, 1 major, 3 minor, 12 info; 3 of the info not shown by reading) and 9 conformance rows.

- **Dispatch:** one read-only leaf per landing — reason: a config option and a documentation page read against five reporter claims.
- **Verdict:** layer 1 findings (1 major, 1 minor); layer 2 clean on trace, with two claims not shown by reading; layer 3 findings (2 minor).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec's Objective says the CI log shows "no per-test duration" so the 7.5 s clause is not visible. The base page already says the default reporter printed every test above the 300 ms default in the CI logs of run `46702738076` and that the shortest time printed is 300 ms, because the config does not set the option. The defect was a test above 7.5 s buried among many lines, not a test that was invisible | checked | refutes | `doc/development/README.adoc` at `013b5e7:422-429` (re-read); spec lines 18-22 and 79-82. The message concedes it in its Residue |
| L1-2 | D2 "one sentence" against "the page agrees" | checked | refutes | spec 44-49 against 53-56 |
| L1-3 | The reporter premise was held as a hypothesis and the fallback (a reporter option for `test:ci`) was not needed | checked | confirms | `web-app/package.json:17-19`, no `reporters` in `vite.config.ts` (re-read) |

**Layer 1 verdict:** findings — 1 major in the leaf's grading (L1-1, a mis-described base; the change is still sound because it raises the printing floor), 1 minor.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `vite.config.ts:133-138` | the plan's throwaway run (not re-run) | none | checked |
| 2 | `README.adoc:418-426,437-440,527-534,626-627` | none | the claim "times between 0.3 and 7.5 s no longer appear in the log" is borne out at `:527-528,531-534`, with the failed-file exception stated at `:424-425,532` that the message's Residue omits | checked |

- The version claims hold: `web-app/node_modules/vitest` is 5.1.1 (`package.json:4`, re-read) and the lockfile says 5.1.1; "5.1.2" in the comment (`vite.config.ts:136`) and the page is the version of the documentation page read, a distinction the text makes ("observed with Vitest 5.1.1", "read for Vitest 5.1.2").
- The landing's "the default reporter already printed every test above 300 ms in CI" is borne out by the base page (`013b5e7:422-429`).

**Layer 2 verdict:** clean on trace; two claims (the throwaway run, the failed-file listing) not shown by reading.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `doc/development/README.adoc:425-426` | a reader searches a CI log for any time above 7.5 s | "A log without a time above 7.5 s has no test above 7.5 s" is false read literally: a file's own line carries its duration too (the page cites a file line of 25,582 ms and file totals of 10 to 56 s); it holds only for the indented test lines described at `:418-420`. The previous sentence says it right ("a line is a slow test only when its time is above 7,500 ms") | minor |
| L3-2 | `web-app/vite.config.ts:130-131` and `:133-134` | a reader of the config | the new comment repeats the sentence two lines above it almost word for word; the spec asked for the sentence | minor |
| — | `README.adoc:412-413,524-526` | none | historic figures (8.5 s at most, local loaded runs with 8.49, 7.57 and 8.25 s) sit beside the new trigger but are dated; they do not mean the CI step now prints lines for the real suite (the landing's own run printed none). Whether a test at exactly 7.5 s prints depends on `>` against `>=`, not shown by reading | info |

**Layer 3 not shown by reading:** that the installed Vitest accepts the option (shown by the landing's runs, not by reading), the failed-file listing (one observation of 2026-12-07, no log in the repository), the page content of the cited Vitest documentation for 5.1.2.

**Layer 3 verdict:** findings — 2 minor, 3 not shown by reading.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` | every statement about an external product cites its source | conforms (partly shown) | `README.adoc:421-423` and `vite.config.ts:134-136` cite the Vitest page with the version read; observations are labelled; the quotation cannot be checked without a fetch |
| `AGENTS.md` | documentation is AsciiDoc; technology on the development page | conforms | `doc/development/README.adoc` |
| `AGENTS.md` | never add a dependency | conforms | no `package.json` or lockfile change |
| `AGENTS.md` | documentation skills loaded first | not shown by reading | the message lists all three |
| spec Standing Constraints | no change to `testTimeout`, thresholds or include list | conforms | `vite.config.ts` hunk is six added lines |
| `AGENTS.md` Git Workflow step 6 (on `main` since `013b5e7`) and spec Standing Constraints | the plan merges only when `coderabbit` has reviewed THE MERGING HEAD, else it stops and reports | **deviates** | see Routing: CodeRabbit reviewed `f87a1b8`, the merge head is `3a18ccc`; no operator question was asked |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 the last sentence of the new paragraph is false read literally | minor | `doc/development/README.adoc:425-426` |
| M-2 the new comment repeats the line above | minor | `web-app/vite.config.ts:130-137` |
| M-3 the spec's Objective mis-describes the base | info | `plans/PLAN-18-vitest-slow-tests.md:18-22,79-82` |
| M-4 the Residue omits the failed-file exception the page states | info | `rb-18-vitest-slow-tests-001.md`, Residue |

## Metrics and Anomalies

- Tokens: `unknown`. Duration: the run spanned the CodeRabbit quota wait (refused at 2026-12-06 23:35Z on `6b8c2f2`, accepted at 05:41Z on `f87a1b8`) and ended with the merge at about 06:06Z.
- Anomalies: `build / quarkus-alignment` failed once on `6b8c2f2` with HTTP 429 from `repo1.maven.org` (infrastructure; `ci checks rerun`, then green); the first quality-gate at `6b8c2f2` hit the daemon's 330 s bound and was re-submitted with `--timeout 900`; every npm build ran in-process (`in_process_fallback` x7, reason `env_or_working_dir_set`: the npm build is not daemon-routed when `--working-dir` is set), which the project's standing instruction to use the build server forbids and the message reports as a fact, not a fault; the npm seam resolved a relative `--working-dir` against the main checkout, so the first suite run used the unedited config and was re-run with an absolute path.

## Routing and Merge Behavior

- Review: Sourcery approved twice (`6b8c2f2`, one inline LOW fixed in `f87a1b8`); CodeRabbit gave three inline Minor findings on `f87a1b8` (all fixed in `3a18ccc`, replied, resolved). The review numbers were re-read at the provider on 2026-12-07 (after the merge): `review-gate --pr-number 116 --required-reviewer coderabbit` reports `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`, `all_handled`; the landing says 0, 0, 0. No difference. (`ci pr comments`: 18 comments, 9 unresolved by its count, `complete: true`; the head's open review threads are 0 by the gate.)
- **CodeRabbit did NOT review the merging head `3a18ccc`**: its check on #116 reads `NEUTRAL` (skipping); it reviewed `f87a1b8`, and the delta to the merge head is `doc/development/README.adoc` only, the hunk that holds L3-1. The plan counted CodeRabbit's `review_complete_after_handling` credit as the review of the merge head and "posted no re-trigger for `3a18ccc`", although its own spec (line 66-68) says the plan stops when CodeRabbit has not reviewed the head, and `AGENTS.md` step 6 (merged one commit earlier, `013b5e7`) says "An earlier reviewed head is no exemption". No operator question was asked (message section 6). PLAN-15 stopped on the same footing five minutes earlier and asked. This is the same gap the PLAN-15 landing names as its follow-up 3: the lane's `review-gate` answers `merge_allowed: true` through the credit, so a plan that trusts the gate merges on an earlier head.
- CI/merge: 15 checks green on `3a18ccc` (run 47759258896), merged through the merge queue (merge-group run 47760368446), no rebase conflict.
- Sonar: the landing says `sonar_open_new_issues=n/a`; the project's issue search for pull request 116 was not repeated here; the quality gate was unreadable earlier (token), so the state is `unknown`, not clean.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` 116, `landing` `landings/PLAN-18.md`, `plan_marshall_plan_id` `rb-18-vitest-slow-tests`
- [x] epic.md narrative: Queue annotation, Decisions entry, the 7.5 s clause of the `forms/` trigger (decided, now readable), new Watch 'PLAN-15 follow-ups' carries the merge-head finding
- [x] message `rb-18-vitest-slow-tests-001.md` archived
- [x] `queue-view.md` regenerated; resume anchor rewritten

## Follow-Ups

- The merge-head deviation (a plan merged on an earlier reviewed head against its own spec) is reported to the operator at once; no plan is staged. Its owner is plan-marshall's `review-gate` and the lane's merge barrier (a lesson candidate), and this repository's `land-pr.sh` (PLAN-15 follow-up 1).
- M-1 (the false last sentence) is a one-line documentation fix, taken only on the operator's word, best together with the critique page's sentence and the PLAN-15 minors in one small documentation plan.
