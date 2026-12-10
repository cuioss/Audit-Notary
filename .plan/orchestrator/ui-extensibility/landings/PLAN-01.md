# Landing Analysis: PLAN-01 — Dialogs save on Cmd+S / Ctrl+S, a changed dialog asks before it closes

epic: ui-extensibility
workstream: WS-01
pr: #131 (https://github.com/cuioss/Audit-Notary/pull/131), merged 2026-12-09T21:33:05Z as `8c9ac49`

> Landing record for one shipped plan, written by `analyze` (inbox scan, message `dialog-save-shortcut-013.md`,
> drain-completeness `complete: true`) after verifying the claims against git, the PR state and the merged code.

## Deliverable Fidelity vs Spec

The spec has five numbered deliverables; the lane's `deliverables_total=8` is the plan's own split of them (the
outline's eight deliverables), not a count the spec carries.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The save key in the dialog kit | shipped-as-specified | `Dialog.svelte:178-221` (`isOwnKey`, `isSaveKey`, `handleKeydown`, `runSaveAct`), listener on the `<dialog>` at :254; `AppShell.svelte:62-76` (one window listener); `aria-keyshortcuts` set on the act; tests in `components.test.ts`, `shell.test.ts:632-648` |
| 2. Every dialog analysed and adapted | shipped-as-specified | opt-ins: `TableField.svelte`/`RowEditor.svelte`, `ThreatTable.svelte`, `CountermeasureEditor.svelte`, `EvidenceEditor.svelte`, `NewCategoryDialog.svelte:139-142`; the non-opt-in hosts are untouched by the diff and the removal dialogs pass no `saveAct`. The PR-body dialog table is PR state (not re-read here) |
| 3. Tests | shipped-modified | kit, per-host and e2e tests present (`configuration.spec.js`, two tests with `ControlOrMeta+S`); Return is tested on an `<input>` (`test/DialogWithSaveAct.svelte:96`, `components.test.ts:1091`), not on a text area; no test sends the save key inside a removal question |
| 4. Documentation | shipped-as-specified | `doc/concepts/visual-design.adoc`, `doc/specification/web-app.adoc` (MDN and WAI-ARIA cited), `web-app/README.adoc`, `.claude/skills/audit-notary-design/SKILL.md` §3 and §5 |
| 5. A changed dialog asks before it closes | shipped-as-specified | `Dialog.svelte:156-171` (`ask`, `discard`, `questionClosed`), :191-232 (keydown Escape plus `cancel` fallback), the question at :262-288 with Keep editing first; snapshot comparison `RowEditor.svelte:56,64,162`; `ondiscard` in `NewCategoryDialog.svelte:76-80` with the attempt check at :108 and :115 |

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (`execution-context-level-3`, resolved for
`orchestrator.analyze`), and the orchestrator re-read every point recorded as `checked` before writing it here. The
reading is **by reading, no build, no test run, no write**.

- **Dispatch:** one read-only leaf per landing — reason: the landing changes 31 files (1513 lines), and the Dialog
  kit's key and close logic needs a reading of the merged code, which is the depth the dispatch rule exists for.
- **Re-read by the orchestrator:** `routes/+layout.svelte:80-83`, `AppShell.svelte:60-76`, `Dialog.svelte:33-36,
  156-232, 250-288`, `RowEditor.svelte:56,64,162` (the leaf named :191/:210; corrected), `NewCategoryDialog.svelte:76-80,
  102-116, 139-150`, `test/DialogWithSaveAct.svelte:90-100`, `components.test.ts:1091`, `shell.test.ts:629-648`,
  `table.test.ts:516`, `web-e2e/tests/helpers/a11y.js:19-28`; greps for `isComposing` in the tests (none) and for a
  save key sent in a removal question (none).
- **Verdict:** layer 1 findings — 2 (minor, info); layer 2 findings — 2 minor, 1 unexplained file (info); layer 3
  findings — 3 minor, 3 info; no blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 (minor) | Done-when "Cmd+S / Ctrl+S never opens the browser's save dialog anywhere in the app" cannot hold with D1's single listener in `AppShell`: `/login`, `/signed-out`, `/login-problem` and the boot screen render without the shell. The plan documented the carve-out (owner's decision) in `web-app.adoc` | checked | refutes | `routes/+layout.svelte:80-83` |
