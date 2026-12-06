# Landing Analysis: PLAN-12 — The kit-API sweep

epic: quality-improvements
workstream: WS-01
pr: #112 (https://github.com/cuioss/Audit-Notary/pull/112), squash `8c9e8d2`

> Landing record for PLAN-12 `kit-api-sweep`. Written by the `analyze` verb on 2026-12-06 from the lane's inbox message
> `plan-12-kit-api-sweep-024` (a lead, not a fact), the merged diff, the provider state read through the CI abstraction
> and the plan's archived work log. The sender is a plan-marshall plan (`plan-12-kit-api-sweep`), not a runbook lane.

## Deliverable Fidelity vs Spec

Merged as ONE pull request of 66 files (+1,846 -479, 2,325 changed lines) through the merge queue, 12 branch commits in two
pushes. The spec asked for the kit first in a view-free pull request and the views in later ones; the operator chose one pull
request at the outline review (the lane's report; not readable in the diff).

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The kit says what the `:global` rules say | shipped-modified: five Button capabilities, not one | `Button.svelte:49-72` (`fill` incl. `'reason'`, `wrap`, `reasonSize`, `row`) with the frame rule at `:220-225`; `Link` (`fill`, `wrap`, `titleInk`, `touchTarget="square"`), `Notice` (`actionsShrink`), `Chip` (custom properties `--chip-white-space`, `--chip-overflow-wrap`); kit tests in `components.test.ts:111-250,366-447` assert the class present with the prop and absent without it; the design skill's kit line names every prop |
| 2. The views use them and carry no reach-in | shipped-as-specified | `git grep ':global(\.\(btn\|chip\|link\|notice\)' -- web-app/src/lib/views` lists nothing at `8c9e8d2` (base: 60 lines in 19 views); every new capability has a consumer in a view |
| 3. List joins through `formatList`; four breakpoint rules | shipped-as-specified | 13 listed sites plus the 5 extra view sites and the logic modules converted, each with an English and a German test; the three container-query rules and `RiskListColumn`'s `matchMedia` with its reason; known limit declared (an entry that holds "and"/"und") |
| 4. The scope pickers keep the focus | shipped-modified: `AppRouter.svelte` edited | the three pickers pass `{ keepFocus: true }` (`reports.test.ts:224-258`), `+page.svelte:13-18` maps it to `reset: false`; the two `{#key}` blocks of `AppRouter.svelte:146-150` were removed because they rebuilt the view and destroyed the focused select (the spec had AppRouter read-only); `reports.spec.js:1574-` polls `toBeFocused` |
| 5. A local e2e run takes its own ports in a linked worktree | shipped-modified: a 10-shard ceiling added | `ports.js` (FNV-1a offset 10 x (1 + hash mod 100), explicit base wins, CI and the main checkout keep 5173 and 7420, a port above 65535 refused with its name, `PORTS_ASSIGNED` true for a derived offset `:202-206`), `checkShardCount` `:160`, `playwright.config.js`, `run-shards.js`, `web-e2e/unit/ports.test.js`, README Ports; `guard-ports.js` still satisfied (no `5173` or `7420` literal outside `ports.js`) |
| 6. The wizard holds `values` and `data` as `$state.raw` | shipped-as-specified | `wizard.svelte.ts:73,75`; the identity test `wizard.test.ts:305-314` (`toBe`) fails against a deep proxy; the six writes are whole assignments (`:248,249,300,304,321,331`) and nothing binds onto either field |

## Three-Layer Analysis

One read-only leaf (`execution-context-level-3`, role `orchestrator.analyze`) read the merge commit. The orchestrator re-read
the points marked "re-read" below at their line on `8c9e8d2` (or `8c9e8d2^` where the base is meant); the leaf's other `checked`
points are recorded as the leaf's, not re-read, and say so. By reading only: no build, no test run, no write.

- **Dispatch:** one read-only leaf per landing — reason: the read of 66 files against six deliverables, two languages and an
  e2e helper is the depth the dispatch rule exists for, and it keeps the orchestrator's context for the 24 inbox messages.
- **Verdict:** layer 1 findings (three minor spec hypotheses refuted, one packaging inconsistency); layer 2 findings (minors, five unexplained
  touches); layer 3 findings (minors, no blocker, no major); several points `not shown by reading`.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | "58 rules in 18 views" (and the 59 in 19 of PLAN-04's landing) | checked | confirms | re-read: `git grep -c` at `8c9e8d2^` lists 18 views and 58 lines for `btn|chip|link`, 19 views and 60 lines with `.notice`: the 59/60 is a pattern question (StageActBar's two `.notice__actions` lines), not a miscount |
| L1-2 | "8 of the rules are `.btn__reason`" | checked | refutes | re-read: 15 views, 15 lines at `8c9e8d2^` |
| L1-3 | "the 16 other status rules share one full-width capability; `reasonAlign` needs only a pass-through" | checked | refutes | re-read: `Button.svelte:49-72` — five capabilities; the frame rule needed an order after `--start` (`:220-225`) |
| L1-4 | "`reasonAlign` exists at `Button.svelte:40`" | checked | confirms | re-read at `8c9e8d2^:40` |
| L1-5 | "`data-sveltekit-keepfocus` is dead in SvelteKit 3.4.0" | checked | confirms | re-read: `web-app/node_modules/@sveltejs/kit/runtime/client/utils.js:179-188` reads it only to warn in DEV, `reset` is the read option (`:192`); version 3.4.0 |
| L1-6 | "the form `+page` and `AppRouter` already forward (`reset: false`)" | checked | confirms | re-read: `+page.svelte:13-18` maps `keepFocus` to `reset: false` |
| L1-7 | "13+ `join(', ')` sites" | checked | confirms | the leaf's grep (not re-read): all were hand joins at the base; at the merge three non-test joins remain (`categories/diff.ts:202`, `threats/model.ts:206` re-read, `IncidentSheet.svelte:675` re-read) |
| L1-8 | "nothing binds onto `values` or `data`; all six writes assign a new object" | checked | confirms | re-read: `wizard.svelte.ts:248,249,300,304,321,331` (the spec's numbers shifted by the 4-line doc comment) |
| L1-9 | "shards of one worktree stay apart from those of another" + "`run-shards.js` unchanged in behaviour" | checked | refutes | true only to 10 shards because offsets are 10 apart; the lane found the ceiling and added `checkShardCount` (`ports.js:160`, re-read); the Done-when contradicts it |
| L1-10 | spec packaging: "kit first in a view-free PR, deliverable 5 in a pull request of its own" against the single landed PR | not_shown_by_reading | none | the operator decision at the outline review is the lane's statement, not readable |

Persisted on the spec (`corpus set-verdict`, producer `quality-improvements/analyze`): claim 1 corroborated, claim 3 corroborated,
claim 5 contradicted, claim 6 contradicted, claim 10 corroborated. Not persisted: claim 0 (the 32/26 split was not re-read), claims 2, 4, 7
to 9 (no settled finding, or only a partial one), L1-7 to L1-9 (no claim of the corpus names them verbatim as one verdict).

**Layer 1 verdict:** findings — 4 minor, 1 not shown by reading (the spec was sound enough to ship; its three refuted hypotheses are
counts and a capability shape).

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `Button.svelte`, `Link.svelte`, `Notice.svelte`, `Chip.svelte` | `components.test.ts` per-capability class and exact declarations; defaults untouched | `Chip.svelte:68` default changed (`white-space: var(--chip-white-space, normal)` where it inherited) and `display.test.ts:80` (`'nowrap'` became `'var(--chip-white-space, nowrap)'`, base re-read) edited against "existing kit tests stay as they are" | checked (leaf) |
| 2 | 19 views | the unit tests pass with assertions unchanged or stricter | no guard keeps the reach-ins out: the `REACH_IN` scan (`components.test.ts:484-512`, re-read) covers `KIT_DIRS` only and names `btn|link`, not `chip` or `notice`; other `:global` reach-ins (`.ui-icon`, `.mascot`, `.meter`, `.field`, `.section__title`) remain in views | checked |
| 3 | formatList sites | English and German assertions per converted site | `threats/model.ts:206` (`issuesText`, re-read) and `IncidentSheet.svelte:675` (re-read) joins carry no reason comment although the commit message promised one; `configuration/diff.test.ts:101-105` (re-read) pins the degraded reading "Read and Approve and release" | checked |
| 3 (breakpoints) | container queries at 37.4375rem / 47.9375rem | none: jsdom evaluates no container query | equivalence unshown | not_shown_by_reading |
| 4 | `reports/*View.svelte`, `AppRouter.svelte` | `reports.test.ts:224-258` and `reports.spec.js:1574-` | `AppRouter.svelte` (spec: read-only) edited, necessary for the focus | checked |
| 5 | `ports.js`, `playwright.config.js`, `run-shards.js`, README | `ports.test.js` covers the three required cases and the 10-shard refusal with injected arguments | `run-shards.js` and `web-e2e/package.json` changed; `web-e2e/pom.xml:25-26` comment ("Empty: the ports … (5173 and 7420) apply", re-read) not updated for the worktree offset; no test pins an FNV-1a vector or the module-level wiring (`BASES`, `linkedWorktreeRoot`) | checked |
| 6 | `wizard.svelte.ts:73,75` | `wizard.test.ts:305-314` | none | checked |

Also unexplained by the spec and recorded: the `components.test.ts` comment lines reformatted (`:569-577`); the Chip custom properties are
"declared" for `web-app/src/styles/tokens.test.ts` only by a comment holding `--chip-white-space: normal;` (`Chip.svelte:51-56`, re-read:
the scan at `tokens.test.ts:259` matches any `--name:` text), so the guard is satisfied by prose, which the spec calls a rewrite to pass
a check — the commit and the comment say so honestly. The Chip wrapping test (`display.test.ts:125-141`, re-read) re-implements `var()`
resolution with a regexp: it fails if a declaration changes and cannot show that the CSS acts in a browser. Lane claim "59 reach-ins gone":
borne out for the Done-when grep, not for every `:global` into kit internals. Lane claim "one pull request instead of four": borne out only as
arithmetic (66 files, 2,325 lines, under the 100-file and the 2,630-line limits).

**Layer 2 verdict:** findings — 9 minor, 1 not shown by reading.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `SammCompareView.svelte:80-95`, `SammTrendView.svelte:44-76` (re-read) | pick another scope after a new assessment was released elsewhere | the report and the scope list are read once per mount (the `{#key}` rebuild re-read them on every choice): the new point is missing until a reload; declared in a code comment; a first read that fails is retried at each query change, one read at a time, a late answer after unmount is dropped | minor |
| L3-2 | `configuration/diff.ts:85-91`, `categories/diff.ts:187-199` via `format.ts` | rights `['Read', 'Approve and release']` | reads "Read and Approve and release", an audit diff that can read as three entries; `documents/display.ts` already has a private quoting helper that was not reused; declared known limit, pinned by `diff.test.ts:105` | minor |
| L3-3 | `Button.svelte:222` (re-read) | a filled act with a reason inside a BLOCK parent | the frame sets `max-inline-size: none` and `align-items: stretch` but no `inline-size: 100%` (the act without a reason has `.btn.btn--fill { inline-size: 100% }`), so the frame would shrink to the reason text; works in the 14 views checked because every parent is a grid or flex column; no current trigger | minor |
| L3-4 | `ports.js:91,102-103` | two worktrees whose path hashes share one of 100 slots; the same worktree reached through a symlink; a `.git` file with `gitdir:` that is not a worktree | collision about 1 percent per pair, documented in the README, surfaces as a `--strictPort` or already-running refusal because `PORTS_ASSIGNED` is true for an offset; a symlinked path takes another offset (no `realpath`); a submodule counts as a linked worktree | minor |

**Layer 3 not shown by reading:** (a) `container-type: inline-size` on `EvidenceEditor.svelte:329`, `RecipeWizardSheet.svelte:521`, `PracticeSheet.svelte:716` can collapse an element
that took its width from its content: whether any parent sizes them by content needs a browser; (b) with 8 or more shards on offset 820 a web port lands on 6000, a port Chromium may treat as unsafe — the
leaf's recollection, not checked against a source, recorded as an unverified lead; (c) dark theme and phone rendering of the new Chip, Button and Notice styles.

**Layer 3 verdict:** findings — 4 minor; no blocker or major defect; 3 not shown by reading.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | no dependency added | conforms | `web-e2e/package.json` changes only scripts; no lockfile in the diff stat |
| AGENTS.md | every statement about an external product cites its source (also in code comments, per PR #73 and this PR's review) | conforms, two gaps | `ports.js:44-47,85-86` cite git-scm, `wizard.svelte.ts:70-71` cites the Svelte `$state.raw` page (re-read); uncited: `display.test.ts` "jsdom resolves no custom property", `configuration.test.ts:437` "SvelteKit 3 no longer reads" (true, see L1-5) |
| AGENTS.md | Javadoc on every public type and method; no catalogue key without both languages | conforms | doc comments on every new export and prop; no catalogue file in the diff |
| AGENTS.md | no `.github/project.yml`, no login or session code (ADR-0004) | conforms | neither among the 66 files |
| CLAUDE.md | every change to the look goes through `/audit-notary-design`, screenshot critique included | not_shown_by_reading | TASK-17 ran the critique AFTER the pull request was open, in light theme at 1440 and 390 px only (see Routing); the landing message says desktop and phone width |
| spec Standing Constraints | do not weaken an assertion | conforms | every changed list and keepFocus assertion became the exact new text or stricter (unit and e2e); caveat in L3-2 and the Chip edit |
| spec Standing Constraints | existing Button/Link/Notice kit tests stay as they are | deviates | those three are untouched, the existing Chip assertion `display.test.ts:80` was edited |
| spec Standing Constraints | the kit in a view-free pull request first; views follow | deviates | one pull request, by the operator's decision at the outline review (not readable) |
| spec Standing Constraints | no `class:` directive, no live region, no 599 px target rule | conforms | none in the diff scan; the 599 and 767 px layout media rules became container queries of the same widths |
| spec Standing Constraints | observe the red run for each new test | not_shown_by_reading | the commit messages claim "seen red"; a red run is not readable from a diff |
| doc/specification/testing.adoc | the test lanes are named in the testing specification | deviates | the new node:test lane `web-e2e/unit` (`ports.test.js`, run by `npm run lint`) has no row; `grep web-e2e/unit` over the file finds nothing at `8c9e8d2` |

## Minors kept here (no deliverable)

Under the default plan profile minors and infos stay in the landing record and are not planned; the following are also carried in
one Watch (`PLAN-12 residue`) so that they are not lost.

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 no guard keeps the reach-ins out of views; `chip` and `notice` not in the `REACH_IN` pattern; other `:global` reach-ins remain | minor | `components.test.ts:484-512` |
| M-2 Chip default changed and an existing kit assertion edited | minor | `Chip.svelte:68`, `display.test.ts:80` |
| M-3 the `tokens.test.ts` guard is satisfied by a comment, the Chip wrapping test cannot show browser behaviour | minor | `Chip.svelte:51-56`, `display.test.ts:125-141` |
| M-4 two hand joins carry no reason comment | minor | `threats/model.ts:206`, `IncidentSheet.svelte:675` |
| M-5 the container-query layouts are pinned by no test | minor | `PracticeSheet.svelte:716`, `EvidenceEditor.svelte:329`, `RecipeWizardSheet.svelte:521` |
| M-6 `pom.xml` comment stale; no FNV-1a vector or wiring test; `testing.adoc` lane table lacks `web-e2e/unit`; `test-impl-mapping.adoc` lacks rows for `web-e2e/tests` and `web-e2e/unit` | minor | `web-e2e/pom.xml:25-26`, `ports.test.js:36`, `testing.adoc:15-45` |
| M-7 report views read once per mount | minor | `SammCompareView.svelte:90` |
| M-8 `formatList` ambiguity of an entry holding "and" | minor | `configuration/diff.ts:85` |
| M-9 latent filled-frame width in a block parent | minor | `Button.svelte:222` |
| M-10 two comments without a cited source | info | `display.test.ts`, `configuration.test.ts:437` |

## Metrics and Anomalies

- Tokens: 23,194,552 (landing message `total_tokens`); not broken down by phase there.
- Duration: 31,799 s (8 h 50 min wall clock, `total_wall_seconds`); model `claude-sonnet-5-5`, effort `medium`, plugin and executor `0.1.2248`.
- Work: 6 deliverables, 17 tasks (TASK-001 to 017; TASK-013 to 017 are review-fix tasks), 195 build calls in the script log (68 maven, 109 npm, 18 build-server).
- Anomalies: (1) the first `verify -Pe2e` job on the build server ended at 11:58:52Z after about 20 minutes with `execution_failed`, exit -1, duration 0 (work log line 882) — the landing's residue says the resolved e2e command cannot finish unsharded and the evidence is the sharded run (1,048 tests, 0 failed), which I did not re-run; (2) four hand-backs report the host moved a synchronous call to the background after about 180 s despite a 240,000 to 408,000 ms timeout (lesson `2026-12-06-19-010`); (3) the pre-merge comment barrier looped back once (a CodeRabbit walkthrough comment edited after the last triage); (4) two e2e intermittents the lane did not reproduce on unchanged code (`navigation.spec.js:281`, an axe contrast hit in `incidents-release.spec.js:566`); (5) the lane's `landing-facts` block lacks `review_body_findings_total` and `review_body_findings_handled` (`unknown`), so `landing-check` reports `complete: false`.

## Routing and Merge Behavior

- Review: Sourcery reviewed head `f246f0e` (five issues, four blocking by its own text) and CodeRabbit the same head and then `2e3ddf9` (18:02:35Z and 18:02:50Z, the last head: no actionable comments, merge risk minimal, the earlier items reported addressed). Nine inline threads, all resolved, each answered; five fix tasks (TASK-13 to 17). CodeRabbit's review body listed five actionable items: four are the inline threads, the fifth (the unit test copying `SHARD_CEILING`) was fixed by moving the ceiling into `ports.js` (TASK-13). Re-read at the provider on 2026-12-06 after the merge: `review-gate --pr-number 112` gives `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `merge_allowed: true`; the landing says 0, `unknown`, `unknown`. The first number agrees; the two `unknown` have no counterpart to compare (the parser reads 0 declared findings in the review bodies, the lane recorded none and wrote `unknown`): not a difference, `review_body_findings_handled` not re-verified. The comment listing shows 7 "unresolved" entries: all are `review_body` and `issue_comment` records, which carry no thread; the nine threads are all `resolved`.
- CI/merge: 15 checks on the merging head, all `SUCCESS` or `SKIPPED` (build 25 and 27, sonar-build, quarkus-alignment, dependency-review, CodeRabbit, license/cla); squash through the merge queue as `8c9e8d2` with the plan-marshall trailer and no CodeRabbit block. The squash body also carries `Co-authored-by: Oliver Wolff` (the PR author). The default e2e target runs in no pull-request check.
- Sonar: the landing says `sonar_open_new_issues=n/a`, the value for a project without Sonar; this project has a Sonar job (`build / sonar-build` success). Read in the SonarQube MCP on 2026-12-06: project `cuioss_Audit-Notary`, pull request 112, no open issues, Quality Gate OK (new coverage 100.0, duplicated lines 0.0). An `n/a` that should have been `0`: an anomaly of the lane's producer, not of the merge.
- Collisions: none recorded (PLAN-12 ran alone; PLAN-14 landed before it and touched documentation only).
- Cleanup: `cleanup_owed=false`.

## Reconciliation Actions

- `landings/PLAN-12.md` written (this file).
- `queue --transition PLAN-12 --status shipped`; `--set-row` for `pr` (112), `landing` (`landings/PLAN-12.md`) and `plan_marshall_plan_id` (`plan-12-kit-api-sweep`, the sender's id).
- Layer-1 verdicts persisted on the spec: five (see Layer 1).
- Inbox: 24 messages of `plan-12-kit-api-sweep` — one landing (`reconciled`), 23 candidate lessons: 14 `promoted` into 11 local lessons `2026-12-06-19-001` to `-011` (messages 001, 002, 005, 006+007, 009, 010, 011+012+013, 020, 021, 022, 023), 3 `observed` (003, 004, 016), 6 `discarded` (008, 014, 015 shipped in #112; 017, 018 the plan's own invalid calls; 019 a guard working as designed, its cause is lesson 011).
- `epic.md`: Queue annotation, Decisions entries, the 'Local e2e ports' Watch retired (to `history.md`), the 'Architecture data' Watch narrowed, the 'Lessons routed' Watch (B) and (C) updated, the Watch 'PLAN-12 residue' added, the closeout path moved on.
- PLAN-13 spec: the owed list gains what PLAN-12's own critique did not cover (same-act rule; the declared surface is unchanged: documentation only).
- Lesson `2026-12-03-07-010` retired (superseded by deliverable 5).
- `archive-plan PLAN-12`, `compact`, `regenerate-view`, the proactive emit.

## Follow-Ups

None staged: no finding reaches the default profile's threshold for a plan, and a plan is staged only on the operator's word. The choices are in the Watch `PLAN-12 residue`.
