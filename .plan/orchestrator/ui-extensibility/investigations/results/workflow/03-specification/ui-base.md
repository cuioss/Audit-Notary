# 03B Specification: `ui-base`

How the requirements of 02B are met: what the base contains, where its boundary runs, and how two hosts with
different looks use the same controls. The types are 04B.

## 1. The one rule

**The base knows how a control behaves and is built. The host knows how it looks and what it says.**

```
                    host (pm-web-app, Audit Notary)
        tokens (colours, sizes)     message function     key registry     icons
               │                          │                   │             │
               ▼                          ▼                   ▼             ▼
 ┌─────────────────────────────────────────────────────────────────────────────┐
 │ ui-base                                                                     │
 │   controls   Button · Dialog · Tabs · TextField · RowMenu · …   (19)        │
 │   mechanisms focus and overlay · ids · portal · icon mask · safe text       │
 │   contract   the token names · the message keys of the base · the ports     │
 └─────────────────────────────────────────────────────────────────────────────┘
               ▲                                             ▲
        workflow-ui (viewer, editor)                 a host, control by control (UIB-D2)
```

The base imports nothing but `svelte`. Nothing in the repository it lives in is imported by it, and nothing in it
names a workflow (UIB-S2, UIB-X3).

## 2. What is in it

Three layers. A layer uses the ones above it only.

| Layer | Content | From |
|---|---|---|
| **Contract** (no code that renders) | the token contract; the message keys of the base with their default texts; the three ports: messages, keys, icons | new, written from what both hosts already agree on (07 §3) |
| **Mechanisms** | unique ids; the portal for overlays; the overlay rules (focus trap, return, Escape, outside click); the icon mask; stripping control sequences from a shown text | pm (`uniqueId.ts`, `portal.ts`, `outputSafety.ts`, `Icon.svelte`) and the overlay code inside pm's `Dialog` and `RowMenu` |
| **Controls** | the 19 of 07 §2 | per control: §7 |

**The 19 controls, by role:**

| Role | Controls |
|---|---|
| acts | `Button`, `IconButton`, `RowMenu`, `ActMenu` |
| choices | `SegmentedControl`, `Tabs`, `RadioGroup`, `SelectField` |
| input | `Field` (the frame: label, help, error), `FieldError`, `TextField`, `TextArea` |
| overlays | `Dialog`, `ConfirmDialog` |
| marks | `Icon`, `StatusLabel`, `CountBadge`, `Marker`, `EmptyState` |

**Deliberately not in it** (02B §7): the shell, page templates, the column engine, schema-driven forms, a key
registry, a theme switch, and every control only one host has a use for.

## 3. Look: the token contract

- **A control's style reads tokens and nothing else** (UIB-L1). A value that is not a token is a relation between
  tokens (`calc`), or `currentColor`, or a system colour in forced-colours mode.
- **The contract is the list of names**, grouped as both hosts group them today:

  | Family | Examples | Who sets the value |
  |---|---|---|
  | space, text, line, weight, radius, control, duration, ease, layer, focus | `--space-2`, `--text-sm`, `--radius-md`, `--control-height` | the host; the base ships the 55 values both hosts share today as a file a host *may* import |
  | color, shadow, state | `--color-surface`, `--color-danger`, `--shadow-popup` | the host, always |
  | font | `--font-sans`, `--font-mono` | the host, always |

- **A token local to a control** (`--ui-icon-size`, the line height of a text pane) is set by the control on its own
  root and is not part of the contract.
- **A missing token is found by a test** (UIB-L3): the base exports the list, and a host's test asserts that its
  token file defines every name in every theme. Both hosts have such a token test today (`styles/tokens.test.ts`).
- **No brand.** The base draws no logo, no mascot and no illustration; `EmptyState` takes the host's figure as a
  snippet.
- **What the base cannot make equal:** a control's *shape* is the base's (where the reason of a disabled button
  stands, how a tab is underlined). Two hosts with the same control and different tokens look related, not
  identical to their own older kit. That is the price of UIB-D1, and the catalogue (§6) is where it is seen.

## 4. Texts

- **Props first.** A label, a help text, a reason and an error come in as props, already resolved by the host.
- **The message port for the rest** (UIB-T2): the host calls `setMessages(t)` once at its root. A control asks the
  port and never a catalogue.
- **The base's own keys** live under `base.` (UIB-T3): closing a dialog, the required mark, "more acts" of a row
  menu, a count for assistive technology. The package ships them as `messages/en.json` and `messages/de.json`; a host
  merges them into its catalogue or answers the keys itself.
