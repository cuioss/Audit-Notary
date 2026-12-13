# Landing Analysis: PLAN-12 — Keyboard shortcuts: one registry, a help, and the Tooltip focus fix

epic: ui-extensibility
workstream: WS-07
pr: #150 (merged as `ab45d158313c185630fdf03e045daf71f0921a03`, merge queue)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-13, message
> `plan-12-keyboard-shortcuts-016.md`). The lane's landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

52 files, +3,674 −189 (`git show --stat ab45d15`); the pull-request limit is 100 files. The lane reports 8 of 8
deliverables; the staged spec carries 5. Deliverables 6 to 8 were added inside the plan (the lane's own outline and, for 8,
the mailbox finding `ui-extensibility-001`), so the spec cannot check them: **not shown by reading** for 6 and 7, and for 8
see the trace below. The spec's Expected Surface left out `Link.svelte`, `NavRail.svelte`, `Tooltip.svelte`,
`SettingsView.svelte`, `setupTests.ts`, `configuration.spec.js`, `incidents.spec.js` and `doc/developer/test-impl-mapping.adoc`
(8 files; the finding was delivered to the running plan's mailbox, which is why the spec was not edited, as decided).

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 Assessment of every repeated act | shipped-as-specified | `doc/concepts/visual-design.adoc:686-777` (a table with a reason per act); the table "in the pull request" is not shown by reading (the PR body is third-party text, not read) |
| 2 Rules and the registry (one predicate for the save key, key against code decided, reserved list, switch for single keys) | shipped-as-specified | `shortcuts.ts`: `SAVE_KEY` `:175`, reserved list `:60-105`, switch `:382,:511`; the two older predicates (`Dialog.svelte isSaveKey`, `AppShell handleSaveKey`) are gone (leaf; the registry shape re-read) |
| 3 Bindings and hints at the acts | shipped-modified | `Button.svelte`, `Link.svelte` take `shortcut`; the rail, the lenses, the sheets and the practice pager bind through the registry; the hint is named where the binding acts, with two exceptions (info, see L2-1c) |
| 4 The help (`?`) | shipped-as-specified | `ShortcutHelp.svelte` (a kit dialog), `shortcutHelp.test.ts` |
| 5 Tests and docs, PLAN-01 and PLAN-13 carry-overs | shipped-as-specified | Return in a text area, `isComposing`, the save key in the discard question, `profileOpen` as `aria-current` (`shell.test.ts`); `keyboard.spec.js`; `web-app.adoc` AUN-WEB-11, `README.adoc`, the design skill |
| 8 (mailbox `ui-extensibility-001`) The tooltip shows on its own trigger's focus only for keyboard focus | **shipped-modified (the defect is narrowed, not closed)** | `Tooltip.svelte:305-307` (re-read) |

## Three-Layer Analysis

Read by **one read-only leaf** (`execution-context-level-3`, the `orchestrator.analyze` surface; it loaded
`standards/three-layer-analysis.md`) and by the orchestrator, who re-read the points marked *re-read* at `ab45d15` before
recording them. By reading: no build, no test run, no browser. The PR body and the CodeRabbit and Sonar texts are
third-party text and were not read.

- **Dispatch:** one read-only leaf per landing — reason: the depth rule (a 784-line registry and 52 changed files).
- **Verdict:** layer 1 clean (two info points); layer 2 findings (one minor false claim, re-read); layer 3 findings (**one
  major, re-read**, and minors).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec lists 5 deliverables and 19 surface paths; the lane's deliverables 6 to 8 and 8 further files are not in it | checked | confirms | `PLAN-12-keyboard-shortcuts.md`; landing facts |
| L1-2 | "A disabled act's binding only moves the focus" (deliverable 3) and "Cmd/Ctrl+S does nothing on an unchanged sheet" (Done-when) are compatible | checked | none | `shortcuts.ts:758-764`; `sheet.test.ts` |

**Layer 1 verdict:** clean (two info points). The premises hold against `main`: the save-key predicate that was written twice is
gone.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 to 5 | see the table above | `shortcuts.test.ts` (477 lines), `components.test.ts`, the sheet and lens tests, `shortcutHelp.test.ts`, `keyboard.spec.js` (not run) | `web-e2e/tests/incidents.spec.js` (the `writes()` helper excludes the preview render, a flake fix no deliverable explains; covered by the lane's lesson) | checked |
| 8 | `Tooltip.svelte:305-307` (`focusedByKeyboard`) | `components.test.ts` "whose first focus is its close act", "shows nothing on a focus that is no keyboard focus" | the claim that the first Escape is the dialog's own (**L2-1**) | checked |

- **L2-1 (minor, a false claim, re-read).** The lane's claim "the first Escape is the dialog's own" holds for a dialog opened by a
  click or a tap. The first focus of a dialog without `initialFocus` is its close act (`Dialog.svelte:105-110`, native
  `showModal()`); after a key (`?`, Cmd/Ctrl+K, Return on an act) that script focus matches `:focus-visible`, the tooltip shows, and
  the capture-phase Escape handler dismisses the tooltip first. The lane's own e2e pins this (`keyboard.spec.js:34-44`: "the first
  Escape belongs to the tooltip … the second … closes"). Two statements are therefore wrong: `web-app/README.adoc:210` ("not the focus
  a click or a dialog's opening gives") and the comment at `Tooltip.svelte:63-66` ("so the first Escape is the dialog's own"). The
  Open Defect is **narrowed**, not closed: the pointer case is fixed (shown only by reading; `configuration.spec.js` is back to one
  Escape and was not run), the keyboard case stays and is now pinned as intended behaviour by a test. Whether it should stay is
  the operator's design question (see Follow-Ups).
- **L2-1b (info, checked).** The `focusAs` helper of `components.test.ts` stubs `matches(':focus-visible')`; the unit tests prove that
  the component follows the stub, and the real heuristic is covered only by the Playwright specs, which were not run.
- **L2-1c (info, checked).** The palette shows `<kbd>` hints for G-then-digit and `?`, and the help lists the character keys, although
  inside an open dialog those keys do not act (`shortcuts.ts:487-489`).

**Layer 2 verdict:** findings — 1 minor, 2 info.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `shortcuts.ts:571-577,583-584,594-595`; `PracticeSheet.svelte` (the answer keys 1 to 4, `:49` comment) | focus inside the practice sheet, press `g` then `1`, `2`, `3` or `4` within the sequence window | the sheet's own listener answers the question first (bubble phase); then the global listener completes the sequence, but `shadowed()` is true because the sheet scope also matches the completing digit, so the go-to-lens act is dropped and `pending` is cleared. "G then 1 to 4" changes an assessment answer instead of navigating; the help and the docs list both. G then 5 to 9 work. No test covers it. The answer is a draft until saved | **major** |
| L3-2 | `AppShell.svelte` `page-save`; `NewDocumentSheet.svelte:267`, `catalogs/EntrySheet.svelte:378`, `ConfigurationView.svelte:373` | Cmd/Ctrl+S on a save-bearing sheet without `shortcut="save"` | the key is swallowed and does nothing; the documentation says "a document sheet" | minor |
| L3-3 | `shortcuts.ts:426-427,596`; `StageTabs.svelte move` | Shift+Arrow, Shift+Home, Shift+End; any handled key outside a tab | the registry cancels every handled key and ignores `shiftKey` for non-letter keys; the spec said these behave as before | minor |
| L3-4 | `shortcuts.ts:354,373` | a setting changed in another tab | `reloadCharacterKeys` and `reloadKeyHints` are documented "as after a change in another tab" and only tests call them; `theme.ts:153` and `i18n/index.ts:263` do listen | minor |
| L3-5 | `doc/concepts/visual-design.adoc:793`, `shortcuts.ts:97-99` (re-read) | reading the reserved list | the page says "Alt with the arrow keys and Alt+Home"; the set holds Alt+ArrowLeft, Alt+ArrowRight and Alt+Home only | minor (a false claim) |
| L3-6 | `NavRail.svelte` | a screen reader on a collapsed entry | the label is announced twice (name and description repeat) | minor (lead) |
| L3-7 | `Button.svelte`, `Link.svelte` | the character-keys switch flipped while a hinted act has focus | the tooltip wrapper remounts and the focus is lost; Settings does not focus those acts | minor (lead) |
| L3-8 | `shortcuts.ts` | holding `n` or Ctrl+S; Safari IME after `compositionend`; non-Latin layouts | no `event.repeat` guard; no keyCode-229 check; character keys do nothing on non-Latin layouts | info (lead) |
| L3-9 | the help | reading the help | `page-save` ("keep the browser from saving the page", Ctrl+S) is listed beside `save` (Ctrl+S): two rows with the same keys | info |
| L3-10 | `shortcuts.ts` `BindingKind`, `kind` | — | a new identifier on the word `kind`, retired for prose by `terms.adoc`; a code identifier of a different meaning | info |

**Re-read points:** L3-1 (the listener, `shadowed`, `find` order, the sheet's digit binding by its own comment), L3-5, L2-1 and
L3-4's call sites (`grep`: only `setupTests.ts` and the definitions). L3-2, L3-3, L3-6 to L3-10 are the leaf's reading, **not
re-read**.

**Layer 3 not shown by reading:** the Playwright specs (keyboard, configuration, incidents) and the accessibility and theming
sweeps (the lane did not run them; CI runs them after the merge); the real `:focus-visible` behaviour in Firefox and Safari; the
screenshot critique of about 15 new tooltip wrappers; the reserved list against the Chrome and Apple pages.

**Layer 3 verdict:** findings — 10 (1 major, re-read); 5 not shown by reading.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` | A claim about an external product cites its source | conforms | `shortcuts.ts:19-20,33,55-57,118,249,431` cite W3C UI Events, WAI-ARIA, WCAG, Chrome and Apple pages; the reserved list against those pages is not shown by reading |
| `AGENTS.md` | Documentation matches the code | deviates (minor) | L2-1 (`README.adoc:210`, `Tooltip.svelte:63-66`), L3-5 |
| `doc/concepts/terms.adoc` | The retired words | conforms | L3-10 is a code identifier |
| the project skill `/audit-notary-design` | a change of the look or interaction goes through the design skill and its screenshot critique | not_shown_by_reading | the critique is not in the landing |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1, L1-2 | info | spec |
| L2-1b stubbed `:focus-visible`; L2-1c hints where the key does not act | info | `components.test.ts` `focusAs`; `shortcuts.ts:487-489` |
| L3-2 Cmd/Ctrl+S swallowed on sheets with no save act | minor | `NewDocumentSheet.svelte:267`, `EntrySheet.svelte:378`, `ConfigurationView.svelte:373` |
| L3-3 StageTabs behaviour change | minor | `shortcuts.ts:426-427,596` |
| L3-4 the cross-tab hooks nothing calls | minor | `shortcuts.ts:354,373` |
| L3-6, L3-7 | minor (lead) | `NavRail.svelte`, `Button.svelte`, `Link.svelte` |
| L3-8, L3-9, L3-10 | info | `shortcuts.ts` |
| tests that cannot fail or are weak: "takes no reserved combination" is redundant (`bind()` throws at import first, `shortcuts.test.ts:80-86`); `shortcutHelp.test.ts:61-88` derives its groups from the function the help renders from; the sheet test for a read-only sheet renders no `AppShell` | minor | the files named |

## Metrics and Anomalies

- Tokens: 36,361,489, a mixed-population figure (dispatched usage plus transcript attribution); the retrospective counts about 6.94M for
  the dispatched part alone and names the 180-second backgrounding of dispatched leaves' Bash calls as the largest cost driver.
- Duration: 93,996 s (about 26 h), most of it waiting for the review quota (about 7 CodeRabbit triggers over about 6 hours).
- Anomalies: the leaves' result-bearing waits were moved to the background at about 180 s, so two automatic-review passes failed
  (`result_bearing_wait_backgrounded`) and two per-plan overrides were set (`review_bot_buffer_seconds` 120,
  `re_review_await_timeout_seconds` 150); three phase-5 envelopes handed builds back for the whole-tree gate (588 s); 3 of 3
  lessons from the retrospective, and 3 earlier ones from lessons-capture (`-010` to `-012`), had unclassified causes; the 13th
  lesson names the 180-second bound (held, below). `archive-plan` had not run when the landing was written.

## Routing and Merge Behavior

- Review: the lane reports CodeRabbit "No actionable comments" on the merged head `29f0d3a` and Sourcery refusing on size; the
  operator's ruling "no need for another coderabbit review" was not needed at the gate. Read back at the provider
  (`runbook_lane review-gate --pr-number 150`): `unresolved_review_threads: 0`, `review_body_findings_total: 0`,
  `review_body_findings_handled: 0`, `merge_allowed: true`. The landing carries `unknown` for all three; `unknown` asserts only that
  nothing was observed, so this is no difference. The CodeRabbit statement itself is third-party text and was not read.
- CI/merge: the merge queue, `ab45d15`; main advanced by three commits (#149, #151, #152) during the run with no overlap, no local
  rebase.
- Sonar: `sonar_open_new_issues=0`, the lane's gate read on the head; four new-code findings in `shortcuts.ts` (S3358, S6353,
  S3776, S7750) were fixed in TASK-18 on the operator's decision "Fix them, then land". Not measured again by this analysis. The
  landing is `complete: false` (`unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`
  missing): the eighth landing of the producer gap.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped — `150`
- [x] row `landing` stamped — `landings/PLAN-12.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-12-keyboard-shortcuts` (already stamped)
- [x] epic.md reconciled: the Escape defect narrowed (not closed); the save-key watch closed; the producer-gap defect gets its eighth recurrence; the queue annotation for PLAN-12
- [x] the lessons: `plan-12-keyboard-shortcuts-013` to `-015` are plan-marshall's, refused by `wrong_store`, held (not archived)
- [x] resume anchor updated; `queue-view.md` regenerated
- [x] the landing message archived, then `archive-plan --plan-id PLAN-12`

## Follow-Ups

Routing applied under the `default` plan profile and the operator's standing rule, decision (ak): only majors, false claims and
cannot-fail tests become deliverables, in an existing STAGED plan with a similar surface; no staged plan claims the keyboard
surface, so the one leftover plan takes them (PLAN-20, `epic.md` § Decisions (ak)).

- **L3-1 (major)** → **PLAN-20**, deliverable 3 (a unit test that fails at `ab45d15`, and the change in `shortcuts.ts`).
- **L2-1, L3-5 (false claims)** → **PLAN-20**, deliverable 4 (the README row, the Tooltip comment and the reserved Alt keys of the design page).
- The design question that the first Escape of a dialog opened by a key dismisses the tooltip of its close act: the tooltip is
  dismissible per WCAG 1.4.13, so this may be intended; the operator decides whether a key-opened dialog should show it
  (`epic.md` Open Defects, narrowed entry).
- Every minor and info above: this record only.
- The lessons `plan-12-keyboard-shortcuts-013` (the real leaf foreground Bash bound), `-014` (`--step-id` on every
  `record-dispatch-boundary`, inline steps unmeasured) and `-015` (`ci checks pull-request-runs` rejects `--plan-id`): plan-marshall's,
  held with the three of PLAN-18 for the operator's route.
