# 04B Technical design: the types of `ui-base`

How the specification of 03B becomes a Svelte package: its layout, its ports, and the interface of its controls.
02B states what the base must do.

**Status: a proposal.** Nothing here is built. §7 lists the decisions still to take. Where this page and 03B
disagree, 03B holds. The interfaces of pm's and Audit Notary's controls were read as far as 07 §3 says; a control
whose interface is given here without that reading is marked.

**Conventions** (02B §5):
- Svelte 5, runes only. Props are one `interface Props`, read with `$props()`. Content is a `Snippet`.
- TypeScript, strict. A closed choice is a union of string literals.
- No default export of a value with state: a module that is imported runs nothing.

## 1. The package

```
 ui/base/                           the package ui-base
 ├── package.json                   peer: svelte ^5; no dependency
 ├── src/lib/
 │   ├── contract/   tokens.ts · messages.ts · keys.ts · icons.ts · messages/en.json · messages/de.json
 │   ├── mechanism/  ids.ts · portal.ts · overlay.svelte.ts · safeText.ts
 │   ├── controls/   Button.svelte · Dialog.svelte · … (19) · each with its test
 │   └── index.ts    the named exports
 ├── src/catalogue/                 the catalogue pages; not packaged
 └── src/test/                      the two hosts' token files as test data, with source and commit
```

```json
"exports": {
  ".":             { "types": "./dist/index.d.ts", "svelte": "./dist/index.js" },
  "./controls/*":  { "types": "./dist/controls/*.svelte.d.ts", "svelte": "./dist/controls/*.svelte" },
  "./tokens":      "./dist/contract/tokens.js",
  "./structure.css": "./dist/contract/structure.css",
  "./messages/*":  "./dist/contract/messages/*.json"
}
```

- **`./structure.css`** holds the 55 token values both hosts share today. Importing it is the host's choice; a host
  that sets every token itself imports nothing.
- **Built with the Svelte packaging tool** (`@sveltejs/package`), a development dependency that needs the owner's
  approval like every dependency.

## 2. The token contract

```ts
// contract/tokens.ts
export const STRUCTURE_TOKENS = ['--space-1', '--space-2', /* … */ '--control-height', '--layer-popup'] as const;
export const COLOUR_TOKENS    = ['--color-surface', '--color-text', '--color-danger', /* … */] as const;
export const FONT_TOKENS      = ['--font-sans', '--font-mono'] as const;
export const TOKEN_CONTRACT   = [...STRUCTURE_TOKENS, ...COLOUR_TOKENS, ...FONT_TOKENS] as const;

/** For a host's own test: the names its token file leaves undefined, per theme selector. */
export function missingTokens(css: string, themes?: readonly string[]): Record<string, string[]>;
```

- **The first list is the 64 names of 07 §3**, sorted into the three groups. It grows with a control and never
  silently: a test of the base fails when a control reads a token that is not in the list.
- **`missingTokens`** reads a token file as text. A host calls it in the token test it already has.

## 3. The message port

```ts
// contract/messages.ts
export type Messages = (key: string, params?: Record<string, string | number>) => string;

export function setMessages(messages: Messages): void;     // the host, once, at its root component
export function messages(): Messages;                      // a control, in its script
export const BASE_KEYS: readonly string[];                 // every key under `base.` a host should answer
```

- **Svelte context carries it**, so two roots on one page (a host and the catalogue) do not share one.
- **A host with a store** passes a function that reads it: `setMessages((k, p) => get(t)(k, p))`. Reactivity to a
  change of language is the host's: both hosts re-render from their root when the locale changes.
- **The fallback** is the shipped English JSON, then the key itself.

## 4. The key port and the icon port

```ts
// contract/keys.ts
export interface KeyBinding { key: string; alt?: boolean; ctrl?: boolean; shift?: boolean;
                              label: string; run: () => void; }
export interface KeyRegistry { register(scope: HTMLElement, binding: KeyBinding): () => void; }

export function setKeyRegistry(registry: KeyRegistry): void;        // the host; optional
export function bindKey(scope: HTMLElement, binding: KeyBinding): () => void;   // a view of a package

// contract/icons.ts
export type IconResolver = (id: string) => string | undefined;      // the URL of the icon's SVG
export function setIcons(resolver: IconResolver): void;             // the host, once
```

- **`bindKey` without a registry** listens on `scope`. With one it hands the binding to the host, which may refuse
  a conflict, show the shortcut in its help and scope it as its own rules ask. Each host's `shortcuts.ts` gets a
  thin adapter; neither is replaced (UIB-A4).
- **`Icon` draws a mask** in `currentColor` from the URL the resolver returns, as both hosts' `Icon` do today. The
  base ships the handful of glyphs its own controls need (close, chevron, check, more); a host's resolver may
  answer those ids itself.

## 5. The overlay mechanism and the controls

```ts
// mechanism/overlay.svelte.ts
export interface OverlayOptions { opener?: HTMLElement | null; modal: boolean; onClose: () => void;
                                  closeOnOutside?: boolean; }
export function overlay(node: HTMLElement, options: OverlayOptions): { destroy(): void };   // an attachment
```

One implementation of: move focus in, trap it when modal, return it to the opener, Escape, outside click, the
portal and the layer token. `Dialog`, `ConfirmDialog`, `RowMenu`, `ActMenu` and the popup of `SelectField` use it.

