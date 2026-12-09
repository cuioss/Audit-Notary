# PLAN-01: Dialogs save on Cmd+S / Ctrl+S, Return stays free for text areas, a changed dialog asks before it closes

epic: ui-extensibility
workstream: WS-01

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-01-dialog-save-shortcut.md` and is queued as one row file, `queue/PLAN-01.json`, in the epic
> ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "Modal windows: The escape-key work for closing but Enter / return does not save. Either Enter
or command (mac) s for saving. The second is preferred: rationale: So we can use return in the modals as well, e.g. for
textareas. Create a plan for analyzing all modal and adapt them including documentation accordingly."

Today every modal of the web app is the one kit component `web-app/src/lib/components/Dialog.svelte`, a native
`<dialog>` opened with `showModal()`; it handles no key itself — Escape is the browser's native cancel — and it has no
notion of a save act: each host draws its own Cancel and Apply row. After this plan a dialog that has a save act runs
that act on Cmd+S (macOS) / Ctrl+S (other systems), implemented once in `Dialog`, while Return keeps its native meaning
(a line break in a text area). Every dialog is analysed, every one with a save act opts in, the documentation says so,
and tests pin it.

The owner answered on 2026-12-08 (question raised by the orchestrator: "Should a dialog with changes ask before it
closes?"): **"Yes"**. Today Escape closes a dialog through the native `close` event and a row editor's copy is dropped
without a word. After this plan a dialog that holds changes asks before it closes, however it is closed.

## Deliverables

1. **The save key in the dialog kit.** `Dialog.svelte` gains an optional save act a host passes (for example a callback
   with the reference to the button that carries it; the shape is the plan's, kept in `Dialog` per the design skill's
   rule that the dialog contract lives once, in `Dialog`). While the dialog is open and is the TOPMOST dialog:
   - Cmd+S / Ctrl+S (either modifier, no Alt, no Shift — the command palette already accepts either modifier for Ctrl+K,
     `shell/CommandPalette.svelte:156`) does exactly what activating the save act does: the act's own checks run, so a
     row editor with a problem shows it as on a click; a disabled act is not run, the focus moves to it so its reason
     (`Button disabledReason`) is read.
   - The browser's own "save page" is prevented (`preventDefault`) APP-WIDE (owner, 2026-12-09, decision (ad)): in
     every open dialog, with or without a save act, so the shortcut never opens a file dialog over a modal, and on
     every page outside a dialog, where the key does nothing until PLAN-12 binds it on document sheets. One listener
     in the shell (`shell/AppShell.svelte`) does it outside dialogs; `Dialog` does it inside. PLAN-12's shortcut
     registry later takes over this key with its behaviour unchanged.
   - Return is not intercepted by `Dialog`: in a text area it breaks the line; the two dialogs that are a single-line
     `<form>` today (`stepup/StepUpDialog.svelte`, the password; `views/categories/NewCategoryDialog.svelte`, the id)
     keep their native submit on Return — the new-category dialog in addition to the save key; they hold no multi-line
     field (decided by the
     orchestrator 2026-12-08 from the owner's rationale; the plan reverts it only on the owner's word).
   - A dialog stacked over another (the row editor over the configuration form, the step-up dialog over a confirmation)
     handles the key once, in the topmost dialog only; Escape keeps closing only the topmost one, as the native cancel
     does today.
   - The save act carries `aria-keyshortcuts` with both forms (`Meta+S Control+S`); whether a visible key hint is shown
     (and where) is decided in the design skill's critique loop; any visible text is a catalogue key in
     `messages_en.properties` AND `messages_de.properties`.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
2. **Every dialog analysed and adapted.** The plan re-reads the inventory at its base (`grep -rln "<Dialog\b"
   web-app/src`) and records one row per dialog in the pull request body: host, purpose, save act or not, adapted or
   not and why. The inventory at `9a4ceb5` (14 hosts) and the expected outcome:
   - Opt in (they edit and apply): the row editor of `forms/TableField.svelte` / `forms/RowEditor.svelte` ("Apply
     changes", "Add row"); the threat editor of `views/threats/ThreatTable.svelte`; `views/threats/CountermeasureEditor.svelte`;
     `views/samm/EvidenceEditor.svelte`; `views/categories/NewCategoryDialog.svelte`.
   - Do NOT opt in (a confirmation, a danger act or no save act; the key is prevented and does nothing):
     `stepup/StepUpDialog.svelte` (owner, 2026-12-09, decision (q): step-up belongs to Token Sheriff, `AGENTS.md`
     and ADR-0004, so it gains no capability; it keeps Return, and only the kit-wide `preventDefault` reaches it,
     with no change to its own file); `documents/LeaveGuard.svelte`; the leave and retire dialogs of `views/catalogs/EntrySheet.svelte`; the leave dialog
     of `views/directory/ProfileView.svelte`; the erase dialog of `views/directory/PersonsView.svelte`;
     `views/configuration/ExpiredRepositoryDialog.svelte`; the activation confirmation of
     `views/categories/ActivationView.svelte`; the remove dialogs of the three threat/SAMM editors;
     `shell/CommandPalette.svelte`; the "More" dialog of `shell/BottomBar.svelte`. A danger act is never bound to the
     save key.
   - A dialog added after `9a4ceb5` is classified by the same rule.
   - Skills: pm-dev-frontend:javascript
   - Persona: implementer
3. **Tests.** In `web-app/src/lib/components/components.test.ts` (the kit's own test file): Meta+S and Ctrl+S run the
   save act; the browser default is prevented with and without a save act, and on a page with no dialog open; a disabled act is not run and receives the
   focus; Return inside a text area of a dialog breaks the line and runs nothing; in two stacked dialogs only the
   topmost runs its act; Alt+S and Shift+Ctrl+S do nothing. One test per opted-in host that the key applies its edit
   (beside that host's existing tests). One end-to-end check: the key applies a row of a `DataTable` in a real browser
   (Playwright's `ControlOrMeta` modifier, HYPOTHESIS: confirm in Playwright's keyboard documentation before use), in
   the spec that already drives that dialog. The new kit tests fail against `9a4ceb5` (the behaviour is new) and pass at
   the head.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
4. **Documentation.** `doc/concepts/visual-design.adoc` (The Forms, the dialog paragraph; and the keyboard paragraph
   that already names the number keys as "an addition, never the only way"); `doc/specification/web-app.adoc` (a "must"
   line for the save key under the requirement that holds the dialog behaviour — AUN-WEB-2 or AUN-WEB-4, the plan picks
   by where the dialog contract is stated); `web-app/README.adoc` (the Dialog row of the kit table);
   `.claude/skills/audit-notary-design/SKILL.md` (§3 the Dialog rule, §5 the checklist line on shortcuts). Every page
   that describes how a dialog closes or applies says the same thing afterwards (an agreement read over `doc/`,
   `web-app/README.adoc`, `web-e2e/README.adoc` and `.claude/skills/`).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
5. **A changed dialog asks before it closes** (owner, 2026-12-08). `Dialog` learns whether its host holds changes (a
   `dirty` flag or a callback the host passes; the shape is the plan's, kept in `Dialog`). While a dialog holds changes,
   Escape, the close button and Cancel do not close it at once: the dialog asks whether to discard the changes, in the
   app's own confirmation (the wording and the shape — a second stacked dialog or an inline confirmation inside the
   dialog — decided in the design skill's critique loop, following the leave guard `documents/LeaveGuard.svelte` and its
   texts where they fit). Keep editing is the default focus; discarding closes. The native `cancel` event is the hook for
   Escape (MDN, `HTMLDialogElement: cancel event` — the plan cites what it read, including how browsers treat a second
   Escape). A dialog without changes closes at once, as today. The hosts that opt into the save key (deliverable 2) pass
   their change state: the row editor (`touched`, `RowEditor.svelte`), the threat editor, the countermeasure and
   evidence editors, the new-category dialog. Tests: Escape on a changed dialog asks and keeps it open, "discard" closes,
   "keep editing" returns the focus to where it was, an unchanged dialog closes at once, the save key on a changed dialog
   saves without asking; one end-to-end check in the spec of deliverable 3. Documentation in the pages of deliverable 4.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: implementer

## Standing Constraints

- **Design skill first.** Load the project skill `/audit-notary-design` (and the lenses it loads:
  `svelte-core-bestpractices`, `modern-web-guidance` — its dialog and keyboard guidance — and `frontend-design` for the
  critique) before the first edit of a `.svelte` file; its rules win over a lens. The look changes at most by a key
  hint, so the screenshot critique runs for the dialogs that change visibly, or the pull request says none did.
- **Documentation skills** (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`) before the first edit of a page (the rule of `AGENTS.md`).
- Every statement about an external product cites the page it was read at: `KeyboardEvent.metaKey` / `ctrlKey` and
  `preventDefault` of a key event (MDN), `aria-keyshortcuts` (WAI-ARIA 1.2), Playwright's `ControlOrMeta`; a claim the
  source does not carry is not made.
