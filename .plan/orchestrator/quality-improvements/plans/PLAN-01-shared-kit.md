# PLAN-01: Shared kit — focus, announcements, dialogs, forced colours, tokens and idiom

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-01-shared-kit.md` and is queued as one row file, `queue/PLAN-01.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

Fix the kit-side findings of the web-app UI audit of 2026-11-29 (taken at `81b5694`; `web-app/` unchanged up to
`b540cbe`) in the components, shell, templates, form kit, styles and lint of `web-app/`, and give the views what the
follow-up plans need: a `focusAfter` helper, a persistent shell announcer, bar-height and target-size tokens, a Link
target prop, a TextField `url` type, and props or custom properties instead of `:global` reach-ins. Each finding below
carries its audit id, the cited place, what is wrong and the change; the full audit row is in
`.plan/orchestrator/quality-improvements/sources/ui-audit-2026-11-29.md`.

## Deliverables

1. **Focus and announcement infrastructure.**
   - New helper `focusAfter(next, fallback)` that runs after `await tick()` and focuses the first element that still
     exists (the pattern `ConflictPanel` and `DataTable` already use), with a unit test. PLAN-03 and PLAN-04 call it.
   - UA-039 `components/Notice.svelte:40` — a live notice gets `role=status` in the same render that inserts its text
     (161 `<Notice` uses), so it is often not announced. Add a persistent polite (and an assertive) region in the shell
     (`shell/AppShell.svelte`) that live notices write to. Design question 7 (decided 2026-11-29): this announcer is the one
     place announcements live, and it speaks END STATES ONLY. `components/SaveState.svelte:44` stays visible but is no
     longer `role="status"`: "Saved for you", "Saved for everyone" and a failed save go through the announcer, the
     in-between states ("Changed", "Keeping it for you") are not spoken. `templates/TriagePage.svelte:80` does not
     announce an object when it has moved focus to the object's heading for a change the person caused. A region
     inside an open modal dialog (`shell/CommandPalette.svelte:243`) stays local, because a modal makes the shell
     inert. PLAN-03 and PLAN-04 move their sheets' own status lines onto the announcer.
   - UA-043 `components/TextField.svelte:67` — marks beside pickers (Retired, Not found, Unknown person, Stored as) are
     outside `aria-describedby`; also `components/Select.svelte`, `forms/CatalogPicker.svelte:116`,
     `forms/PersonPicker.svelte:134`, `forms/DocumentRefField.svelte:58`. Add the after-slot id.
   - UA-041 (kit part) `forms/PersonPicker.svelte:149` — filtering changes the options silently; announce a debounced
     polite count or a no-match sentence through the announcer.
   - UA-102 `components/Button.svelte:76` — `aria-busy` on a button is not announced and a busy button swallows clicks
     silently; use `aria-disabled` while busy and keep it focusable.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **Dialog contract and one confirmation layout.**
   - UA-024 `components/Dialog.svelte:42` — `showModal` focuses the header close button: the step-up dialog
     (`stepup/StepUpDialog.svelte:80`) opens on Cancel instead of the password field, row editors open on close. Add an
     `initialFocus` prop (or honour `autofocus` in consumers) and set it in StepUpDialog (focus only — step-up belongs
     to Token Sheriff, ADR-0004, no new capability) and in the row editors.
   - UA-025 `components/Dialog.svelte:36` — the close button calls `handleClose`, then the native `close` event calls
     it again, so `onclose` runs twice. The button calls `element.close()` only; the `close` event is the single path.
   - UA-026 `components/Dialog.svelte:51` — scrolling past a short modal scrolls the page behind it.
     `overscroll-behavior: contain` on `dialog:modal` and `::backdrop` (progressive enhancement; limited on Safari).
   - UA-027 `components/Dialog.svelte:42` — `aria-label` repeats the visible h2; give the h2 an id and use
     `aria-labelledby`.
   - UA-028 `forms/TableField.svelte:208` — the remove dialog puts ghost Cancel then the danger act,
     `documents/LeaveGuard.svelte:58` puts secondary Stay then the danger act with another gap. One confirmation
     layout for both.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **Forced colours.** One forced-colors block per component plus the transparent-outline focus fallback
   (`styles/base.css`), mirroring `shell/NavRail.svelte:218`; checked with Playwright forced-colors emulation.
   - UA-018 `components/Icon.svelte:42` — icons are `background-color: currentcolor` through a mask and vanish under
     forced colours: `forced-color-adjust: none` on `.ui-icon` (with `currentcolor` mapped to CanvasText).
   - UA-019 `components/Toggle.svelte:50` — on and off are background colours only: thumb CanvasText, checked track
     Highlight.
   - UA-020 `components/SegmentedControl.svelte:77` — choice and focus are background and box-shadow: transparent
     outline on `:has(input:focus-visible)`, chosen option outlined Highlight.
   - UA-021 `components/AnswerScale.svelte:144` — focus is only a box-shadow: transparent outline for focus, the
     chosen answer marked by border so that it differs from focus.
   - UA-022 `components/RowLink.svelte:54` — the selected row is an inset shadow and a background: forced-colors
     outline or `border-inline-start` Highlight.
   - UA-023 `shell/BottomBar.svelte:102` — the active lens is an inset shadow plus colour: mirror NavRail.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:css
   - Persona: implementer