**The interfaces.** Each control is one `interface Props`. The ones that carry a decision:

```ts
// Button
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
interface Props extends Omit<HTMLButtonAttributes, 'children'> {
  variant?: ButtonVariant;            // default 'secondary'
  size?: 'sm' | 'md' | 'lg';          // from pm
  icon?: string;                      // an icon id
  busy?: boolean;                     // pm's `loading`
  disabledReason?: string | null;     // focusable, aria-disabled, the reason shown and described
  reasonAlign?: 'start' | 'end';      // from Audit Notary
  shortcut?: string;                  // shown beside the label; binding it is the view's (bindKey)
  children: Snippet;
}

// Dialog
interface Props { open: boolean; title: string; size?: 'sm' | 'md' | 'lg'; opener?: HTMLElement | null;
                  onClose: () => void; children: Snippet; actions?: Snippet; }

// Tabs
interface TabItem { id: string; label: string; count?: number; countLabel?: string;
                    disabledReason?: string | null; }
interface Props { items: TabItem[]; selected: string; label: string; onSelect: (id: string) => void;
                  panel: Snippet<[TabItem]>; }

// Field (the frame every input sits in)
interface Props { label: string; help?: string; error?: string | null; required?: boolean;
                  mark?: string;      // a word beside the field, part of its description (Audit Notary)
                  children: Snippet<[{ id: string; describedBy: string }]>; }

// RowMenu
interface RowMenuItem { id: string; label: string; icon?: string; danger?: boolean;
                        disabledReason?: string | null; run: () => void; }
interface Props { items: RowMenuItem[]; label: string; }
```

| Control | Interface in one line |
|---|---|
| `IconButton` | `Button` without children: `icon`, `label` (its name), `pressed?` |
| `ConfirmDialog` | `Dialog` with `message`, `confirmLabel`, `danger?`, `onConfirm` |
| `ActMenu` | a `Button` that opens the items of a `RowMenu` |
| `SegmentedControl` | `options: {id, label, icon?}[]`, `selected`, `label`, `onSelect` |
| `RadioGroup` | `options: {id, label, help?, disabledReason?}[]`, `selected`, `label`, `onSelect` |
| `SelectField` | `Field` props, `options: {id, label}[]`, `value`, `onChange` |
| `TextField`, `TextArea` | `Field` props, `value` (bindable), the native attributes; `TextArea` adds `rows`, `monospace?` |
| `FieldError` | `message`, `id` |
| `StatusLabel` | `tone: 'neutral' \| 'running' \| 'attention' \| 'danger' \| 'success'`, `label`, `glyph?` |
| `CountBadge` | `count`, `label` (for assistive technology) |
| `Marker` | `kind: 'error' \| 'warning' \| 'info'`, `label` |
| `EmptyState` | `title`, `text?`, `figure?: Snippet`, `actions?: Snippet` |
| `Icon` | `id`, `size?: 16 \| 20 \| 24`, `label?` |

Read against the sources: `Button` (the four variants are the same in both hosts), `Icon`, `StatusLabel`'s tones
and `Tabs`' items (pm). The others
are written from the role each has in the designer and are settled when the control is ported (§7, B2).

## 6. Tests and gates

| Check | Where | What |
|---|---|---|
| unit tests | beside each control | props, keyboard, focus, `disabledReason`, the texts through the port |
| the token test | `contract/tokens.test.ts` | every `var(--…)` in `controls/` and `mechanism/` is in the contract or set by the control itself |
| the literal test | the package | no text a person reads in a `.svelte` file outside a prop default that is a key |
| the boundary test | the package | no import path leaves `ui/base`; the word "workflow" occurs nowhere |
| the catalogue gates | the package's own build | axe, forced colours, 200 % text, the phone width: once per host token set |
| a host's token test | each host | `missingTokens(itsTokenFile)` is empty |

## 7. Decisions still to take

| # | Question | Proposal |
|---|---|---|
| B1 | The package's name and scope: `ui-base` here is a working name | a neutral scoped name under the owner's organisation. The repository's name is decided (`cui-workflow`, 05C §2) and is not the base's: the base must be able to leave it |
| B2 | The interface of each control: decided in one pass before any is built, or control by control as it is ported | control by control, each reviewed in the catalogue with both hosts' token sets; the first ones ported are the ones the viewer needs (05U §2) |
| B3 | Whether the base ships `structure.css` with the 55 shared values, or names only | ship it as an optional file: a third host then starts with a working scale, and the two hosts need not import it |
| B4 | Reacting to a change of language: the host re-renders, or the port is a store | the host re-renders (§3); a store in the interface is against UIB-X1 |
| B5 | Whether `shortcuts.ts` of one host becomes the base's registry after all | no: two implementations that differ in 1,370 lines are a project of their own; the port keeps both |
| B6 | How the package reaches a host: a public npm registry, the organisation's package registry, or a Maven artifact the host's build unpacks | not proposed here: it is the same decision for `workflow-ui` and belongs to 05U §4 |
| B7 | Whether Audit Notary's generic controls that pm lacks (`Tooltip`, `Combobox`, `Disclosure`) join the base now | no (UIB-S1): they join when the workflow UI or pm needs one |
