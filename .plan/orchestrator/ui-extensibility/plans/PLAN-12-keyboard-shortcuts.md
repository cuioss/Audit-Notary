# PLAN-12: Keyboard shortcuts for the core interactions — an assessment, a sensible set, one place that lists them

epic: ui-extensibility
workstream: WS-07

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-12-keyboard-shortcuts.md` and is queued as one row file, `queue/PLAN-12.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "As follow-up to the cmd / ctrl save: all core interactions must have a corresponding shortcut.
Make a full assessment for all corresponding buttons and provide the shortcuts. It must be convenient to work with the
keyboard. But do not overdo it, make sensible selections."

Today (`9a4ceb5`) the app has three keyboard aids: Cmd+K / Ctrl+K opens the command palette
(`shell/CommandPalette.svelte:156`); the number keys answer a question on the SAMM practice sheet, with a switch that
shows the key hints (`views/samm/PracticeSheet.svelte:70-75`, `:337`; `doc/concepts/visual-design.adoc` § Accessibility:
"the number keys are an addition, never the only way"); the arrow keys move between stage tabs
(`components/StageTabs.svelte:86`). PLAN-01 adds Cmd+S / Ctrl+S in dialogs. There is no registry of shortcuts and no
place that lists them.

After this plan the core interactions of the app have shortcuts chosen from an assessment, they are declared in one
registry of the kit, shown where the action is (`aria-keyshortcuts`, and a visible hint where the design skill decides
one), listed in one help the user can open from the keyboard, and they never collide with the browser, the operating
system, a screen reader or typing in a field.

## Deliverables

1. **The assessment.** The plan walks every lens and records every button and act a user repeats in daily work —
   per lens: create (new assessment, new risk, new incident, new document, new entry), save and the status acts of a
   document sheet (submit for review, release/version, edit again), next/previous item in a list or a practice, switch
   view (seal/table), open search, go to a lens, close/back, and the acts of the dialogs — with how often it is used and
   whether a shortcut is worth having. **Decided by the owner (2026-12-09, decision (ad)):** on a document sheet
   Cmd+S / Ctrl+S saves, only when the sheet holds changes, and never runs a status act (submit for review, release);
   the assessment records it as decided, not weighed. The outcome is a table (act, place, shortcut or none, why) in the pull request
   and in the documentation; "do not overdo it": the set is small (the plan aims at about a dozen bindings plus the
   existing ones) and every binding has a reason.
   - Skills: pm-documents:ref-documentation
   - Persona: implementer
2. **The rules and the registry.** One registry in the kit (a module beside the components) that holds every binding
   with its scope (global, a lens, a sheet, a dialog), its label key, and its handler; one listener per scope; the
   registry gives the visible hint (⌘ on macOS, Ctrl elsewhere) and `aria-keyshortcuts`. Rules the plan states and
   cites: a binding never fires while the focus is in a text field unless it carries a modifier (Cmd/Ctrl, Alt); a
   single-character binding is either absent or can be turned off or remapped, or is active only while its component
   has focus (WCAG 2.1 success criterion 2.1.4 _Character Key Shortcuts_ — the plan cites the understanding document);
   no binding takes a browser's or operating system's reserved combination the plan lists with its source (for example
   Cmd/Ctrl+N, +T, +W, +L, +R, +F); a sequence such as `g` then a letter for "go to a lens" is allowed only under the
   2.1.4 rule. The command palette, the number keys, the stage tabs and PLAN-01's save key (in dialogs, with its
   app-wide prevention of the browser's "save page") move into the registry with their behaviour unchanged (owner,
   2026-12-09, decision (ad)), so the help lists them all.
   **Carried from PLAN-01's landing (L3-3, operator 2026-12-11):** the save-key predicate, today written twice
   (`Dialog.svelte:182-189` and `AppShell.svelte:64-75`) and matching `event.key` only, lives once in the registry; the
   plan decides key against code for a non-Latin layout and says why.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **The bindings and their hints.** The set of deliverable 1 implemented through the registry; every act with a
   binding carries `aria-keyshortcuts`, and its tooltip (PLAN-11's, where it has landed — otherwise the visible hint the
   design skill decides) names the keys; the command palette shows each command's binding beside it. A disabled act's
   binding does nothing but move the focus to it, as PLAN-01's save key does.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The help.** One help listing every binding for the current place, grouped by scope, opened from the keyboard (the
   plan chooses the key under the rules of deliverable 2; `?` is the convention the plan weighs against 2.1.4) and from
   the command palette; it is a kit `Dialog`. The key-hints switch of the practice sheet stays or becomes a general
   setting — the plan decides with the design skill and says why.
   - Skills: pm-dev-frontend:javascript
   - Persona: implementer
5. **Tests and documentation.** (Carried from the landings of PLAN-01 and PLAN-13, operator 2026-12-11: tests for Return
   in a text area and for the `isComposing` guard of `Dialog.svelte`, for the save key inside a removal question, and
   for what the root layout hands the shell — `profileOpen` reaches the account link as `aria-current`, in
   `shell.test.ts` mounting `AppShell`, so the mapping row `web-app/src/lib/` to `web-app/src/routes/` is borne out.)
   Registry tests (scope, no firing in a text field without a modifier, no reserved
   combination, the platform hint, turning a character key off), one test per binding that it runs its act, the help's
   content against the registry; an end-to-end check that drives one workday path by keyboard only (open search, go to a
   lens, create, save, close). Documentation: `doc/concepts/visual-design.adoc` (the keyboard section: the table of
   bindings), `doc/specification/web-app.adoc` (the shortcut requirement), `web-app/README.adoc`, the design skill
   (the rule for a new act: decide on a binding through the registry or record why none).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: module-tester

