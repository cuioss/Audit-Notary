---
name: audit-notary-design
description: Design and change the look or the interaction of the Audit Notary web app — tokens, components, page templates, views, charts, copy — within its visual language "The Register" (sheet and margin, the seal, the daybook, the file-drawer columns). Covers the three lenses it loads (svelte-core-bestpractices, modern-web-guidance, frontend-design) and which rule wins, the rules a change must keep, the copy rules, the accessibility checklist and the screenshot-critique loop against the scenario mock. Use before writing or restyling any part of web-app/src.
user-invocable: true
allowed-tools: Bash, Read, Edit, Write, Grep, Glob, Skill
---

# Audit Notary Design Skill

The reasoning is `doc/concepts/visual-design.adoc`; this skill is how to work with it. The structure of the app (shell,
templates, closed vocabulary, tag grammar, column engine) is that of `pm-web-app`; the look is Audit Notary's own.
Read the concept first, then the component you are about to change, then load the lenses of §1 that the work needs.

## 1. The lenses

This skill holds what is particular to Audit Notary. What holds for any Svelte app or any web page is in three skills,
loaded at the step that needs them; this skill does not repeat their rules. What each covers below is read from the
skill's own `SKILL.md` (`svelte-core-bestpractices` and `frontend-design` as installed for Claude Code; `modern-web-guidance`
at version 1.0.2, see `doc/development/modern-web-guidance.adoc`).

| Skill | Load it | It decides |
|---|---|---|
| `svelte-core-bestpractices` | before writing or changing a `.svelte` or `.svelte.ts` file | the runes (`$derived` rather than an `$effect` that copies state, `$state` only for what is read reactively), events, keyed `{#each}`, styling a child through custom properties, the legacy features to avoid |
| `modern-web-guidance` | before building on a platform feature: a dialog, the focus after an act, a live region, a form and its validation, tabs, a disclosure, a layout by the width of its container, forced colours, dark mode, motion, dates and time zones, sanitizing | the native pattern and its fallbacks: `search` once per feature, then `retrieve` the guide together with the discipline guide it belongs to (`html`, `accessibility`, `forms`, `css`) |
| `frontend-design` (the plugin skill `frontend-design:frontend-design`) | in the screenshot critique (§6) | the tells of a template default, read against The Register |

How the lenses are used:

- The rules of the repository win: `AGENTS.md`, `doc/concepts/visual-design.adoc`, `doc/specification/web-app.adoc`
  (AUN-WEB) and this skill. Advice of a lens that disagrees with them is not followed; the disagreement is a design
  question for the owner, named in the hand-over and never settled in the code on the side. Until the owner decides, the
  rule here holds.
- `modern-web-guidance` runs as `doc/development/modern-web-guidance.adoc` says: telemetry off for the whole shell, not
  for one command, and the version checked there; no `set-allow-*` command and no `.mwgrc`. The commands need no installed
  skill:

  ```bash
  export DISABLE_TELEMETRY=1                                   # once per shell, or in the shell profile
  npx -y modern-web-guidance@1.0.2 search "<query>"            # 2 to 5 words for one platform feature
  npx -y modern-web-guidance@1.0.2 retrieve "<id>,<discipline>" # e.g. "dialog,html"
  ```

  A guide is a pattern for plain HTML, CSS and JavaScript:
  it is carried out in the piece that owns the matter (`Dialog`, `LeaveGuard`, `SchemaForm`, the shell), never pasted into
  a view, and it never adds a dependency. The web app declares no browser-support target, so a feature that is not
  _Baseline widely available_ waits until the owner declares one.
- `frontend-design` is a critique here, not a brief: the look is decided (§3, §4 and the concept). Use its tells and its
  questions about structure, motion and copy; its push for a new palette, new type or a point of view of its own does not
  apply.
- An agent without one of these skills runs `modern-web-guidance` by the commands above all the same; for the other two it
  follows this skill and the concept and names the missing lens in the hand-over.

Decided against a lens; do not raise these again:

- The theme is `[data-theme]` with light, dark and system (AUN-WEB-2), set before the first paint by the file
  `static/theme-init.js`, because the page's CSP allows no inline script (AUN-WEB-8); not the `color-scheme` meta element
  and the inline script of the dark-mode guide.
- A document is saved by the act in its status and drafts are kept while the person types (AUN-WEB-5): no `<form>` whose
  Enter sends a signed save.
- The person picker is a `Combobox` (the WAI-ARIA combobox with a listbox popup) that finds a person by name, initials
  or team, never a `<datalist>`: the stored pseudonym is never shown (AUN-DP-5). This is the owner's finding of 2026-12-08.