4. **Tokens, shell geometry, assets and lint.**
   - UA-031 `shell/TopBar.svelte:93` — sticky 56 px top bar (and `shell/BottomBar.svelte:75`) with no scroll-padding:
     Shift+Tab scrolls a focused link under the bar. A bar-height token in `styles/tokens.css`, and
     `scroll-padding-block` on `html` from it.
   - UA-034 `components/Sheet.svelte:84` — the sticky status band uses `56px` while the phone top bar measures 61 px;
     use the bar-height token in TopBar, Sheet and `templates/TriagePage.svelte:204`.
   - UA-032 (kit part) `components/Toggle.svelte:82` — target rules switch at 599 px while the phone is below 768 px
     (`styles/tokens.css:378`): one target-size token and one phone breakpoint in `Toggle`, `SegmentedControl:89`,
     `forms/ResolvedValue.svelte:158`, `components/SheetHead.svelte`. The trigger is the phone width OR a coarse pointer
     (`(max-width: 767px), (pointer: coarse)`; design question 2, decided 2026-11-29), so touch tablets and laptops get
     44 px targets and a narrow desktop window stays compact; state it in `visual-design.adoc` and the design skill
     § 3 *Forms* and § 5 *Accessibility checklist*, which today tie the targets to the phone width.
   - Design question 4 (decided 2026-11-29): `shell/TopBar.svelte:103-104` becomes opaque —
     `background-color: var(--color-bg-app)`, no `backdrop-filter` — so the contrast pairs already tested in
     `styles/tokens.test.ts` cover the bar; state it in `visual-design.adoc` if the bar is described there.
   - Design question 3 (decided 2026-11-29): the design skill § 3 *Motion* and `visual-design.adoc` name hover feedback
     as allowed motion — "and the colour answer to a pointer (hover, press), at `--duration-fast`"; the four colour
     fades stay as they are.
   - UA-033 (kit part) — add a `--target-min` token and a Link prop for the phone target; the views drop their
     `:global(a.link)` overrides in PLAN-03 and PLAN-04.
   - UA-035 `shell/AppShell.svelte:95` — `100vh` (also `:104`, `shell/GateFrame.svelte:33`,
     `shell/NavRail.svelte:89`, `routes/+layout.svelte:121`) beside `100dvh` elsewhere: use `100dvh` / `100svh`.
   - UA-036 `templates/DashboardPage.svelte:66` — phone inset 12 px while the shell notices use 16 px: one phone inset.
   - UA-037 (kit part) / UA-038 `components/Sheet.svelte:33` — the sheet measures its width with `bind:clientWidth`
     and a class, yet about 14 rules inside sheets use viewport queries. Make the sheet record a size container
     (`container-type`) and move the kit rules to `@container` (`components/DeadlineClock.svelte:140`,
     `components/SheetHead.svelte:158`, `components/StageTabs.svelte:192`); the views follow in PLAN-03/PLAN-04.
   - UA-111 `brand/MascotFigure.svelte:35` — the 384×576, 314 KB PNG has no size, so the empty Due list and the welcome
     shift: `width`, `height`, `decoding="async"`, and a WebP.
   - UA-112 `styles/base.css:9` — `font-display: swap` without metric-matched fallbacks: add `size-adjust` /
     `font-size-adjust` fallback faces (progressive enhancement).
   - UA-113 `components/AnswerScale.svelte:189` — 10–11 px font sizes below `--text-xs` ignore the root size (also
     `components/Avatar.svelte:40`, `components/SeriesChart.svelte:240`): tokens.
   - UA-114 `web-app/.stylelintrc.json:3` — stylelint does not ban `color-mix` (`shell/TopBar.svelte:103` uses one —
     see design question 4), `outline: 0`, `transition: all`, literal `z-index`, px font sizes: extend the disallowed
     lists; a deliberate exception carries a disable comment with its reason.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:css, pm-dev-frontend:lint-config
   - Persona: implementer
