# 07 Current state: the user interface

The evidence for the three UI pages of each kind (02B, 02U and their specification and design). What exists in the
two web apps, measured, and what follows from it. 01 is the same for the workflow engine.

Read at: `pm-mcp-clients` `23666a1d` (B, the donor), `Audit-Notary` `c9c5e0c5` (A), `pm-mcp-core` `55bea7334`.
RESULT-INV-01 §C compared the two apps at an older commit of B (`acade92d`); where this page repeats one of its
numbers it says so. Sizes are lines of the file. Nothing here was run: it is a reading of the sources.

## 1. What exists in pm

**The designer** is one route of `pm-web-app`. Its design is `doc/design/web-app/process-designer.adoc` (282 lines),
with its texts (`process-designer-texts.adoc`, 712) and its icons (`workflow-visual-language.adoc`, 740).

```
 ┌──────────────────────────────────────────────────────────────────────────────┐
 │ head: the unit, its level, the scope it is checked against   [Validate] [Place…] │
 ├───────────────────┬──────────────────────────────┬───────────────────────────┤
 │ Units │ Blocks │ About │ the text, with a gutter      │ the structure:            │
 │ (list, palette,   │ (line numbers, finding marks)│ Flow rail or Outline      │
 │  frontmatter)     │                              │ (read-only)               │
 ├───────────────────┴──────────────────────────────┴───────────────────────────┤
 │ validation band: the stages, the findings, the composed process              │
 └──────────────────────────────────────────────────────────────────────────────┘
```

| Piece | File | Lines | Test lines |
|---|---|---|---|
| the view | `views/ProcessDesigner.svelte` (script 2,380; markup 905; style 732) | 4,017 | 4,648 |
| the flow drawing | `components/FlowRail.svelte` | 706 | 342 |
| the outline | `components/OutlineTree.svelte` | 505 | 266 |
| the block palette | `components/BlockPalette.svelte` | 479 | 235 |
| the findings band | `components/WorkflowValidationResults.svelte` | 287 | 149 |
| the frontmatter, read from and written into the text | `utils/frontmatter.ts` | 407 | 150 |
| the line diff | `utils/lineDiff.ts` | 205 | 113 |
| the workflow icon and its map | `components/WorkflowIcon.svelte`, `icons/workflowIcons.ts`, 42 SVGs | 349 | 46 |

- **The text pane is a `<textarea>` with a gutter beside it.** No editor library: the only runtime dependency of the
  whole closure is `svelte`.
- **The structure is never parsed in the browser.** One second after the last key the app sends the text to the
  validate request and draws the structure the runtime returns; the last request wins (`process-designer.adoc`,
  "The Text and the Structure").
- **The frontmatter is the one thing the browser parses**, so that the panel and the text stay in step both ways and
  an unknown field survives an edit.
- **`FlowRail` is a column of nodes on an order line, without arrow heads**, drawn with SVG and markup and no
  library. A route is the outcome word on its node. It is already driven by props alone (`nodes`, `entries`,
  `exits`, `selectedId`, `path`, `back`, `onSelect`, `onOpenCall`, `onOpenNode`), and it has a second user: the plan
  view draws a running plan with it, through the optional node fields `status`, `duration` and `tasks`.

**Three payloads drive all of it** (`api/client.ts:1470-1590`), produced by two classes of `pm-workflow`:

| Payload | Carries | Produced by |
|---|---|---|
| the catalogue | building blocks: `{kind, name, summary, template, parameters, constraints, outcomes, used_in, compiled_only}`, with the runtime version and a digest | `unit/BuildingBlockCatalogue.java` (1,051): it imports pm's roles, primitives and entity kinds |
| the validation result | `valid`, the stages with their status, findings `{stage, rule, line, column, severity, message}`, the structure, the composed process | `unit/UnitValidation.java` |
| the structure | display name, entries, exits, states `{id, kind, outcomes, calls}` | `verify/WorkflowStructure.java` (233): read from a validated unit, nearly free of plan words. Its records hold more than the browser type declares: each state's first line and its transitions with a state or an exit as target |

## 2. What the designer rests on

The import closure of `ProcessDesigner.svelte`: **51 files, 24,141 lines**, external imports `svelte` only.