- The AsciiDoc preview goes through `sanitize.ts` and `SafeNodes`, which are stricter than the guide on sanitizing; `{@html}`
  stays banned.
- Monospace (`Chip`) is for what is compared or copied, which is not the monospace label that `frontend-design` calls a tell.
- The session and the step-up belong to Token Sheriff (ADR-0004); their stores do not move to runes before it.
- `structuredClone` of a `$state` value throws on its proxy (`DataCloneError`): take `$state.snapshot` first, which the
  Svelte documentation names for an API "that doesn't expect a proxy, such as `structuredClone`"
  (https://svelte.dev/docs/svelte/$state#$state.snapshot). A suggestion of `legacy-scan` to replace a copy of state by
  `structuredClone` does not apply as it stands.

## 2. Before you design

1. Name the document and its moment: whose record is it, who fills it in, who signs it, what is at stake. The design
   follows from the subject (a workshop, a release, an incident under a deadline), never from a template.
2. Find the existing piece. `web-app/src/lib/forms/` is the form kit (`SchemaForm`, `DateTimeField`, `DataTable`,
   `CatalogPicker`, `PersonPicker`, `AsciiDocField`, `DocumentRefField`, `TagField`); its tests sit beside it and read the mock's
   `workshop` profile. `web-app/src/lib/components/` is a closed vocabulary: extend a component before adding
   one, and add one only with its test in `components.test.ts` or a test file beside it. A value found by typing is a
   `Combobox` (`Combobox.svelte`, its test `Combobox.test.ts` beside it): the held value as a chip, a listbox popup with
   groups, the initials in an avatar and a detail line; the caller hands in the options and says the end states, and
   `PersonPicker`, `TagField` and the tag filter are built on it. The tags of a row are `TagChips` and the tag filter of a
   list is `TagFilter` (*all of*, *any of*, *none of*), one pair for the persons and every list of documents, tested in
   `components.test.ts`; what they share (the filter's shape, the tags a filter offers, a held tag as a chip, the guard
   against a tag listed twice) is `catalogs/tags.ts`, and a list reads the tag catalogs through `readTagCatalogs`
   (`catalogs/tagCatalogs.svelte.ts`), never by a copy in a lens, and says a failed read with `TagsUnread`
   (`components/TagsUnread.svelte`: one notice where the tag filter stands, with *Try again*; the rows stay; the column hands
   it the places the focus goes to, `focusTo`); a list's filter count is said through `filterAnnouncer` (`shell/filterAnnouncer.ts`), never by
   a list of its own. What the screen hides is explained by a `Tooltip` (`Tooltip.svelte`, its tests in
   `components.test.ts`; the rules are §3 Tooltips): it wraps its trigger and hands it the id for `aria-describedby`, or,
   without a wrapped trigger, explains an `anchor` it does not hold with an `open` the caller controls (a lobe of
   `MaturitySeal` inside its SVG); a text that only repeats the trigger's name takes `repeatsName`.
   `web-app/src/lib/views/documents/`
   is the generic documents lens (`DocumentSheet`, `TransitionBar`, `ConflictPanel`, `RevisionPicker`,
   `NewDocumentSheet`, `DocumentListColumn`); a lens that edits a document uses the document controller
   (`web-app/src/lib/documents/`) and builds its sheet the same way. A lens that releases a document uses
   `ReleaseFlow` (`documents/ReleaseFlow.svelte`), which every category shares; it hands in its words, its stage (the
   seal), its record and the way a value is drawn, and never builds the release page again.
   The pieces and the rules of each lens (Catalogs, directory, SAMM, Reports, Threat models, Incidents, ISMS and risks,
   category definitions, configuration) are in `references/lenses.md`: read the paragraph of every lens you change, and of
   a lens whose pieces you reuse, before you add a component.
3. For a chart, use the five series colours in model order (`--color-series-1` … `-5`); they are validated for
   colour-vision and normal-vision separation against both sheet colours (`#ffffff`, `#161d2e`). A new chart colour
   needs the same validation before it lands: with the validator of the `dataviz` skill where your agent has that
   skill, otherwise with a colour-vision-deficiency simulation of the chart and the contrast test in `tokens.test.ts`.
   Never ship one unvalidated.
4. For a page in a new lens, decide which template it is (`DashboardPage`, `TriagePage`, `WizardPage`) and which levels
   the chain has; an object is a `Sheet` in the last column of a `TriagePage`, never a template of its own. A choice of
   several options shown at once is a `CheckboxGroup` of the closed vocabulary (a `fieldset` and its `legend`, native
   checkboxes, the label as the target), never a row of toggles or a list of its own; a folded section that keeps its
   place in the heading outline is a `Disclosure` with `heading`.
5. A page of the access flows (`/login`, `/signed-out`, `/login-problem`) stands outside the shell: it is a `WizardPage`
   in the `GateFrame` (the name above one column on the desk, no rail, no session), with the notice of local test
   accounts when the installation has them. It is built, not designed again.

## 3. The rules of the register

**Surfaces**

- A document is a `Sheet` on the desk. Its record is on the left. The `margin` holds provenance: people, the signed
  history, the release. The `status` holds what must stay in reach: the save state and its act.
- No cards inside a sheet, no sheet inside a sheet. Sections are divided by space and hairlines, not by boxes.
- List columns lie on the desk; only the object column holds a sheet.
- What stands in a sheet asks the width of its container (`@container`), not of the window: the sheet's width depends on
  the columns beside it. The window's width is for the shell and the templates; the size of a target follows the one
  phone trigger through `--target-min` (§3 Forms).
- A lens says every read that failed in one notice above its columns: `ReadFailures` (`reads/failures.svelte.ts`) holds the
  reads by name, each with its sentence and the act that repeats it, and `FailedReads` draws them with one *Try again*. A
  new read of a lens gets a name there and a sentence `read.failed.*` that names what could not be read; a lens
  draws no failure notice of its own. A page outside the lenses says a failed read where its content would stand, with
  *Try again* (`common.retry`).
- A page never stays at *Loading…*: a column or a sheet asks `stillReading(<reads>)` before it draws the word.

**Colour** (only through `tokens.css`; stylelint fails the build on a named colour anywhere and, outside `tokens.css`, on
a hex colour and the functions `rgb()`, `rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()` and `oklch()`,
and in the kit outside `tokens.css` on `color-mix()` as well. A colour mixed in a view or written with `color()`, which the
lint lets pass, is a new colour all the same: it goes into `tokens.css`, with its pairs in `tokens.test.ts`. The kit's
stylelint also bans an `outline` with `none` or a width of `0`, `0px`, `0rem` or `0em` among its values,
`outline-style: none` and an `outline-width` of one of these zeros, `all` at any position of a `transition` or a
`transition-property` (both guards self-tested in `src/styles/stylelint.test.ts`), a `z-index` that is a bare integer and a
`font-size` in `px` (not the `font` shorthand); a deliberate exception should carry a disable comment with its reason,
which the lint does not check.)

- Signature ink (`--color-brand`) is the one accent: the primary act, the selection, the focus ring, links.
- Seal gold (`--color-seal`) is for seals only: the released seal, the sealed state label, a release line in the
  history. It is never a status colour and never a decoration. There are two seals and no third: `MaturitySeal` (the
  rosette of a SAMM assessment) and `ReleaseSeal` (the ring around the version, for every document without a rosette).
  `ReleaseSeal` appears only after the release; before it the release view shows the facts and the changes.
- Attention, danger, success and running keep one meaning each, and colour never speaks alone: every state has its
  word, every figure its text.
- The rail is dark in both themes. On the rail use `--color-rail-*` and `--focus-ring-rail`.
- The five SAMM business functions are `--color-series-1` … `-5`, always in model order.

**Type**

- Source Serif 4 (`--font-serif`) is for the record: titles at `--text-display`, section heads, question texts, figures
  of scores, the daybook's numerals.
- Inter is for everything around the record: controls, labels, meta.
- No labels in capitals, no `A · B · C` meta strings (use a `<dl>` of terms), no arrow appended to a link text.
- Monospace (`Chip`) only for what is compared or copied: versions, pseudonyms, blob ids; and the text of a file that is edited as
  text, where the columns carry the meaning (a `TextArea` with `code`: the files of a category's definition). A tag of a tag
  catalog is never a `Chip`: it is drawn by `TagChips` with its display descriptor. A `Chip` is
  never broken inside a part (each part is a span with `white-space: nowrap`); it may wrap after a slash between parts
  (`<wbr>`, the copied text stays the same), and `breakable` lets it break anywhere (`overflow-wrap: anywhere`) where a
  narrow column leaves no other room.
- A font size is a type token (`--text-3xs` … `--text-display`), never pixels. The lint bans `px` in the kit's `font-size` only; a `rem`
  literal passes it and is caught in review.

**Tags** (the grammar of `pm-web-app`)

- A box (`ReasonBadge`) means "needs you".
- A dot (`StatusLabel`) means "for information".
- At most one of each per row.

**Acts**

- One primary act per screen, on the object.
- A confirmation is asked by the step-up handler (`src/lib/stepup/`: `StepUpHandler` and `StepUpDialog`), never by a view
  of its own. A view that sends a request which can ask mounts the dialog and sends the request through `run`; it keeps
  only the transition's own refusals.
- An act that cannot be taken now stays focusable and says why (`Button disabledReason`).
- Navigation that is the screen's act is a `Link look="primary"`.
- A step of a workflow acts on the saved document: with unsaved changes the sheet says so and offers "Save for everyone,
  then <step>"; a step is never sent over changes only the person has. The step that is the release reads "Release".
- A new act is assessed against the keyboard table of `doc/concepts/visual-design.adoc` (_Keyboard_) before it lands. It
  gets a key only through the registry, `web-app/src/lib/components/shortcuts.ts`: the binding is declared there with its
  scope, and the act takes it by the `shortcut` prop of `Button` or `Link` (or its component mounts the scope), never by a
  test of `event.key` of its own. The rules of the table hold: no combination the browser or the system keeps, a key without a
  modifier or a sequence only where the general setting switches it off (WCAG 2.1 SC 2.1.4), and a disabled act only takes the
  focus. The act then carries `aria-keyshortcuts` and names its key in its tooltip, and its row is added to the table.
- Destructive acts live behind a confirmation. The two kinds keep their own words: *retire* (a catalog entry stays for
  what refers to it; German *stilllegen*) and *erase* (a person's entry is gone; German *löschen*). A row of a table
  offers such an act as a quiet button (`variant="ghost"`): the confirmation is the weight of the decision.
- A preview reads in the future: counts and lists of a check that writes nothing say *to create* and *to update*, never
  *created* (the result says that). The notice of a preview and the introduction of the page never say the same sentence.
- The release view reads the act "Release" and nothing else; that the person confirms their identity once more is a
  line in the margin. A refusal of the release is told by `ReleaseFlow` once for every category (changed since the
  review, released meanwhile, mandatory fields missing, the Git server); a lens adds no notice of its own.
- In the release view a list or a row that is new or gone is read row by row and field by field, as the form reads
  it (a person by the name, never the pseudonym); the record folds once the release is made; and the margin promises no
  release (the seal, the identity line) where the act is disabled.
- The search of the command palette offers an address only after the canonical-address check (`checkReturn`); the
  server's text is data, drawn as text.

**Focus** (the pattern is the `html` and `accessibility` guides of `modern-web-guidance`; these are the pieces that carry
it here)

- The focus follows the act. When an act removes or replaces the element that has the focus (a row removed, a step
  swapped, a conflict decided, an entry retired, a person erased, a release made), the focus goes to what now stands in its
  place: the next row or the search of the list, the heading of the new step, the notice of the result. The piece that
  carries it is `focusAfter(next, fallback)` (`web-app/src/lib/focus.ts`): it waits for the page to be drawn again and
  focuses the first given element (or getter) that still stands in the page, else the fallback, else nothing; the focus
  never falls back to the page. Use it, not an `await tick()` of your own.
- One place for announcements: the announcer (`shell/announcer.svelte.ts`, `announce(text, { assertive })`), whose polite
  and assertive regions the root layout draws on every page (`LiveRegions`). It says end states only (kept, refused, the
  count a filter leaves), never a state in between; a live `Notice` and `SaveState` speak through it, and a notice that goes within the pause
  takes back its own part of what still waits (`announceOwned` returns the act; never `retract` by text, which would take
  the same sentence of another notice). What is accepted
  waits 50 ms in a queue of its region, each text once, and a later `announce` does not cancel an earlier one; an empty
  one only empties the region. No view draws a live region or a `role="status"` of its own: the page under a modal is
  inert, so every modal `Dialog` draws regions of its own and is the current announcement scope while it is open
  (`enterAnnouncementScope` / `leaveAnnouncementScope`), and `announce` says there what is said meanwhile (the scope is
  the one current when the 50 ms pause ends: a text still waiting when the dialog closes is said in the scope under it);
  the command palette keeps its search region besides. An object whose heading takes the focus for the person's own act
  is not announced besides. A level of a `TriagePage` whose title is a placeholder while it is read is marked `pending`:
  the object is then announced once, with its title, never as *Loading…*. A read that failed or was refused ends the wait: the
  level takes the id as its title and is no longer `pending`, so the object is announced by its id.
- A choice that only changes what the page shows (a stage tab, `?stage=`; a revision, `?at=`) leaves the focus on the
  control that was chosen, although the address changes.
- A refused save or sign-in takes the focus to the first field it names (`SchemaForm.focusField` in a form).
- The focused element is never hidden under the sticky top bar, the status of a sheet or the bottom bar. A bar is at least
  `--bar-height` high and grows with the font size; a sticky offset or a scroll padding uses the height the bar publishes
  (`--top-bar-height`, `--bottom-bar-height`, `shell/barHeight.ts`), never `--bar-height`.

**Tooltips** (the kit `Tooltip`; the look and the behaviour are `doc/concepts/visual-design.adoc`, _Tooltips_, the requirement
AUN-WEB-10)

- A visible text wins where it fits: the counts of the Due list say what they count in a sentence (`due.summary.basis`),
  not in a tooltip. A tooltip is for what has no room on the screen: the name of an icon-only control, the basis of a
  figure (`ScoreMeter`), a point inside a chart line (`SeriesChart`), the figures of a lobe of the seal.
- No tooltip where the trigger already shows it: a word beside a dot, a box, a point with its direct label, a column head
  that says what the cells are.
- A tooltip never carries the only name. The trigger is named by its own label (the visible text, an `aria-label`, the
  `sr-only` label of a rail entry), and the tooltip describes it (`aria-describedby`). A text that only repeats the name
  takes `repeatsName`: the trigger gets no reference and the tooltip is hidden from assistive technology, so the name is
  not read twice (the owner's decision of 2026-12-11).
- A tooltip is never the only way to the information on touch, where nothing is hovered: the same figures stand in the
  page as well (the table beside the seal, the table under a chart, the label of a meter that is its name).
- The text of a lobe of the seal is its accessible description and the row of its practice in the table, from one function
  (`practiceFigures`, `samm/figures.ts`), so seal and table cannot disagree.
- An entry of a list whose neighbours the tooltip would cover (a rail entry) asks for `side="beside"`.
- No native `title` attribute in a component or a view: the browser alone decides whether and when it shows, so it cannot
  keep these rules. Two are left, a known follow-up (`Avatar` with `labelled`, the hidden levels of `GapStrip`); a change
  adds none. A text of a tooltip is a catalogue key in both languages like every other text.

**Motion**

- Only in answer to an act, plus the one orchestrated moment: the seal pressed on a release (`--duration-seal`), the
  same press for `MaturitySeal` and `ReleaseSeal`, and the colour answer to a pointer (hover, press), at
  `--duration-fast`.
- Everything collapses to 0 ms under reduced motion.

**The mascot**

- Only on calm surfaces: an empty Due list, a finished release, the signed-out page.
- Never in incidents, deadlines, warnings or errors, nor beside an attention notice.

**Forms** (the form kit, `web-app/src/lib/forms/`, AUN-WEB-4)

- A document is edited and read through `SchemaForm`; a lens never writes a field of its own. A field the kit lacks is
  added to the kit (`schema.ts` chooses the component by the ordered rules), not to a view.
- Texts of a field are catalogue keys `category.<category>.<kind>.field.<path>` (`.help`, `.option.<value>`) of the
  category's messages, never the schema's `title`. A field without a key shows its property name on purpose. The value
  of a kept `enum` of a module shows the label the server serves for it: the lens reads the labels of its element once
  in its script (`const served = servedLabels(<element>)`) and hands the form `labels={fieldLabels(served.current,
  <root of the keys>)}`; the `.option.` key is the text of a value the server serves none for. A workflow state is named
  by `stateWord` (`choices/choices.ts`) over the served states of the document's type, never by `$t` of a key built from
  the state; the lens of SAMM, for which no states are served yet, still prints `workflow.<state>`.
- A mandatory field is marked with the word *required* after its label, never with a colour or an asterisk, and is no
  error before a transition (`showMissing` says it once a transition was refused). A format error is advice ("You can
  still save"); the server's verdict replaces the browser's errors. A browser error shows once the person has left the
  field (and at once after a refused transition or "Apply changes" in a row dialog), and from then on follows every
  input. A left field also shows the browser error of a place above it, up to the form's root (an error about the whole
  list, row or value). A date-time that names a local time the clocks skip says so at once, as it is typed.
- Marks are the tag grammar: a dot (`StatusLabel`) for information (*retired*, *not yet bound*, *former member*), a box
  (`ReasonBadge`) for what needs the person (*not found*, *unknown person*, a row with an error). A person is shown by
  the name, or for a former member by team and role, never by the pseudonym, except as the `Chip` of an unknown one.
- A control that holds a list (`DataTable`) edits a row in a dialog over a copy: nothing changes until "Apply changes";
  removing a row asks first; a limit of the list hides or explains the act, it never leaves a dead control; on a narrow
  column a row stands as a block of its columns, so nothing scrolls sideways.
- A `Dialog` is at most as tall as the room under its top margin (`max-block-size` from the window height, the margin and one
  `--space-4`) and scrolls inside; a dialog with a long body (a row editor) adds no limit of its own. What the `dialog`
  guide of `modern-web-guidance` asks of every dialog is done once in `Dialog` for all its uses, never in a consumer: the
  heading names it (`aria-labelledby`); a consumer only names the field it opens on (`initialFocus`, an element or a
  getter: the password of `StepUpDialog`, the first field of a row editor); the native `close` event is the one path to
  `onclose`; a scroll past its end or on its backdrop stays off the page (`overscroll-behavior: contain` on `dialog:modal`,
  and on `::backdrop` with `overflow: hidden`, which makes the backdrop a scroll container); it says what is announced while
  it is open in live regions of its own (§3 Focus). A confirmation of a danger act has one
  layout: the way out first, then the danger act (`TableField`, `LeaveGuard`).
- The save key and the discard question are kept once in `Dialog` as well. A dialog that edits passes its save act
  (`saveAct`, an element or a getter: *Apply changes*, *Add to the list*, *Create category*) and its changed state
  (`changed`, derived from the values it opened on), and its *Cancel* calls `requestClose()` instead of setting `open` to
  `false`. Meta+S or Ctrl+S (without Alt and Shift) then runs the act of the dialog on top as a click does, a disabled act
  takes the focus, and the act carries `aria-keyshortcuts`; Return keeps its native meaning. A changed dialog asks before
  Escape, the close button or *Cancel* closes it (*Keep editing* is the default); an unchanged one closes at once. The
  browser's save-page default is cancelled in every dialog and, outside dialogs, by the shell. A dialog with a danger act
  or a confirmation passes no save act: a danger act is never bound to the key.
- A web address is typed in a `TextField` of the type `url`.
- A target is sized from `--target-min` (24 px, 44 px under the phone trigger), never from a breakpoint of the component.
  The phone trigger is the one query of `tokens.css`, `@media (max-width: 767px), (pointer: coarse)`: a narrow window or a
  coarse pointer, so a touch tablet gets 44 px targets and a desktop window with a mouse stays compact. A link that stands
  in a table, a record or a notice takes `Link touchTarget` (`true`, `always`, `flush`); a view does not reach into
  `.link` for it.
- A component's look is changed by its props and custom properties (`Button inline`, `reasonAlign`, `fill`, `wrap`,
  `reasonSize`, `row`; `Link look`, `touchTarget` (`true`, `always`, `flush`, `square`), `hoverUnderline`, `truncate`,
  `fill`, `wrap`, `titleInk`; `--link-display`, `--link-min-block-size`, `--link-quiet-hover-color`; `Notice stacked`,
  `actionsShrink`; `Chip breakable`; `--chip-white-space`, `--chip-overflow-wrap`), never by a `:global` reach into its
  classes.
- Every sheet that edits asks before it is left while it holds changes that are kept nowhere: the generic `DocumentSheet`
  as well as the sheet of a new object. It uses the guard of `lib/documents/`: `LeaveGuard`, or `guardLeaving`
  (`leave.ts`) where the sheet asks in a dialog of its own (`NewDocumentSheet`, `EntrySheet`, `ProfileView`); no view
  calls `beforeNavigate` itself.
- The preview of AsciiDoc is the server's, cut to the allow-list and drawn with the app's own elements (`SafeNodes`);
  `{@html}` stays banned. An unavailable renderer costs the preview only.
- Read-only: the same labels, sections and hints, values typeset in the serif as text; the marks belong to the reading.

**CSP and markup**

- No `style` attribute and no `{@html}`. Set CSS custom properties with `style:--name`.
- No raw `<button>`, `<a>`, `<input>`, `<select>` or `<textarea>` in views, templates or routes.

## 4. Copy

- Every text is a catalogue key in `messages_en.properties` **and** `messages_de.properties`
  (`web-app/src/main/resources/META-INF/audit-notary/messages/`). Write the German yourself, in the same plain register
  as the English. Never leave a literal in markup: `npm run lint` fails.
- The voice is a notary's office: plain, calm, accountable. Say what happened and what to do; no apology, no jokes.
- Buttons say exactly what happens ("Save for everyone", "Release"), and the result repeats the
  verb ("Saved for everyone at 09:52").
- A control names the domain act only. A mechanism (MFA, step-up, password, token) is never a label: where a
  confirmation is needed, a line beside the control says so in domain words ("You confirm your identity once more
  before the release."), whatever the method (AUN-WEB-6).
- "Saved for you" (draft) and "saved for everyone" (signed commit) must never be confused.
- Never use the words *notarised* or *certified* for what the app does.
- Texts of a document type's model (SAMM answers, quality criteria) are data served with the model, not catalogue
  keys.
- The name of a module or a document category is the one of its display descriptor: `$elementName(id)` of
  `stores/rail.ts` in the app, never a catalogue key of its own. The administration views of the definitions, the
  configuration and the catalogs also show an element that has no entry in the rail, and name it by `categoryName`. What the rail, the bottom bar, the command palette and the
  go-to keys offer is `railNav` of the same file; a place that lists the entries reads it and holds no list of its own.
- A text in another language than the interface carries its `lang`. The report preview of an incident is written in the
  report's language, whatever the interface: the preview names that language, every section carries it as its `lang`, and
  the interface's note that sections are not formatted stands once above the sections, outside their `lang` (`quiet` and
  `onoutcome` of `AsciiDocView`).

## 5. Accessibility checklist

Check the guides of `modern-web-guidance` that the change used (§1), `accessibility` always among them, then each item
below, which is what this app adds, before you hand a change over.

- [ ] Every new colour pair is in `tokens.test.ts` and passes 4.5:1 for text, 3:1 for graphics and field boundaries,
      in both themes. One documented exception: four of the five chart series stay below 3:1 on the white sheet. A
      chart that uses them carries every value as text (direct labels) or a table as well, so no value depends on
      telling a colour apart (`doc/concepts/visual-design.adoc`, Tokens).
- [ ] Every control is reachable and operable by keyboard. Arrow keys stay with radio groups; shortcut keys are an
      addition, never the only way.
- [ ] The save act of a dialog that edits names its key in `aria-keyshortcuts` (`Meta+S Control+S`, set by `Dialog` on the
      act it is given), and the act stays a button the person can reach and click.
- [ ] A new act was assessed against the keyboard table (§3 Acts): a key it takes is a binding of `shortcuts.ts` given by the
      `shortcut` prop, the act carries `aria-keyshortcuts` and names the key in its tooltip, and the table has its row.
- [ ] The accessible name contains the visible label (WCAG 2.5.3). A link whose visible text is an abbreviation gets
      the abbreviation out of the link, or into the start of its name.
- [ ] A tooltip (§3 Tooltips) opens on hover and on keyboard focus, Escape closes it while the focus stays where it was
      (inside a dialog the one Escape closes the dialog and the tooltip with it),
      and the pointer can move onto it without it closing (WCAG 2.1 SC 1.4.13). It is no trigger's only name, it is not
      the only way to its information on touch, no visible text would have fitted in its place, and it repeats nothing the
      trigger already shows. No native `title` is left in the change.
- [ ] A change the person did not cause (a save by someone else, a new object) is announced politely; focus moves to
      a new object's heading.
- [ ] A chart has a legend for two series or more, direct labels where few, and the same figures as a table.
      A chart is drawn at the width it has on the page (`bind:clientWidth`), never scaled down as a whole, so its text keeps
      its size on a phone; the first and the last axis label stay inside the figure, and the thinning of the labels
      measures them where they are drawn (`TrendLine`: the first and the last at the edges).
- [ ] Forced colours: the component still shows its state and its focus (`@media (forced-colors: active)`). A state or a
      focus drawn only with a background or a `box-shadow` is gone there: keep the transparent outline of `base.css`,
      and draw the state with an outline or a border in a system colour (`NavRail`: `outline: 2px solid Highlight`). An
      `Icon` paints its mask in `CanvasText`, or in its holder's forced colour where `preserve-parent-color` is known
      (Chrome and Edge 106+, a progressive enhancement; `doc/concepts/visual-design.adoc`, Open Questions).
- [ ] By keyboard, after every act the focus stands on something you can see (§3 Focus).
- [ ] Phone (390 px) and a coarse pointer at any width (the one phone trigger, `(max-width: 767px), (pointer: coarse)`):
      nothing scrolls sideways, targets are 44 px from `--target-min` (a link in a stacked row or in a head gets its
      padding through `Link touchTarget`, not a box), the status of a sheet stays above the record. A desktop window with
      a mouse from 768 px keeps the compact targets of 24 px at least.
- [ ] Notices of a page of sections stand in the width of the sections; a name of a table row is never broken between its
      words, an id or a reference (`Chip`) is never broken in the middle; the mascot is gone while a refusal or an error
      shows; a radio group's target is its label (44 px on a phone), not the 13 px glyph.
- [ ] A section whose list is empty says so under its heading (no heading over nothing); the act that removes a row names
      the row in its accessible name and stands under the field it removes, not beside it.
- [ ] A sentence is said once on a screen: a read-only sheet says so in its status and not again in a notice, and the
      reason of a disabled act is not the sentence of the status beside it.
- [ ] A cell of a `GridTable` that holds several lines (a date and its note, a badge and a date) is one element
      (`<span class="cell">`): on a stacked row every child of a cell is an item of its own and a second one would
      flow under the label instead of standing in the column of the value.
- [ ] A chart of four or five lines has the taller figure and its moved labels a leader that runs sideways; under forced
      colours the lines keep a dash of their own per slot.
- [ ] A section that states a negative about a set ("every service has a model") is not drawn when the set is empty.
- [ ] German: no clipped or overlapping text with the longer words.

## 6. The screenshot-critique loop

Run the app against the test server (the application with a test login and the scripted answers of the scenario mock,
`test-server/README.adoc`) and look at every screen you touched.

```bash
# Terminal 1: the test server (in the background), then the dev server (in the foreground).
test-server/start.sh -s workshop              # port 7420; profiles: workshop, read-only, degraded, empty,
                                              # first-login, no-rights, release (states review, password,
                                              # wrong-password, changed, too-many-logins, released); workshop also
                                              # has saved-by-other, conflict, session-replaced, session-ended;
                                              # flow profiles: local (own login page), login-trouble;
                                              # directory: catalog-admin (import, persons, erasure), first-login#candidates,
                                              # workshop#confirmation-due; administration: category-admin (definitions,
                                              # editor, activation), config-admin (configuration), new-installation
                                              # (first save); every profile and state: web-mock/README.adoc
(cd web-app && npm run dev)                   # http://127.0.0.1:5173, keeps running

# Terminal 2: switch the profile or the state while the dev server runs.
curl -X POST http://127.0.0.1:7420/mock/scenario -d '{"scenario":"release#password"}'
```

Capture each screen at 1440, 1024 and 390 px, light and dark, English and German:

- With Claude in Chrome when it is connected.
- Otherwise with a short Playwright script from `web-e2e/node_modules` that logs in through
  `/api/v1/auth/login?return=<path>` and takes full-page screenshots. Keep the script in `.plan/temp/`. The pages
  outside the shell need no login: open `/login` (profile `local`), `/signed-out` and `/login-problem?reason=` directly.

For every screenshot ask:

1. Is the record the most important thing on the screen? Does anything compete with it?
2. Is the seal or the primary act the only bold thing? Remove one accessory.
3. Does every state have its word? Would the screen still work in greyscale?
4. Does anything read like a template default rather than like this subject (cards for everything, a gradient,
   all-caps eyebrows)?
5. Is the copy plain, and does the button say what happens?

Then read the screens with `frontend-design` (§1): its tells of a template default and its questions about structure,
motion and copy, measured against The Register. Its advice on a new palette or new type does not apply.

Fix what you find and capture again. Full-page captures show the sticky rail and bottom bar cut off at the first
viewport; that is the capture, not the page.

A plan whose footprint touches the components or views of `web-app/src` schedules this critique as a task before the pull
request is created, not as a fix after a review asks for it. It covers both languages and every width of the list above
(1440, 1024 and 390 px), and the pull request names what it did not capture of that list, for example the dark theme or
the frame of a disabled act with its reason.

## 7. Verify

```bash
# From the repository root; each module command runs in a subshell, so the next line starts from the root again.
(cd web-app && npm run lint && npm run check && npx vitest run --coverage)  # 80 % thresholds
(cd web-e2e && npm run test:sweeps)                                         # the sweeps: axe on every view, both themes
./mvnw verify -Pe2e-sweeps -pl web-e2e -am                                  # the same through Maven
(cd web-e2e && npx playwright test tests/<spec>.spec.js)                    # the functional specs your change touches
./mvnw clean verify                                                         # everything, as CI runs it
```

Give a run its own base ports when anything else may use the default ones (`-Daudit-notary.e2e.webPort` and
`-Daudit-notary.e2e.mockPort`, see `web-e2e/README.adoc`). A bare `npx playwright test` runs every project in one
process, the sweeps included, for about an hour; name the specs. The full functional suite
(`./mvnw verify -Pe2e -pl web-e2e -am`) is left to CI (`web-e2e/README.adoc`), unless the runbook you follow builds it as
a gate (`/land-spec`). The sweeps also run in CI after every merge on
`main` that changes `web-app`, `web-e2e`, `web-mock`, `audit-notary`, `test-server` or the workflow itself
(`.github/workflows/e2e-sweeps.yml`); it gates nothing, but a finding turns the run red,
and the latest findings are handled by the project skill `/e2e-sweep-findings`.

A new view also gets:

- its address in `web-e2e/tests/navigation.spec.js`, a row in `web-e2e/tests/theme-readability.spec.js` and a row in
  `web-e2e/tests/helpers/sweep-views.js` (the accessibility sweep fails when a canonical address has no row);
- its flows in a spec of its own;
- its data in a `web-mock` profile, with large or shared answers as `body_file` under `scenarios/data/`.

A capability that replaces a reach-in or a remount keeps every behavior the old form had, in every state. Before the new
form is documented as API, list what the old form did implicitly (re-running an `onMount` load, resetting an error
state, the layout of the other states), keep each behavior explicitly, check every state of the component in its real
container, and test the property.