5. **Component states, charts and semantics.**
   - UA-092 `components/AnswerScale.svelte:74` — a released scale dims the other answers to 0.55 opacity (about 2.8:1)
     and a null value disables all radios: a muted token without opacity, `aria-readonly`.
   - UA-101 `components/Button.svelte:163` — `btn--danger` is the only variant without hover: danger hover token.
   - UA-103 `components/Toggle.svelte:30` — `invalid` sets `aria-invalid` only: draw the danger border like the other
     fields.
   - UA-104 (kit part) — TextField has no `url` type: add it (PLAN-04 uses it in EvidenceEditor).
   - UA-051 `components/Chip.svelte:32` — `overflow-wrap: anywhere` by default breaks ids: `normal` by default with an
     opt-in breakable variant (views patch it today, e.g. `views/directory/ImportView.svelte:590`).
   - UA-086 `components/Dumbbell.svelte:203` — the level-2 font-size rule is overridden by the later combined rule
     (`:216`): reorder.
   - UA-087 `components/MaturitySeal.svelte:191` — the viewBox rosette scales 11 px labels to about 8.5 px on a phone:
     counter-scale the labels (the alternative, recording the seal as an exception, is the operator's).
   - UA-088 `components/TrendLine.svelte:82` — axis titles are not thinned: use `thinTicks` as SeriesChart does.
   - UA-091 `components/SeriesChart.svelte:57` — below 240 px the chart falls back to W=560 and is scaled as a whole
     (also `components/TrendLine.svelte:34`): draw at the measured width.
   - UA-094 `forms/AsciiDocView.svelte:48` — the preview disappears on each keystroke: keep the last nodes while
     rendering, `aria-busy` on the region.
   - UA-095 `templates/TriagePage.svelte:201` — no h1 at the list level of a triage page (column heads are h2 in
     `components/ColumnHead.svelte:28`): an h1 for the page or the last column head.
   - UA-096 `components/GridTable.svelte:84` — stacked rows keep the thead in the accessibility tree and speak
     `data-label`: `display: none` on the thead inside the container query.
   - UA-098 `forms/AsciiDocField.svelte:48` — each field adds a section named Preview: a `div`, or "Preview of {label}".
   - UA-099 `forms/sanitize.ts:49` / `forms/SafeNodes.svelte:26` — rendered AsciiDoc keeps h2 among the form sections:
     a heading offset.
   - UA-107 `shell/NavRail.svelte:67` — "Expand navigation" plus pressed contradict: fixed label with pressed.
   - UA-108 `shell/NavRail.svelte:79` — the navy rail inherits `color-scheme: light`: `.rail { color-scheme: dark }`.
   - UA-109 `shell/NavRail.svelte:34` — collapsed labels are `display: none` and the name falls back to `title`:
     sr-only label.
   - UA-110 `templates/TriagePage.svelte:201` — the first list column may clip the inline-start of the RowLink focus
     ring (not reproduced at 1440): check at 390 and 1024; pad or inset the ring if it clips.
   - UA-073 `views/SettingsView.svelte:49` — the Deutsch and English options carry no `lang`; add `lang` to the
     choices of `components/ChoiceGroup.svelte:5` and set it in SettingsView.
   - Design question 9 (decided 2026-11-29): a `CheckboxGroup` member of the closed vocabulary for a multi-select —
     `fieldset` and `legend`, native checkboxes, the label as the target (44 px under the target-size token),
     forced-colours — with its test, entered in `visual-design.adoc` and the design skill § 2 *Before you design*. PLAN-04 uses it for the
     STRIDE kinds (UA-053).
   - Design question 18 (decided 2026-11-29): a heading variant of `components/Disclosure.svelte` — a heading (level
     as a prop) that wraps a button with `aria-expanded` and `aria-controls`, the content still drawn while folded —
     so a folded section keeps its place in the heading outline. PLAN-03 uses it in
     `views/categories/CategoryEditorView.svelte:338`.
   - Design question 5 (decided 2026-11-29): the design skill § 3 *The mascot* and `visual-design.adoc` gain "nor
     beside an attention notice"; PLAN-03 applies it in DueView and SignedOutView.
   - UA-123 `templates/ObjectPage.svelte:61` — unused template (only `templates/templates.test.ts` imports it) with a
     sans h1: remove it and its test case.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
6. **Svelte idiom and a styling API in the kit** (no behaviour change).
   - UA-052 (kit part) — 134 `:global(.btn|.chip|.link…)` overrides in 49 files reach into component classes. Give
     Button, Chip, Link, Stepper and Notice props or custom properties for what views change, and remove the reach-ins
     in the kit files (`components/ColumnHead`, `components/EmptyState`, `components/Notice`, `components/Stepper`,
     `forms/DataTable`, `forms/ResolvedValue`, `shell/CommandPalette`, `shell/TopBar`, `templates/TriagePage`). The view
     files follow in PLAN-03/PLAN-04.
   - UA-116 `forms/DocumentRefField.svelte:34` — `text` is copied from `value` in an effect: writable `$derived`.
   - UA-117 (kit part) `forms/SchemaForm.svelte:102` — state synced from props in an effect: writable `$derived`.
   - UA-118 (kit part) — effects that push state or reset on open: `shell/CommandPalette.svelte:61`;
     `routes/+layout.svelte:65` sets `document.title` in an effect — use `<svelte:head>`.
   - UA-119 (kit part) — `class:` directives in the kit files (components, forms, shell, templates): `class={[...]}`.
   - UA-120 `components/FilePicker.svelte:36` — `bind:this` refs declared `$state` and never read reactively (also
     `components/TextArea.svelte:52`, `components/StageTabs.svelte:60`): plain `let`.
   - UA-122 `shell/TopBar.svelte:55` — breadcrumb keyed by index: key by href.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer

Done when:
- Each finding above has a test that fails without its change: a Vitest test beside the component, or a `web-e2e`
  Playwright check where only rendering shows it (focus, forced-colors emulation, phone geometry at 390 and 1024).
- `focusAfter`, the shell announcer, the bar-height and target-size tokens, the Link target prop and the TextField
  `url` type exist, are documented in `doc/concepts/visual-design.adoc` (and the `audit-notary-design` skill where it
  lists the kit), and have tests.
- The quality gate and the e2e build pass (canonical commands of `CLAUDE.md`).
- The `audit-notary-design` checklist and screenshot critique ran over the changed components in en/de, light/dark,
  1440/390.
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).