- **Without a host** (a test, the catalogue) the port falls back to the shipped English texts, so a control is never
  empty.

## 5. Accessibility and interaction

- **One implementation of the overlay rules** (UIB-A5) is used by `Dialog`, `ConfirmDialog`, `RowMenu`, `ActMenu`
  and `SelectField`: focus moves in, is trapped, returns to the opener; Escape and a click outside close; the layer
  comes from the layer tokens.
- **Lists and groups are one Tab stop** with arrow keys inside (`Tabs`, `SegmentedControl`, `RadioGroup`, the menus),
  as both hosts' design rules ask.
- **`disabledReason`** (UIB-A3) is the one way a control says why it cannot be used: it stays focusable, carries
  `aria-disabled`, ignores activation and shows the reason, which is also its description.
- **Keys** (UIB-A4): a control handles the keys of its own widget. A shortcut that belongs to a view (`Alt`+`O` to
  switch the flow and the outline) is registered through the key port; the host's registry decides about conflicts
  and shows the shortcut in its own help. Without a host registry the port binds the key to the control's root.
- **Never colour alone:** a state has a glyph or a word beside its colour (`StatusLabel`, `Marker`, the error of a
  field).
- **The gates** (UIB-A2) run in the base's own build, twice: once per host token set (§6).

## 6. Technology and the catalogue

- **Runes only** (UIB-X1). The 11 controls that are legacy syntax in pm are rewritten on the way in. That is an
  improvement pm needs anyway, done once instead of in two places, and it is the moment a control's interface is
  decided with both hosts' needs on the table (§7).
- **Snippets, not slots.** A control that takes content takes a snippet (`children`, `icon`, `actions`).
- **A package** `ui-base`, built with the Svelte packaging tool, with `svelte` as its only peer (UIB-X2). Subpath
  exports per control, so a host loads what it uses.
- **The catalogue** (UIB-X5) is a small static page of the package's own, not shipped to a host: every control in
  every state, switchable between the token sets of the two hosts, in light, dark and forced colours. The gates run
  against it. It is also where a control's interface is reviewed before a host adopts it.
- **The two token sets are test data.** The base keeps a copy of each host's token file with its source and commit
  (UIB-D3). They are not exported.

## 7. Where each control comes from

The rule: **the interface is decided once, runes only, taking from both hosts** (UIB-D2). The code is taken from the
host that is nearer to it.

| Control | Code from | Why | Interface notes |
|---|---|---|---|
| `Icon` | either: the same interface in both | — | the mask mechanism; the host supplies the URL map (the icon port) |
| `ConfirmDialog`, `RowMenu`, `ActMenu`, `CountBadge`, `Marker` | pm | A has none | rewritten to runes |
| `Button`, `IconButton` | A | runes already; says the reason beneath itself | takes pm's `shortcut` and `size`; `busy` is the one word for pm's `loading` |
| `Dialog` | A | runes already | pm's overlay rules are the same; merged into the mechanism of §5 |
| `TextField`, `TextArea`, `Field`, `FieldError`, `SelectField`, `RadioGroup` | pm | runes already in pm, and the designer's tests are written against them | named by role, not by A's `FieldFrame`, `Select` and `ChoiceGroup`; A's rule that a mark beside a field is part of its description is taken over |
| `Tabs`, `SegmentedControl`, `StatusLabel`, `EmptyState` | A (`StageTabs` for `Tabs`) | runes already | `Tabs` loses the stage words; A's `sealed` on `StatusLabel` stays A's |

- **This table is a proposal per control**, checked only as far as 07 §3 goes: the interfaces of `Button` were read,
  the others were compared by RESULT-INV-01 and not read again here.
- **A host is not forced to adopt** (UIB-D1), **and pm has a reason to.** A control that pm still has in legacy
  syntax is replaced by the base's when the base's is ready: pm then has no second rewrite to do (05U §3). Audit
  Notary, whose controls are runes already, adopts one where the shared interface serves it.

## 8. Moving out later

The base is built to leave the repository without a change to its code (UIB-X3):

| What | How it is kept movable |
|---|---|
| imports | none from the repository; a lint rule of the package forbids a path that leaves it |
| name and namespace | neutral: the package is `ui-base`, the keys `base.`, no "workflow" anywhere; a test searches for the word |
| version | its own, by semantic versioning; the workflow UI names a range of it, as a host does |
| build and tests | complete inside the package directory: its own scripts, its own catalogue, its own gates |
| history | one directory; a history-preserving split of that directory is the move |

What the move then changes is the place the package is published from, and one line in each consumer.
