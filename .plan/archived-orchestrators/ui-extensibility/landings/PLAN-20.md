# Landing Analysis: PLAN-20 — Leftovers: a cannot-fail test, false claims and a shortcut sequence defect

epic: ui-extensibility
workstream: WS-09
pr: #165 (merged as `2702a757fe436e7797e8c6a6cd35197d7df7e84d`, merge queue, 2026-12-15 08:04Z)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-15, message
> `plan-20-leftovers-011.md`). The lane's landing message is a lead, not a fact. PLAN-20 was the epic's one specialised leftover plan; it is closed
> by this landing (see Follow-Ups).

## Deliverable Fidelity vs Spec

14 files, +158 −35 (`git show --stat 2702a757`; limit 100). The lane reports 5 of 5 deliverables. All 14 files are explained by a deliverable.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 A cannot-fail test of the dev-server stop script (PLAN-12 landing) | shipped-as-specified | `web-app/scripts/dev-server.test.sh:271-283`: an ENDED pid (`sleep 0 &; wait`) with the failing `ps` stub, asserting status 1, no "stale", the record kept; the live-process case stays as a separate case (`:285-293`); `dev-server.sh` untouched (the mutation was temporary: the proof is in the progress record, **not shown by reading**) |
| 2 The end-to-end test counts in one place | shipped-as-specified | `web-e2e/README.adoc:14-18` gives no number and links `doc/development/README.adoc#e2e-test-counts` (`[[e2e-test-counts]]`, 793); the arithmetic holds (922+118=1,040; 353+897=1,250; 1,040+1,250=2,290; 26+2=28) |
| 3 The shortcut sequence under a sheet that answers digits | shipped-as-specified | `web-app/src/lib/components/shortcuts.ts:579-612`: `completedSequences` and `completesSequence`, `sequence.complete \|\| !shadowed(...)` at 598; five tests at `shortcuts.test.ts:377-441`; the first fails at the base (the sheet's `answer` shadowed the global completion) |
| 4 The tooltip and Alt-key statements | shipped-as-specified | README Tooltip row, `Tooltip.svelte:63-70`, `visual-design.adoc:833-835`; the two CodeRabbit counterexamples (the command palette's first focus is a field; an open `Combobox` list consumes the first Escape) are carried by narrowing |
| 5 Rule numbers and the library citation | shipped-as-specified | `schema.ts:253,277-278,304`, `table.test.ts:79`, `TableField.svelte:14`, `DataTable.svelte:19` say rule 13 or 14; `terms.adoc:128-139` lists persons and documents (AUN-DIR-4); `choices-and-catalogs.adoc:370-374` cites the library concept; `schema.ts:253` was also corrected (rules 3 to 11), not in the spec |

Done-when: the clauses are verifiable by reading except the mutation proof, the AsciiDoc validation and link check, the lint, vitest and the end-to-end subset (**not shown by reading**). The Sonar clause is `unknown` (the lane's value; see Routing).

## Three-Layer Analysis

Read by one read-only leaf (`execution-context-level-3`; reason: one leaf per landing, five deliverables over three kinds of file). The orchestrator re-read at `2702a757`:
`visual-design.adoc:857-859`, `web-app.adoc:819-820`, `doc/development/README.adoc:793-800`, `shortcuts.ts:596-612`, `shortcuts.test.ts:377-392`, `dev-server.test.sh:280-293`,
and `git diff c667312 2702a757 --stat -- web-e2e`. The leaf's other points (`Tooltip.svelte`, `Combobox.svelte` and `Dialog.svelte` lines, the library concept) are leaf readings, not re-read here.

- **Dispatch:** one read-only leaf per landing — reason: depth; the leaf wrote nothing.
- **Verdict:** layer 1 findings (2 minor); layer 2 findings (1 minor, 1 info); layer 3 findings (3 minor, 4 info). No blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | every defect the spec names existed at the base `0b9abf43` (the old stop-script case ran a live pid, so it could not fail; the two pages disagreed on the counts; the sequence was swallowed; the old Alt and Tooltip text contradicted `keyboard.spec.js:32-38`) | checked (leaf) | confirms | `dev-server.sh:107-127`, `stop.sh:54-66` |
| L1-2 | several cited line numbers had drifted; deliverables 3 to 5 are one-liners with no files or evidence, the Done-when is welded to the Sonar bullet, and the constraint "about 3 files" contradicts 5 deliverables and the 14-file result | checked (leaf) | confirms | spec 38-111 |

**Layer 1 verdict:** findings — 2 minor.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `dev-server.test.sh:271-283` | the ended-pid case fails under the mutation `[ -n "$listed" ]` (prints "stale PID" and exits 0) | the second case is named "never lets a live process be signalled" and also passes against the mutation (L2-2) | checked |
| 2 | `web-e2e/README.adoc:14-18`, `doc/development/README.adoc:793-800` | none (a document) | none | checked |
| 3 | `shortcuts.ts:596-612` | `shortcuts.test.ts:377-441`: test 1 fails at the base | the test mounts a synthetic sheet scope, not the real practice sheet, and `sheets.test.ts`, named in the spec's Expected Surface, is untouched (L2-1) | checked |
| 4 | README, `Tooltip.svelte`, `visual-design.adoc` | `keyboard.spec.js:34-45`, `configuration.spec.js:1869` | none | checked |
| 5 | `schema.ts`, `table.test.ts`, `terms.adoc`, `choices-and-catalogs.adoc` | none (comments and prose) | `schema.ts:253` not in the spec, same defect class and correct | checked |

**Layer 2 verdict:** findings — 1 minor (L2-1), 1 minor (L2-2: the name over-claims; the test is tolerable), 1 info; no deliverable is partly done.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `doc/concepts/visual-design.adoc:857-859`; `doc/specification/web-app.adoc:819-820` | a reader of the scope rule | both still say, without exception, that where scopes overlap the topmost handles the key; the code now handles a key that completes a sequence in the global scope although a sheet scope sits above it (`shortcuts.ts:598,611`) (re-read: confirmed) | minor (a stale rule sentence; routed, see Follow-Ups) |
| L3-2 | `web-e2e/README.adoc:14-18`; `doc/development/README.adoc:793-800` | the counts as read at `c667312` | `git diff c667312 2702a757 --stat -- web-e2e` shows four changed files incl. `helpers/sweep-views.js` (+40) and `helpers/catalogs.js` (+41) after #166: the counts are older than main; the paragraph says it is a dated listing and a later one replaces it, so it is honest, not false (re-read: confirmed) | minor |
| L3-3 | README Tooltip row (hunk at about 222) | a dialog opened by Escape: the discard question focuses "Keep editing", a plain `Button` (`Dialog.svelte:270,277-284`) | the new sentence "a dialog opened by a key whose first keyboard focus lands on an act shows the tooltip of that act" presumes the act has a tooltip: the same quantifier as lessons 001 and 002; `Button.svelte` was not read | info (leaf) |
| L3-4 | `Combobox.svelte:301-311` | Escape while the text is non-empty and the list is closed | the Combobox consumes it then too; the text names only "an open Combobox list" as an example, so it is not false | info (leaf) |
| L3-5 | new lines exceed the wrap; the `1,234 of the 2,239` baseline sentence blends two sources | `choices-and-catalogs.adoc:373-374`, `doc/development/README.adoc:777` | style | info (leaf) |

**Layer 3 not shown by reading:** the AsciiDoc validation and link check; the real browser's `:focus-visible` behaviour after a script focus; the mutation proof of deliverable 1; the lint, vitest and playwright runs; the exact new test counts (needs `npx playwright test --list`).

**Layer 3 verdict:** findings — 2 minor, 3 info; no blocker, no major.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | no dependency, no `.github/project.yml` change | conforms | none of the 14 files |
| AGENTS.md | external-behaviour comments cite their source | conforms | `Tooltip.svelte` keeps its Selectors 4, APG and HTML citations; the library quote cites its URL |
| AGENTS.md | documentation states what the code does | **deviates** (minor) | L3-1 |
| AGENTS.md | test counts and names in docs are true | **deviates** (minor) | L3-2 (dated, stale against main) |
| spec | at most 100 files | conforms | 14 |
| AGENTS.md Git Workflow 6 | CodeRabbit reviewed the merged head | conforms | the lane observed a CodeRabbit summary covering the head `66573348` with no actionable comments (read at the provider by the lane; `review-gate` re-read below) |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-2: spec cites drifted, deliverables 3 to 5 thin | minor | spec 38-111 |
| L2-1: the sequence test uses a synthetic sheet scope; `sheets.test.ts` untouched | minor | `shortcuts.test.ts:377-441` |
| L2-2: the second dev-server case's name over-claims | minor | `dev-server.test.sh:282-291` |
| L3-2: the dated test counts are older than main (an honest dated listing) | minor | `doc/development/README.adoc:793-800` |
| L3-3, L3-4, L3-5 | info | see Layer 3 |

## Metrics and Anomalies

- Tokens: 20,757,106 (the lane's `total_tokens`).
- Duration: 67,844 s wall clock (about 18.8 h), of which the CodeRabbit allowance forced waits of about 56 min and about 10 min, and the merge mutex was held by another plan for 696 s. The runtime stamp could not measure the model (`model_unknown`) and `effort` is `unknown`.
- Anomalies: the phase-5 wall time accumulates the idle time of the finalize wait (held lesson 008, plan-marshall's `manage-metrics`); the build wrapper's wait loop spins at zero delay near its bound and floods the work log (1,054 of 1,414 lines, held lesson 005, the cause located in `_build_execute_factory.py:1494-1509`).

## Routing and Merge Behavior

- Review: CodeRabbit's summary covered the merged head `66573348` (no actionable comments) and its check was `SUCCESS`; two inline findings on `web-app/README.adoc` were fixed in a loop-back (budget 1 of 3); a second loop-back came from CodeRabbit editing its own walkthrough comment (held lesson 006). `review-gate` on #165 re-read after the merge: 0 unresolved threads, 0 review-body findings, 0 handled, `merge_allowed: true`. The lane's three review numbers are `unknown` (the producer gap the operator accepted).
- CI/merge: the merge queue, `2702a757`, 341 s in the queue; the lane's `step.branch-cleanup.merge_mechanism=merge_queue`.
- Sonar: `unknown`, the lane's value (no `sonar-roundtrip` step and no `review-gate` in the manifest: the plan ran before #167); the CI job `sonar-build` was `SUCCESS` and no open-issue count was read.
- The queue row still read `running` for 14 hours after the merge: the plan's emit-landing step was `in_progress` and `archive-plan` `pending` at the message.

## Reconciliation Actions

- [x] row `status` → `shipped`; `pr` 165, `landing` `landings/PLAN-20.md`, `plan_marshall_plan_id` `plan-20-leftovers`
- [x] epic.md narrative reconciled (Queue annotation, Decisions entry, the PLAN-20 residue Watch)
- [x] 10 candidate lessons dispositioned (see Follow-Ups)
- [x] resume anchor updated; `queue-view.md` regenerated

## Follow-Ups

Routed under the plan profile `default` (Handling leftovers):

- **L3-1 (two pages state the scope rule without the sequence exception)** — a false statement after the code change: placed in **PLAN-07 deliverable 8** (documents only; the plan is now 8 of 8, FULL).
- **L3-2** — the dated listing stays honest; the next listing replaces it (the Watch on the end-to-end counts is retired with PLAN-20: a documentation that dates itself needs no owner).
- **The leftover plan:** PLAN-20 was the one specialised leftover plan and is now shipped. No leftover plan is open; PLAN-07, PLAN-17 and PLAN-21 are all FULL (8 of 8). A leftover that no staged plan with a similar surface can take opens a **successor leftover plan**, staged at that landing (decision (ak)).
- **Lessons (10):** promoted 1 (001 and 002 as one lesson, `2026-12-15-08-002`); discarded 3 (003 a known argparse rejection, 007 mostly wrong, 010 the persona already states the rule); held 5, unconsumed until the operator's route to plan-marshall (004 task closure beside a hand-back, 005 the build wait spins at zero delay, 006 a bot editing its walkthrough reopens a finding, 008 re-entered phase wall time, 009 `manage-logging read --type work --limit` drops `--phase`); 1 + 1 (002 folded into 001) + 3 + 5 = 10. Three of the held ones are addenda to messages already routed (005 to `ui-extensibility-010`, 008 to `libraries-iteration-2-006`, 006 to `client-framework-aspects-052`).