| Group | Files | Lines | Kind |
|---|---|---|---|
| the designer and its five workflow pieces (§1) | 9 | 6,955 | the workflow UI |
| base controls: `Button`, `IconButton`, `Dialog`, `ConfirmDialog`, `Tabs`, `SegmentedControl`, `Field`, `FieldError`, `TextField`, `TextArea`, `SelectField`, `RadioGroup`, `RowMenu`, `ActMenu`, `EmptyState`, `CountBadge`, `StatusLabel`, `Marker`, `Icon` | 19 | 3,329 | general, no workflow word |
| base helpers: `shortcuts.ts`, `uniqueId.ts`, `portal.ts`, `uiIcons.ts`, `outputSafety.ts`, `storage.ts` | 6 | 1,303 | general |
| pm's application: `api/client.ts`, `stores/runtime.ts`, `routes.ts`, `i18n/index.ts`, navigation, display, attention, the mascot | 17 | 12,554 | pm only |

**What ties the designer to pm**, by the functions of its script (`:752-2380`):

| Concern | Functions | Belongs to |
|---|---|---|
| text, cursor, gutter, selection | `onTextEdited`, `updateCursorFromTextarea`, `selectLine`, `selectState`, `syncGutterScroll` | the editor |
| quiet and explicit validation, the request counter | `scheduleQuietValidation`, `runValidation`, `invalidateValidation` | the editor |
| frontmatter panel | `applyFrontmatterEdit`, `setField`, `setInterface`, `addFrontmatter` | the editor |
| palette insert | `insertBlock` | the editor |
| intake: installed, upload, paste, template | `openUnit`, `handleFile`, `openPastedText`, `startFromTemplate` | the editor, with the unit list from the host |
| the draft on the device, the leave guard | `readDraft`, `saveDraft`, `guardDraft`, `discardDraft` | the editor, with the storage from the host |
| flow or outline, phone tabs, the drawer | `setProcessView`, `selectPhoneTab`, `openDrawer` | the editor |
| projects, levels, the route | `adoptProject`, `adoptRouteUnit`, `handleProjectSelect`, `startFromCopy` | pm |
| placing, comparing, conflicts, removing | `openPlace`, `compareForPlacement`, `place`, `showConflict`, `confirmRemoval` (`:1990-2362`) | pm |
| author and release, the dropped signature | `rememberAuthor`, `touchFrontmatter` | pm |

- **140 distinct message keys** are used by the designer and its four components; 131 start with `designer.`.
- **11 of the 19 base controls use Svelte's legacy syntax** (`export let`, `<slot>`): `Button`, `IconButton`,
  `Dialog`, `ConfirmDialog`, `Tabs`, `SegmentedControl`, `RowMenu`, `ActMenu`, `EmptyState`, `CountBadge` and
  `StatusLabel`. The designer itself and its workflow pieces are runes only, but for `BlockPalette`.

**Only the mock serves the designer today.** The designer's payloads are typed in `pm-api`
(`de.planmarshall.api.designer`: `WorkflowValidationResult`, `WorkflowCatalogue`, `BuildingBlock`, `WorkflowUnit`
and others) and served by `pm-mock-runtime` (`DesignerRegistry`, seeded from scenario fixtures). No main source of
`pm-mcp-core` names a workflows route, and `BuildingBlockCatalogue` and `WorkflowStructure` in `pm-workflow` are used
by their own tests only. The wire's structure is thinner than the Java one: a state has `outcomes` and `calls` as
display strings, without line or target. So the designer's wire is a mock's shape, not a contract a real server
holds, and it can be defined anew (owner, 2026-12-22: the pm version is incomplete).

## 3. The two apps side by side

| | A: Audit Notary `web-app` | B: `pm-web-app` |
|---|---|---|
| Stack | Svelte ^5.57, SvelteKit ^3.2, Vite 8, Vitest 5 | the same majors |
| Component syntax | runes only (RESULT-INV-01: 173 of 184 files, none legacy) | mixed (RESULT-INV-01: 97 of 229 runes) |
| Build | npm inside Maven (`frontend-maven-plugin`); shipped as a resource JAR | the same |
| Visual language | "The Register" (`visual-design.adoc`), which keeps B's structure and replaces its look | its own |
| Texts | `$t(key, params)` over a derived store; `translate(key, params)` | `$t(key, params)` over a derived store; `translate(locale, key, …)` |
| Gates of its own | a11y and theming sweeps, forced colours, a lint against text literals | a vocabulary lint with a Vitest guard |

