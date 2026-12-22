# 05U Rollout: the user interface modules

Where `ui-base` (02B) and `workflow-ui` (02U) live, in which order they are built, and what changes in the two web
apps. The Java module's rollout is 05C; the evidence is 07.

## 1. The repository gains three modules

```
 cui-workflow (the repository, 05C §2)
 ├── workflow-core/      Java · Maven Central          the engine (02C)
 │     └── describe      structure, catalogue, validation as records (04C §7)
 ├── workflow-api/       Java · Maven Central          the REST API: a Jakarta REST interface and its records (04U §6)
 └── ui/                 an npm workspace
       ├── base/         ui-base       Svelte          the technical base (02B); built to move out (03B §8)
       └── workflow/     workflow-ui   Svelte          viewer and editor (02U)
```

**Dependencies.** An arrow is "depends on"; none other is allowed.

```
 pm-web-app ──────────┐                         ┌──► ui-base ──► svelte
                      ├──► workflow-ui ─────────┤
 Audit Notary web-app ┘        │                └──► svelte
        │                      │ types only: the contract mirrors the records of
        └──► ui-base           ▼ workflow-core/describe; no build dependency between npm and Maven
             (control by control, optional)
```

- **No build edge between the Java modules and the packages.** The contract is written twice, as the records of
  `workflow-api` and as TypeScript types. A Java test writes the recorded JSON of the neutral example (04U §1) and a
  test of the package reads it, so the two cannot drift unnoticed.
- **`workflow-api` brings one dependency,** the Jakarta REST API, and it brings it to this module only: the core
  stays without it (05C §1).
- **The Maven build drives npm** in both web apps today (`frontend-maven-plugin`). The repository's build does the
  same for `ui/`, so one command builds and tests everything.
- **Why the base lives here for now:** its first and only certain user is the workflow UI, and a repository per
  package before a second user exists is the cost RESULT-INV-01 named. It moves out when a host adopts controls
  for their own sake (§3).

## 2. Order

```
 U1  workflow-core: the package describe (Structures, Catalogues, Validations); workflow-api: the interface,
     its records and the recorded neutral example
 U2  ui-base: the contract and the mechanisms; then the controls the viewer needs
     (Icon, Button, IconButton, StatusLabel, CountBadge, Marker, SegmentedControl, EmptyState)
 U3  workflow-ui/viewer: UnitFlow, UnitOutline, UnitView, UnitText, Findings
 U4  pm-web-app on the viewer: the designer's structure pane and the plan view
 U5  ui-base: the remaining controls (Dialog, ConfirmDialog, Tabs, the fields, RowMenu, ActMenu)
 U6  workflow-ui/editor: UnitEditor and its parts, cut out of pm's designer
 U7  pm-web-app on the editor: its designer keeps projects, levels, placing and removing around it
 U8  Audit Notary: the viewer in the category editor and on the document sheet (with AN-WF-2, 05A §6)
 U9  Audit Notary: the editor, read-only at first; editable after the owner's decision on Q5
```

| Step | Waits for | Measure |
|---|---|---|
| U1 | step 1 of 05C §4 (the core exists) | the example's JSON is produced by the core's own tests |
| U2, U3 | nothing but each other: they can be built against the example before the core is done | the package's tests and gates, in both token sets |
| U4 | U3 | pm's tests of `FlowRail`, `OutlineTree`, the plan view and the designer, assertions unchanged (WFU-Q1) |
| U5, U6 | U4 | the same, for `ProcessDesigner.test.ts` (4,648 lines) |
| U7 | U6 | pm's end-to-end suite |
| U8 | U3, and 05A's requests for a category's unit | Audit Notary's sweeps |
| U9 | U6; the catalogue and validate requests in Audit Notary's server (AN-WF-3) | — |

- **U2 and U3 need no server and no core.** The recorded example is their input, so the UI work starts with the
  core's (owner, 2026-12-22: no proof beforehand, 05C §4).
- **pm moves first** (04U, U8): it has the tests that say whether the cut lost anything. A dead end is reverted as
  in 05C §4: pm keeps its own components until it is green on the shared ones.
- **Sizes**, from 07 §2: the base is about 4,630 lines of donor code, of which 11 controls are rewritten to runes, a
  rewrite pm owes itself in any case; the viewer about 1,900; the editor about 2,900 moved and 1,700 that stay in pm's
  view. These are the donor's sizes, not an estimate of effort.

## 3. What changes in each web app

**pm-web-app**