- Every visible text is a catalogue key in both `messages_en.properties` and `messages_de.properties` (German written,
  not translated); `npm run lint`, `npm run check` and `catalogue.test.ts` pass.
- No dependency (no hotkey library); the owner's approval is required for any.
- At most 100 files in the pull request (the plan changes about 30). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider (`coveredCommitId` of CodeRabbit's summary equals the merged head). If it has not, the
  plan stops and reports; an earlier reviewed head is no exemption.
- Sonar: the project analyses its pull requests with Sonar. An open finding is fixed in a pushed commit, or DISMISSED
  ONLY ON THE OPERATOR'S SELECTION — the question tool names each finding key, the progress record records the
  selection as `operator-selected: {issue-key}: {reason}`, and the key is transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  The plan never records a dismissal of its own; the gate reads the open-finding count at the head, `unknown` for a
  failed read and never `0`.

## Done when

- The kit tests of deliverable 3 fail at `9a4ceb5` and pass at the head; the per-host tests and the end-to-end check
  pass at the head.
- The pull request body carries the dialog table of deliverable 2, one row per `Dialog` host at the base.
- No danger act runs on the save key (a test per host that has one shows that the key does nothing there).
- Cmd+S / Ctrl+S never opens the browser's save dialog anywhere in the app (decision (ad)): a shell test with no
  dialog open shows the default prevented.
- `npm run lint`, `npm run check` and `npx vitest run --coverage` of `web-app` pass with the coverage thresholds; the
  declared end-to-end subset passes; the sweeps are left to CI after the merge and the pull request says so.
- The four documents of deliverable 4 state the save key and the question before a changed dialog closes, and the
  agreement read finds no page that says otherwise.
- The tests of deliverable 5 fail at `9a4ceb5` (a changed dialog closes on Escape there) and pass at the head.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `Dialog.svelte` is a native `<dialog>` opened with `showModal()` (line 55), with `onclose` as the one close
  path (line 86) and no key handler; read at `9a4ceb5`.
- OBSERVED: 14 files host a `Dialog` (`grep -rln "<Dialog\b" web-app/src --include=*.svelte` at `9a4ceb5`): the ones
  listed in deliverable 2.
- OBSERVED: `StepUpDialog.svelte` and `NewCategoryDialog.svelte` wrap their fields in a `<form onsubmit>`; the row
  editor, the threat, countermeasure and evidence editors are not forms, and the threat and countermeasure editors hold
  a `TextArea` (read by the decompose leaf at `9a4ceb5`).
- OBSERVED: the only global key handler is the command palette's Ctrl/Cmd+K (`CommandPalette.svelte:156`); the SAMM
  sheet's number keys ignore a modifier (`PracticeSheet.svelte:301`).
- OBSERVED: the design skill decided "no `<form>` whose Enter sends a signed save" for document sheets
  (`.claude/skills/audit-notary-design/SKILL.md:58-59`); this plan leaves document sheets alone.
- HYPOTHESIS: a stacked dialog is a DOM descendant of the dialog under it in at least one host (the row editor in the
  configuration form), so a key handler on the lower dialog would see the event too — confirm/refute at
  `forms/TableField.svelte` and `views/configuration/ConfigurationView.svelte` (verify-at-outline); the topmost-only test
  of deliverable 3 holds either way.
- HYPOTHESIS: `preventDefault` on the keydown of Cmd/Ctrl+S suppresses the browser's save dialog in Chromium, Firefox
  and WebKit — confirm against MDN / the browsers' documentation (verify-at-outline); when a browser cannot be
  prevented, the plan says so in the documentation instead of claiming it.
- Verify-first clause: before scoping, the plan re-runs the `<Dialog` inventory at its base and re-reads each host; a
  dialog whose premise changed (a new one, a removed one, a form that gained a text area) is classified anew.

## Expected Surface

- OBSERVED: `web-app/src/lib/components/Dialog.svelte`
- OBSERVED: `web-app/src/lib/shell/AppShell.svelte`
- OBSERVED: `web-app/src/lib/shell/shell.test.ts`
- OBSERVED: `web-app/src/lib/components/components.test.ts`
- OBSERVED: `web-app/src/lib/forms/TableField.svelte`
- OBSERVED: `web-app/src/lib/forms/RowEditor.svelte`
- OBSERVED: `web-app/src/lib/views/threats/ThreatTable.svelte`
- OBSERVED: `web-app/src/lib/views/threats/CountermeasureEditor.svelte`
- OBSERVED: `web-app/src/lib/views/samm/EvidenceEditor.svelte`
- OBSERVED: `web-app/src/lib/views/categories/NewCategoryDialog.svelte`
- OBSERVED: `web-app/src/lib/forms/table.test.ts`
- OBSERVED: `web-app/src/lib/views/threats/editors.test.ts`
- HYPOTHESIS: `web-app/src/lib/views/samm/sheets.test.ts` (verify-at-outline: the file exists; whether the evidence editor's tests are in it)
- HYPOTHESIS: `web-app/src/lib/views/categories/definitions.test.ts` (verify-at-outline: the file exists; whether the new-category dialog's tests are in it)
- HYPOTHESIS: `web-app/src/setupTests.ts` (verify-at-outline: only if the jsdom dialog shim needs the key)
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-e2e/tests/configuration.spec.js` [append]
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`
- HYPOTHESIS: `web-app/src/lib/documents/LeaveGuard.svelte` (verify-at-outline: only if its texts or shape are shared with the dialog's question)

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-06 (`ThreatTable.svelte`, `CountermeasureEditor.svelte`); the gate sequences them.
- Adjacent to: PLAN-12 (keyboard shortcuts for the core interactions) builds on the save key and runs after this plan.
  Document sheets keep their save in the status act.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-01-dialog-save-shortcut.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