**Tokens.** A defines 126 custom properties, B 167, and 86 names are shared.

```
 the designer's closure uses 69 custom properties
   64  defined by BOTH apps under the same name   ◄── a shared contract of NAMES exists already
    5  local to components (--designer-line-height, --ui-icon-size, --ui-icon-url, --workflow-icon-size,
       --workflow-icon-url)
 by family: color 23 · space 7 · text 6 · radius 4 · control 4 · line 4 · layer 3 · shadow 3 · font 3 · weight 3
```

RESULT-INV-01 found 55 of the shared tokens identical in value in every theme (spacing, type scale, radii, durations,
the focus ring, layers), and every brand and semantic colour different.

**The 19 base controls, in A:**

| In A | Controls |
|---|---|
| a counterpart exists, with a different interface (RESULT-INV-01: "DIFFERENT API" or "SAME ROLE") | `Button` (380 in A, 257 in B), `IconButton`, `Dialog`, `Tabs` (A: `StageTabs`), `SegmentedControl`, `Field` (A: `FieldFrame`), `FieldError` (A: `OtherErrors`), `TextField`, `TextArea`, `SelectField` (A: `Select`), `RadioGroup` (A: `ChoiceGroup`), `EmptyState`, `StatusLabel` |
| the same interface | `Icon` |
| none | `ConfirmDialog`, `RowMenu`, `ActMenu`, `CountBadge`, `Marker` |

- **One example of "different interface".** A's `Button` takes `busy`, `disabledReason`, `reasonAlign`, `inline` and
  says the reason beneath itself; B's takes `loading`, `disabledReason`, `size`, `shortcut`, `look`.
- **The key handling.** Both apps have a `components/shortcuts.ts` (803 lines in A, 869 in B). They differ in 1,370
  lines of a line diff: two implementations of one idea.
- **Generic in A and absent in B** (RESULT-INV-01): `Tooltip`, `Combobox`, `Disclosure`, `Sheet`, `SaveState`.

## 4. What Audit Notary has to show a workflow with

| Place | Today | Needs |
|---|---|---|
| `views/categories/CategoryEditorView.svelte` | the definition files of a category | the unit as text, its drawing, the findings, the migration report (05A §4) |
| `views/documents/TransitionBar.svelte` | the offered transitions as buttons | the offered acts with grant and reason (05A §4) |
| the document sheet, `views/documents/ReleaseFlow.svelte` | the state as a word | where the document stands in its unit |
| — | no drawing of a workflow, no text pane, no palette | everything of §1 |

## 5. What follows

1. **The workflow UI can leave pm as it stands.** Its closure needs nothing but `svelte`, its text pane is plain, and
   the structure comes from the server. The cut runs through one view (§2), not through the components.
2. **`FlowRail`, `OutlineTree` and the findings band are a viewer already.** They take props and render; two of the
   three have a second user inside pm.
3. **The base is small and well bounded:** 19 controls and 6 helpers, about 4,630 lines, used by the designer and
   holding no workflow word. That is the "technical base" a shared viewer and editor rest on.
4. **A shared contract of token names exists** (64 of 69). The base needs no colour of its own: it reads names both
   apps define.
5. **Neither app's kit is the base as it is, and that is the opening.** B's 11 legacy controls are due for a
   rewrite to runes in any case; A's have other interfaces and lack five of the nineteen. Writing each control once
   for the base, in runes and with both hosts' needs in its interface, gives pm its modernised control and Audit
   Notary a second user of it. Until a host has adopted a control, it has two kits side by side.
6. **RESULT-INV-01 first advised against a shared UI library**, for four reasons, and now records the owner's
   decision to extract the base (its §9, decision C). Licence and organisation are no obstacle, and the repository
   exists anyway. The different control interfaces and the different looks remain and shape the design.
7. **The server side is half generic.** `WorkflowStructure` moves to the core nearly unchanged. The catalogue has to
   be derived from a dialect, with pm's roles and declarations as the dialect's own blocks.
