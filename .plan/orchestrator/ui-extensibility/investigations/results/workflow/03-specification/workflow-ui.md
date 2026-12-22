# 03U Specification: the workflow viewer and editor (`workflow-ui`)

How the requirements of 02U are met: what the viewer and the editor show, what they take from the core, and where
the host begins. The types are 04U; the controls underneath are 03B.

## 1. The picture

```
 server (each client's)                              browser
 ─────────────────────                               ───────
 workflow-core: describe                             host view (pm: the designer route; Audit Notary: the category
   Structure  ◄── a verified unit                      editor, the document sheet)
   Catalogue  ◄── a dialect and its units                 │ props and ports
   Validation ◄── parse + verify of a text                ▼
        │                                            ┌──────────────────────────────────────────────┐
        ▼ the client's own wire (REST)               │ workflow-ui                                  │
   the host's API client ───────────────────────────►│   editor  UnitEditor: text, palette, about,  │
                                                     │           validation, intake, draft, diff    │
                                                     │      │ uses                                  │
                                                     │   viewer  UnitFlow, UnitOutline, UnitText,   │
                                                     │           Findings                           │
                                                     └───────────────────┬──────────────────────────┘
                                                                         ▼
                                                                      ui-base
```

- **One package, two entry points:** `workflow-ui/viewer` and `workflow-ui/editor`. The editor imports the viewer;
  the viewer never imports the editor, and a lint rule keeps it so (WFU-C7).
- **The wire is one typed interface** (owner, 2026-12-22): the repository's module `workflow-api` holds a Jakarta
  REST interface and the records it sends and takes (04U §6). A client's server implements the interface under its
  own path prefix; the package ships a client for it and exports the same shapes as types (04U §2).
- **Only what the shared UI itself calls is in the interface:** the units, a unit's text and structure, the
  catalogue, validation. Offered acts, tasks, reviews, placing and activating stay each application's own API.

## 2. The contract, as the UI reads it