## Standing Constraints

- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (rules,
  checklist, screenshot critique); read `doc/concepts/visual-design.adoc` before changing a token or a component.
- No new dependency (npm or Maven) without the owner's approval.
- Every new or changed text is a catalogue key in both `web-app/src/main/resources/META-INF/audit-notary/messages/
  messages_en.properties` and `messages_de.properties`; no sentence glue in code.
- The app declares no browser-support target: a feature with limited Baseline availability is progressive enhancement
  only (named in the code comment).
- Login, session and step-up belong to Token Sheriff (`AGENTS.md`, ADR-0004): StepUpDialog changes its initial focus
  only.
- No pull request changes more than 100 files (owner's rule): if the change set nears it, ship stacked PRs by
  deliverable group, each green on its own; documentation and skill changes go in their own PR.
- Build and test only through the canonical commands of `CLAUDE.md`.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an
  open Sonar finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the
  question tool names each finding key, the progress record records the selection as
  `operator-selected: {issue-key}: {reason}`, and the chosen key is transmitted through the plan-less
  transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key}
  --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own, and
  `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a
  silent pass. The merge gate reads the open-finding count at the head — `0` confirmed, or every
  remaining finding's key selected by the operator — and an `undecidable` read blocks.

## Claim Labels

- OBSERVED: every file:line cited in the Deliverables was read at `b540cbe` and shows the code the audit describes
  (e.g. the double close path) — read at `web-app/src/lib/components/Dialog.svelte` § `handleClose`
- OBSERVED: `web-app/` has no change between the audit commit `81b5694` and `b540cbe` — read at `git diff --stat
  81b5694..b540cbe -- web-app` § (empty)
- OBSERVED: 134 `:global(.btn|.chip|.link…)` overrides in 49 files — read at `web-app/src/lib/components/Button.svelte`
  § `.btn` (grep over `web-app/src` at `b540cbe`)
- OBSERVED: `100vh` appears in five rules with no `dvh` fallback pair — read at
  `web-app/src/lib/shell/AppShell.svelte` § `.app-shell`
- OBSERVED: `ObjectPage` is imported only by its test — read at `web-app/src/lib/templates/templates.test.ts` §
  `ObjectPage`
- HYPOTHESIS: the focus and announcement mechanisms of UA-024, UA-039, UA-041, UA-043 and UA-102 were reasoned or
  rendered by the audit, not re-rendered here — confirm/refute at `web-app/src/lib/components/Notice.svelte` § `role`
  (verify-at-outline)
- HYPOTHESIS: UA-110 (clipped focus ring) was not reproduced at 1440 — confirm/refute at
  `web-app/src/lib/templates/TriagePage.svelte` § `.triage__column--list` (verify-at-outline)
- Verify-first clause: before scoping, re-read each cited line at the plan's base commit; a finding whose code moved
  or no longer shows the defect is dropped from the plan and named in the PR body.

## Expected Surface

- OBSERVED: `web-app/src/lib/components/`
- OBSERVED: `web-app/src/lib/shell/`
- OBSERVED: `web-app/src/lib/templates/`
- OBSERVED: `web-app/src/styles/`
- OBSERVED: `web-app/.stylelintrc.json`
- OBSERVED: `web-app/src/lib/brand/MascotFigure.svelte`
- OBSERVED: `web-app/src/lib/documents/LeaveGuard.svelte`
- OBSERVED: `web-app/src/lib/stepup/StepUpDialog.svelte`
- OBSERVED: `web-app/src/lib/views/SettingsView.svelte`
- OBSERVED: `web-app/src/routes/+layout.svelte`
- OBSERVED: `web-app/src/lib/forms/TableField.svelte`
- OBSERVED: `web-app/src/lib/forms/CatalogPicker.svelte`
- OBSERVED: `web-app/src/lib/forms/PersonPicker.svelte`
- OBSERVED: `web-app/src/lib/forms/DocumentRefField.svelte`
- OBSERVED: `web-app/src/lib/forms/AsciiDocField.svelte`
- OBSERVED: `web-app/src/lib/forms/AsciiDocView.svelte`
- OBSERVED: `web-app/src/lib/forms/sanitize.ts`
- OBSERVED: `web-app/src/lib/forms/SafeNodes.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaForm.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaField.svelte`
- OBSERVED: `web-app/src/lib/forms/DataTable.svelte`
- OBSERVED: `web-app/src/lib/forms/ResolvedValue.svelte`
- OBSERVED: `web-app/src/lib/forms/ReadValue.svelte`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`
- HYPOTHESIS: `web-app/src/lib/focus.ts` — new file for `focusAfter`; its location is the plan's choice
  (verify-at-outline)
- HYPOTHESIS: `web-e2e/` — Playwright checks for focus, forced colours and phone geometry; confirm/refute at
  `web-e2e/pom.xml` § `e2e` profile (verify-at-outline)
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-02 (`forms/PersonPicker.svelte`, `forms/ReadValue.svelte`, both message catalogues)
- Adjacent to: the view files that carry the view-side parts of UA-032, UA-033, UA-037, UA-052, UA-117, UA-118 and
  UA-119 — owned by PLAN-03 and PLAN-04, untouched here except `views/SettingsView.svelte` (UA-073).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-01-shared-kit.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