| L1-2 (info) | The Objective's "asks however it is closed" is wider than D5, which limits the question to opted-in hosts; `open = false` closes without asking by design | checked | refutes | `Dialog.svelte:35` |
| L1-3 (info) | The OBSERVED claims at `9a4ceb5` hold (PracticeSheet's modifier guard is at ~300, not 301); both HYPOTHESIS claims: the nested-dialog one is confirmed (the question is nested inside the outer `<dialog>`, a row editor inside a row editor is tested) | checked | confirms | `Dialog.svelte:262-288`, `table.test.ts:516` |
| L1-4 | `preventDefault` suppresses the save UI in Chromium, Firefox and WebKit: the e2e records `defaultPrevented` only | not_shown_by_reading | none | `web-e2e/tests/configuration.spec.js` |

**Layer 1 verdict:** findings — 2 (L1-1 minor, L1-2 info); 1 not shown by reading. PLAN-01 is no longer a staged
spec, so no corpus verdict is persisted.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| D1 | `Dialog.svelte:178-221`, `AppShell.svelte:62-76` | `components.test.ts` save-key describe; `shell.test.ts:632-648` | none | checked |
| D2 | `NewCategoryDialog.svelte:139-142`, the four editor hosts | `table.test.ts`, `editors.test.ts`, `sheets.test.ts`, `definitions.test.ts` | **L2-1 (minor):** Done-when "a test per host that has a danger act shows the key does nothing" — no such test; the property holds by construction only (no `saveAct` on removal dialogs) | checked |
| D3 | harness `test/DialogWithSaveAct.svelte` | `components.test.ts:1091` | **L2-2 (minor):** Return is tested on an `<input>` and asserts only "not cancelled"; no text-area host, no line break asserted | checked |
| D4 | the four documents | — (docs) | none | checked |
| D5 | `Dialog.svelte:156-232` | kit and host discard tests, `configuration.spec.js` | none | checked |
| — | — | — | **L2-3 (info):** `web-e2e/tests/helpers/a11y.js:19-28` waits for running CSS transitions before every axe audit — no deliverable names it (stabilisation for the e2e run; it cites MDN) | checked |

Files outside the Expected Surface but explained by D5: five e2e specs and three unit tests that now confirm the
discard question, and the test harness `test/DialogWithSaveAct.svelte`. The lane's claims on `RowEditor`'s snapshot,
`NewCategoryDialog`'s `ondiscard`, the select-Escape branch and the duplicated save-key predicate are borne out by
the diff.

**Layer 2 verdict:** findings — 2 minor, 1 info.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `Dialog.svelte:200` | changed dialog, a `<select>` focused, Escape three times without activation | the third close request is not cancelable and the changed dialog closes unasked (the owner's accepted risk, CodeRabbit 45eaa7; narrower than "any three Escapes": other in-dialog targets are caught on keydown) | minor |
| L3-2 | `Dialog.svelte:194` | an IME composition | the `isComposing` guard has no test; the branch can break unseen | minor |
| L3-3 | `Dialog.svelte:178` / `AppShell.svelte:62` | duplicated save-key predicate | two copies of one rule; the lane left it as a follow-up (the simplify pass reverted its edit) | minor |
| L3-4 | `Dialog.svelte:200` | a future child that handles Escape itself (a combobox list) inside a changed dialog | the dialog's handler ignores `event.defaultPrevented`, so the bubbling Escape still opens the discard question — not reachable today (the only Escape handler in `web-app/src/lib`), relevant to PLAN-04's combobox | info |
| L3-5 | `NewCategoryDialog.svelte:77-79,104` | discard while `create()` is pending | the answer is ignored as intended, but the request is sent: a category may exist on the server while the question says the changes are kept nowhere; `busy` is cleared, so the same id can meet `ID_TAKEN` | info |
| L3-6 | `Dialog.svelte:216` | a natively `disabled` save act | cannot take the focus; no current host uses it (they use `disabledReason`/`busy`, `aria-disabled`) | info |

**Layer 3 not shown by reading:** the key is matched on `event.key` only (`Dialog.svelte:184`, `AppShell.svelte:64`):
with a non-Latin layout `event.key` is not `s`, so neither the act runs nor the default is cancelled — whether the
browser maps its own shortcut by key or by code was not checked; a Cmd+S with the focus fallen to `body` inside an
open dialog runs no act (the shell cancels the default); lint, check, coverage, the e2e subset, Sonar and svelte-check
warnings on `<dialog onkeydown>` need a run.

**Layer 3 verdict:** findings — 3 minor, 3 info; no blocker, no major.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| audit-notary-design §4 / AGENTS.md | every visible text a catalogue key in en and de | conforms | `dialog.discard.*` four keys in both catalogues |
| AGENTS.md Conventions | no dependency without approval | conforms | no `package.json` or pom change |
| AGENTS.md Project | comments on external behaviour cite their source | conforms | `Dialog.svelte:192-206`, `AppShell.svelte:69-70`, `a11y.js:19-21` |
| audit-notary-design §3 | the dialog contract lives once, in `Dialog` | conforms | hosts pass `saveAct`, `changed`, `ondiscard` only |
| audit-notary-design §3 | the way out first, then the danger act; no danger act on the key | conforms | `Dialog.svelte:274-283`; removal dialogs pass no `saveAct` |
| spec D3 / Done-when | Return in a text area tested | deviates | L2-2 |
| spec Done-when | no danger act on the save key, a test per host | deviates | L2-1 |
| spec Done-when | the browser's save dialog prevented anywhere in the app | deviates | L1-1 (documented carve-out) |
| spec Done-when | lint, check, coverage, e2e, Sonar at the head | not_shown_by_reading | CI state only |

## Minors kept here (no deliverable)

Per the `default` profile (Handling leftovers: minors and infos stay in the landing record).

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 Done-when "anywhere" vs the shell-less pages | minor | `routes/+layout.svelte:80-83` |
| L1-2 Objective wider than D5 | info | `Dialog.svelte:35` |
| L2-1 no save-key test in a removal question | minor | `table.test.ts`, `editors.test.ts` |
| L2-2 Return tested on an input, not a text area | minor | `components.test.ts:1091` |
| L2-3 `a11y.js` transition wait outside the deliverables | info | `web-e2e/tests/helpers/a11y.js:19-28` |
| L3-1 select + three Escapes (accepted risk) | minor | `Dialog.svelte:200` |
| L3-2 `isComposing` untested | minor | `Dialog.svelte:194` |
| L3-5 orphan draft after discard of a pending create | info | `NewCategoryDialog.svelte:77-79` |
| L3-6 native `disabled` act cannot take the focus | info | `Dialog.svelte:216` |

## Metrics and Anomalies

- Tokens: 29,139,243 (a floor: the second session was still running when measured; `record-metrics` re-recorded after
  a second `enrich`, 20.4M → 29.1M). 5-execute row 366,857 against a dispatch-boundary total of 2,253,213
  (lesson `2026-12-10-06-008`).
- Duration: 39,361 s wall (10 h 56 min); 5-execute 5 h 58 min wall, three closes after an e2e loop-back.
- Anomalies: 72 Maven calls own 64.2 % of script time, the whole-tree pre-commit gate appended to 14 task lists of a
  frontend plan (lesson `2026-12-10-06-007`); 7 of 10 execute dispatches ended as `verification_handback`, the host
  backgrounded Bash after ~180 s (recurrence on lesson `2026-12-06-19-010`); runtime stamp not refreshed
  (`model_unknown`) — the stamped model `claude-opus-5-5` may not be the model that did the work (the operator
  switched to Sonnet 5.5 at the start).

## Routing and Merge Behavior

- Review: sourcery-ai and coderabbitai; findings fixed in `7b9f7a8` and `bdd97ea` (RowEditor snapshot, pending create
  on discard, select Escape, `ondiscard`), CodeRabbit 45eaa7 (three-Escape window) accepted by the owner. Re-read at
  2026-12-10T06:54Z with `runbook_lane review-gate --pr-number 131`: `unresolved_review_threads` 0 (landing 0, agrees);
  `review_body_findings_total` 0 against the landing's 3 — every review record (11, last at 2026-12-09T20:05:10Z)
  predates the merge, so the difference is **undecidable** (landing-payload-spec § "Re-reading a landing's review
  numbers"), not a false claim; `review_body_findings_handled` 3 — **not re-verified** (the run's progress record is
  not read here).
- CI/merge: merged by the merge queue as squash `8c9ac49` on `main`; no conflict reported.
- Sonar: `n/a` — `sonar-roundtrip` was not composed into the manifest, so no Sonar read ran although the project
  analyses its pull requests with Sonar and the spec's Done-when asks for the read. Recorded as an anomaly of the
  manifest, not of the code.
- Parallelization: PLAN-04 (running, accepted overlap with PLAN-01 on `components.test.ts`, the design skill and
  `visual-design.adoc`) must rebase over `8c9ac49`; no collision has been observed yet.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-01 --status shipped`
- [x] row `pr` stamped — `orchestrator queue --set-row PLAN-01 --field pr --value 131`
- [x] row `landing` stamped — `orchestrator queue --set-row PLAN-01 --field landing --value landings/PLAN-01.md`
- [x] row `plan_marshall_plan_id` stamped — `orchestrator queue --set-row PLAN-01 --field plan_marshall_plan_id --value dialog-save-shortcut`
- [x] epic.md narrative reconciled (Decisions entry for the landing; Watches added for PLAN-04 and PLAN-12)
- [x] resume anchor updated — `manage-status update-field --field resume_anchor --store orchestrator`
- [x] `queue-view.md` regenerated and committed with the row change — `orchestrator regenerate-view`
- [x] the pair archived — `orchestrator archive-plan --plan-id PLAN-01`

## Follow-Ups

Routing under the `default` profile (`standards/plan-profiles/default.md`): no follow-up becomes a spec without the
operator's word.

- The duplicated save-key predicate (L3-3) and the `event.key`-only match → recorded as a **Watch** for PLAN-12's
  outline (its shortcut registry takes over the key and is the one place both are settled).
- The dialog's Escape handler ignoring `defaultPrevented` (L3-4) → recorded as a **Watch** for PLAN-04 (running): a
  combobox that handles Escape inside a changed dialog must not open the discard question.
- The test gaps L2-1, L2-2, L3-2 and the other minors → kept in this record (table above).
- Sonar not composed into the manifest → kept in this record; offered to the operator, no spec.
- The twelve candidate lessons of the same run → promoted or folded (epic.md Decisions, 2026-12-10).