| Today | Afterwards |
|---|---|
| `FlowRail`, `OutlineTree`, `WorkflowValidationResults`, `WorkflowIcon` | imported from `workflow-ui/viewer`; pm keeps its 37 unit and phase icons and resolves them through the icon port |
| `views/ProcessDesigner.svelte` (4,017) | pm's designer view around `UnitEditor`: the head, the project select, levels, the placing and removal dialogs |
| `BlockPalette`, `frontmatter.ts`, `lineDiff.ts` | imported from `workflow-ui/editor` |
| the plan view's rail | a `Structure` built from the process tree, with decoration (04U, U7) |
| the 131 message keys under `designer.` | the generic ones move to `workflow.` with the package's default texts; pm's catalogue keeps the ones of its own view. `process-designer-texts.adoc` is split with them |
| its 11 base controls in legacy syntax | replaced by the base's as each is ready (U2, U5): the rewrite to runes happens once, in the base. Its other controls stay until pm wants the shared one |
| `doc/design/web-app/process-designer.adoc`, `components.adoc` (FlowRail, OutlineTree), `workflow-visual-language.adoc` | the generic parts move to the repository's documentation; pm's pages keep what is pm's and point there |

**Audit Notary web app** (every change goes through `/audit-notary-design`)

| Today | Afterwards |
|---|---|
| `views/categories/CategoryEditorView.svelte`: the definition files | plus the unit: `UnitText` read-only, `UnitView`, `Findings`, and the migration report beside them (05A §4) |
| the document sheet and `ReleaseFlow`: the state as a word | plus `UnitView` with the instance: where the document stands |
| `TransitionBar` | unchanged by this page: the offered acts stay the host's (WFU-V10) |
| its token file | a test with `missingTokens`. It defines all 64 names the donor's controls read today (07 §3) |
| its own controls | stay (UIB-D1) |
| `messages_*.properties` | the keys under `workflow.` and `base.`, with the package's defaults as the start |
| `doc/concepts/web-app.adoc`, _Open Questions_ 1 ("which components move into a shared component package") | answered by this set: the base, as far as 02B §1 goes |
| `doc/concepts/visual-design.adoc` | how a control of the base takes "The Register": through the tokens |

**Adoption beyond that is each host's own plan:** a host replaces one of its controls by the base's (UIB-D2).
Nothing in this set schedules it for a control that is runes already.

## 4. Publishing

| | Java module | The two packages |
|---|---|---|
| Decided | Apache-2.0 on Maven Central (Q14) | the licence is no obstacle: both donor repositories are the owner's own (owner, 2026-12-22) |
| Open | — | the registry, and the names |

The two web apps consume no package of each other today, and neither `package.json` has `exports` or
`publishConfig` (RESULT-INV-01 §C). Three ways exist and none is chosen here:

| Way | For | Against |
|---|---|---|
| a public npm registry | the usual way; any host installs it | a second release channel beside Maven Central, with its own credentials and its own "cannot be withdrawn" |
| the organisation's package registry | no public release before 1.0 | not checked here: what a consumer's build then needs in order to read it |
| a Maven artifact that holds the built package, unpacked by the host's Maven build | one channel, one version, one release runbook; snapshots work as for the Java module | unusual for npm tooling; the host's `package.json` then points at a local directory |

Until a way is chosen, the two hosts can consume the packages from a checkout of the repository, which is enough
for U4 and U8 on a developer's machine and not for CI.

## 5. Risks

| Risk | Handling |
|---|---|
| two kits in one app: its own controls and the base's inside the workflow views | accepted (UIB-D1); the base takes its look from the same tokens, and the catalogue shows both hosts' looks before a host ships it |
| the base's control looks unlike the host's own next to it | the same tokens bound the difference to shape; a host that minds replaces its own control (§3) |
| the cut through `ProcessDesigner.svelte` breaks behaviour that only its 4,648 lines of tests know | those tests are the measure, moved with the code they test; pm goes first |
| Audit Notary's gates (forced colours, the sweeps) fail on a control that passes pm's | the base's gates run in both token sets (UIB-A2), before a host sees the control |
| the contract drifts between Java and TypeScript | the recorded example is read by both sides' tests (§1) |
| the UI grows a second parser to offer more comfort | WFU-C2 forbids it; highlighting and completion are out of scope (02U §5) |
| the base attracts everything "general" and becomes a third kit nobody owns | UIB-S1: it grows only by a control a second user needs; its scope is a requirement, not a habit |
| a free editor in Audit Notary lets an administrator break the document profile | the editor is read-only or has fixed parts there until Q5 is decided (03U §4) |