## Standing Constraints

- **Runs after PLAN-01** and builds on its save key; the save key and the dialog question are PLAN-01's and are not
  re-implemented.
- **Design skill first** (`/audit-notary-design` with `modern-web-guidance` — its keyboard guidance — and
  `frontend-design`) before the first `.svelte` edit; the screenshot critique runs for the help and the hints.
- Every statement about an external standard or product cites the page it was read at (WCAG 2.1 SC 2.1.1 and 2.1.4,
  WAI-ARIA `aria-keyshortcuts`, the browsers' and operating systems' reserved shortcuts, MDN `KeyboardEvent`).
- Every visible text is a catalogue key in both languages; German written, not translated. Key names follow each
  platform's convention.
- No dependency (no hotkey library). At most 100 files per pull request; if exceeded, the registry and the help first,
  the bindings per lens after. Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; a pull request goes to the merge
  queue only when its checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS MERGED, read at
  the provider; otherwise the plan stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- The assessment table is in the pull request and the documentation; every binding has a reason.
- The registry and binding tests fail at the plan's base (the registry is new) and pass at the head; Cmd/Ctrl+K, the
  number keys, the stage tabs and the dialog save key behave as before (their existing tests hold).
- On a document sheet Cmd/Ctrl+S saves a changed sheet, does nothing on an unchanged one, and never submits or
  releases (a test each).
- The keyboard-only end-to-end path passes.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) pass; the declared end-to-end subset passes;
  the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `CommandPalette.svelte:156` opens on Ctrl+K or Meta+K; `PracticeSheet.svelte` keeps the key hints in
  `audit_notary_key_hints` (`:70`) and listens on the window (`:337`); `StageTabs.svelte:86` moves on keys — read at
  `9a4ceb5`.
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: CommandPalette.svelte:156,173; PracticeSheet.svelte:70,337; StageTabs.svelte:86 unchanged
- OBSERVED: `doc/concepts/visual-design.adoc:588-589` states "The keyboard reaches everything; the number keys are an
  addition, never the only way."
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: visual-design.adoc:628 has the sentence verbatim (moved from 588-589)
- HYPOTHESIS (re-grounded 2026-12-11 at `551779d`, cleanup: refuted — PLAN-01 added a fourth window-level key listener,
  `shell/AppShell.svelte:78` `<svelte:window onkeydown={handleSaveKey}>`, and `components/Dialog.svelte:185-261` handles
  the save key and Escape on its element; `Combobox.svelte:260,411` has element-level handlers; the registry replaces or
  wraps all of them): no other window-level key listener exists (`grep -rln keydown web-app/src/lib` lists the three files
  above) — confirm at the plan's base, after PLAN-01 (verify-at-outline).
  - verdict: contradicted | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: yes | evidence: AppShell.svelte:78 is a fourth window listener (PLAN-01 save key); Dialog.svelte:185-261 and Combobox element handlers; claim text annotated
- Verify-first clause: the plan re-reads PLAN-01's merged save key and dialog contract before designing the registry.
  - verdict: corroborated | checked_at: 551779d | by: ui-extensibility/cleanup | rescoped: n/a | evidence: PLAN-01 merged as 8c9ac49 (#131); AppShell handleSaveKey and Dialog handleKeydown exist

## Expected Surface

- HYPOTHESIS: `web-app/src/lib/components/shortcuts.ts` (verify-at-outline: new file; the name and place are the plan's)
- HYPOTHESIS: `web-app/src/lib/components/ShortcutHelp.svelte` (verify-at-outline: new file)
- OBSERVED: `web-app/src/lib/shell/CommandPalette.svelte`
- OBSERVED: `web-app/src/lib/shell/AppShell.svelte`
- OBSERVED: `web-app/src/lib/shell/search.test.ts`
- OBSERVED: `web-app/src/lib/shell/shell.test.ts`
- OBSERVED: `web-app/src/lib/views/samm/PracticeSheet.svelte`
- OBSERVED: `web-app/src/lib/components/StageTabs.svelte`
- OBSERVED: `web-app/src/lib/components/Dialog.svelte`
- OBSERVED: `web-app/src/lib/components/Button.svelte`
- OBSERVED: `web-app/src/lib/components/components.test.ts`
- HYPOTHESIS: `web-app/src/lib/views/` (verify-at-outline: the sheets and lists whose acts get a binding)
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- HYPOTHESIS: `web-e2e/tests/keyboard.spec.js` (verify-at-outline: new spec, or an existing one that owns the path)
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`

## Dependencies and Sequencing

- Depends on: PLAN-01
- Overlaps with: PLAN-11 (tooltips name the keys; `components.test.ts`, docs, the design skill), PLAN-13 (the top bar),
  PLAN-04 (the combobox's keys stay the pattern's, not the registry's).
- Adjacent to: PLAN-03 (configured lenses: "go to a lens" bindings must follow configured entries — the registry
  takes the rail's items, not a fixed list).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-12-keyboard-shortcuts.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