| Payload | Content | The UI uses it for |
|---|---|---|
| **Structure** | the unit's id, version, type, display name; its entries and exits; its states in source order, each with id, kind, first line, the acts or the action it holds, its routes (outcome, outcome class, target), and for a call the unit and entry called | the flow, the outline, state and line selection |
| **Catalogue** | the dialect's building blocks in groups: kind, id, summary, parameters with types and bounds, outcomes with classes, where it may be used, the text it inserts, and whether it can be inserted here; a version and a digest; the frontmatter fields the dialect defines | the palette; the about panel |
| **Validation** | valid or not; the stages run, each passed, failed or not run; the findings; the structure, when the text parses | the gutter, the findings list, the marks on states |
| **Instance** (optional) | unit, state, frames (the core's instance, 03C §3.2) | the active state and the path |

- **A kind is a string** the dialect owns, beyond the five the core knows (terminal, auto, call, wait, step). The
  viewer has a shape for the five and shows any other with the host's icon and word (WFU-C6).
- **A stage is a string** too: the core reports `parse` and `verify`; a host may add its own after them (pm: its
  invariants and the composition) and names them through the message port.
- **The catalogue's summaries are texts.** The core derives ids, parameters, outcomes and templates from the dialect;
  the words come from the host's catalogue by key (`workflow.block.<kind>.<id>`), with the id as the fallback.

## 3. The viewer

Four components. Each takes data and callbacks and holds only its own view state (what is expanded, what has focus).

| Component | Shows | Requirement |
|---|---|---|
| `UnitFlow` | the rail: entry pills, one node per state on an order line, exit pills | WFU-V1, -V3 to -V7 |
| `UnitOutline` | the same as a tree: the unit, its entries, each state with its routes and calls | WFU-V2, -V3 |
| `UnitText` | the text with line numbers and a gutter of marks; read-only here | WFU-V8 |
| `Findings` | the stages with their marks and the list of findings | WFU-V9 |

**A node of the flow:**

```
 ┌───────────────────────────────────────────────┐
 │▌ ◇ in-review                      wait · line 14 │   ▌ the host's decoration bar (WFU-V6), if any
 │    ↳ calls  document.review              [Open]  │   a call: the called unit, opened one step down
 │    finalized → released    withdrawn → draft     │   routes: outcome → target; a target is a link (WFU-V3)
 │    ✗ profile.review-call                         │   a finding in this state's lines, with its rule
 └───────────────────────────────────────────────┘
```

- **Order, not layout.** States stand in source order, joined by a quiet line without arrow heads. A route is text
  on its node; a route that leads back is as readable as one that leads on. Choosing a target moves the selection
  there (WFU-V3).
- **Selection is one value shared by all four.** The host holds `selected` (a state id) and passes it to each; a
  component reports a choice and never changes another. So a state chosen in the flow shows its lines in the text,
  and the cursor line in the text marks its node (`aria-current`).
- **One step down.** `Open` on a call reports the called unit; the host loads its structure and passes it with the
  `path` and a `back`. The viewer keeps no stack of its own (WFU-V4).
- **The active state** (WFU-V5): given an instance, the node of its current state carries the mark "here", and the
  frames give the path, outermost first. For a document in review the outer unit shows `in-review` as "here", and
  one step down `document.review` shows `asked`.
- **Decoration** (WFU-V6): the host may pass, per state id, a status (glyph, word, tone), a bar and up to two short
  facts. pm's plan view passes its run status, duration and task count this way. The viewer knows no meaning of
  them.
- **Flow or outline** (WFU-V2): `UnitView` is the pair with the switch between them. Which one shows first, and
  remembering the choice, is the host's.
- **Nothing is changed and no act is offered** (WFU-V10). A host that wants the offered acts beside the drawing
  renders its own control next to the viewer.
- **Mermaid stays the core's** (WFC-L1) for documentation and the terminal. The web drawing and the Mermaid text
  come from the same structure and need not look alike.

## 4. The editor

`UnitEditor` is the workspace: a left panel with three tabs, the text, and the viewer, over a band of findings.

```
 ┌────────────────────────────────────────────────────────────────────────────────┐
 │ host's head (snippet): what is open, the scope            [Validate] [host's act] │
 ├────────────────────┬─────────────────────────────┬────────────────────────────┤
 │ Units│Blocks│About │ UnitText, editable          │ UnitView (flow or outline) │
 ├────────────────────┴─────────────────────────────┴────────────────────────────┤
 │ Findings                                                                       │
 └────────────────────────────────────────────────────────────────────────────────┘
```

| Part | Behaviour | Requirement |
|---|---|---|
| the text | plain text, no wrapping, one line height shared by text and gutter; the cursor line selects its state | WFU-E1 |
| quiet validation | one second after the last key: `host.validate(text)`; every request is numbered and only the latest answer is shown; none is sent while the text is empty or a validation the person asked for is running | WFU-E2 |
| explicit validation | `Validate` announces its result in the findings band's live region; a later edit marks the result outdated | WFU-E3 |
| *Blocks* | the palette from `host.catalogue()`: groups in the dialect's order with counts, one search field over names, summaries and parameters, a detail with *Insert*; a block that cannot be used here says why. Reloaded when the host reports a new digest | WFU-E4 |
| *About* | the frontmatter fields the catalogue names, each bound to its line of the text; a field with a finding shows the rule | WFU-E5 |
| *Units* | the list from `host.units()`, in the host's groups, with the host's acts per row; and the intake: a file, pasted text, a template from the host | WFU-E6 |
| the draft | written through `host.drafts` after each change, restored on opening, cleared when the host's act succeeds; leaving with a changed draft asks first | WFU-E7 |
| the host's act | a snippet in the head. The editor tells it whether the text is valid, current and explicitly validated, and hands it the text and the validation | WFU-E8 |
| the diff | `TextDiff`: two texts line by line, for the host's own dialog | WFU-E9 |
| fixed parts | `fixed`: frontmatter fields and, by line range, parts of the text the host declares fixed; the panel shows them read-only with the host's reason, and an edit of the text there is refused by the host's own verifier as a finding. `readonly` turns the whole editor into the viewer with its panels | WFU-E10 |
| the phone | below the host's breakpoint token the three panes are tabs, the left panel a drawer | WFU-E11 |

**What the editor does not do:**
- It does not save, place, activate or remove. Those are the host's act and the host's dialogs (WFU-E8).
- It does not know levels, projects, an author or a signature. pm keeps them in its head snippet, its rows' acts
  and its placing dialog, and sets "modified" and "release" through a hook the editor calls on the first change.
- It does not decide what may be edited. In Audit Notary a document type's unit is held to the document profile
  (03D §3): the host opens the editor `readonly`, or with the profile's parts `fixed`, until Q5 is decided anew.

## 5. The two hosts

| | pm-web-app | Audit Notary |
|---|---|---|
| Viewer | the designer's structure pane; the plan view, with decoration | the category editor (the unit of a document category); the document sheet and the release page ("where it stands"), with the instance |
| Editor | the designer route: `UnitEditor` inside pm's view, which keeps projects, levels, placing, removing | the category editor, `readonly` at first; editable when Q5 allows it |
| `validate` | `POST /api/v1/workflows/validate` (exists) | a new request of the category editor (05A §3), on git-forms and the core |
| `catalogue` | `GET …/workflows/catalogue` (exists) | a new request; the document dialect with the document profile |
| the host's act | *Place…* with comparing and conflicts | save the draft, then activate with step-up and the migration report (03D §9) |
| drafts | the browser's storage, as today | a draft the server keeps, or the browser's storage: not decided |
| icons | its 42 workflow icons | the generic kinds only, at first |

## 6. How it is checked

- **The neutral example** (WFU-Q2): a small dialect and three units that are neither plans nor documents, with a
  structure, a catalogue and validations recorded as JSON. Every test of the package runs on them.
- **pm is the measure of the move** (WFU-Q1): the designer's test file and pm's end-to-end suite pass with their
  assertions unchanged. A test that asserts a pm word (a level, a project) stays in pm and tests pm's view.
- **The word test** (WFU-Q3): the package's sources contain none of the listed host words.
- **The gates of the base** (WFU-Q4) run on the package's own example pages, in both hosts' token sets.
