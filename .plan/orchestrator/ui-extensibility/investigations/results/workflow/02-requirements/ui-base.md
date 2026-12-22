# 02B Requirements: `ui-base`

What the technical base of the user interface must do: the general controls and mechanisms that the workflow viewer
and editor (02U) rest on. It is a module of the core's repository for now and is built so that it can move to a
repository of its own later (owner, 2026-12-22). The evidence is 07; how the requirements are met is 03B, and the
types are 04B.

**Vocabulary.** A *host* is a web app that uses the base: pm-web-app and Audit Notary's web app today. A *control* is
a component a person operates (a button, a field, a dialog). A *token* is a CSS custom property.

**Needed by:** U = the workflow UI (02U), P = pm-web-app, A = Audit Notary's web app. A requirement needed by U alone
is in the base only because the workflow UI must not carry general controls of its own.

## 1. Scope

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| UIB-S1 | The base holds what the workflow UI needs and what is general: the 19 controls and the helpers of 07 §2. It grows only by a control that a second user needs. | owner; 07 §2 | U |
| UIB-S2 | The base holds no workflow word, no word of a host and no request to a server. | owner ("so we can later move it out") | U, P, A |
| UIB-S3 | The base holds no shell, no navigation, no page template, no router and no store of application state. Those stay each host's. | RESULT-INV-01 §C (the shells have the same role and different interfaces) | P, A |

## 2. Look

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| UIB-L1 | Every colour, size, radius, shadow and duration of a control is read from a token. The base contains no colour value and no font. | 07 §3: every brand and semantic colour differs between the hosts; A's visual language must stay its own | P, A |
| UIB-L2 | The tokens the base reads are a published list, the token contract. A host that defines them all gets every control in its own look. | 07 §3: 64 of the 69 names exist in both hosts today | P, A |
| UIB-L3 | A host is told when it lacks a token of the contract: by a test the base ships, not by a control that looks wrong. | orchestrator | P, A |
| UIB-L4 | Light, dark and forced colours work through the host's tokens and the system colours alone; the base keeps no theme switch. | both hosts have the same theme mechanism (RESULT-INV-01 §C) | P, A |

## 3. Texts

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| UIB-T1 | No control contains a text a person reads. A visible or spoken text is a prop, or a message key resolved by the host. | A's lint against text literals; B's vocabulary lint | P, A |
| UIB-T2 | The host hands the base one message function, once. A control never imports a host's catalogue. | both hosts call `$t(key, params)` and differ behind it (07 §3) | P, A |
| UIB-T3 | The few texts the base itself needs (close a dialog, a required mark, a count) have keys in a namespace of the base, with default texts in English and German that a host may replace. | orchestrator | P, A |

## 4. Accessibility and interaction

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| UIB-A1 | Every control is fully operable by keyboard and names itself to assistive technology. A state is never shown by colour alone. | both hosts' design rules (`components.adoc` "Rules Every Component Keeps"; `visual-design.adoc`) | P, A |
| UIB-A2 | Every control passes both hosts' gates: the axe checks, forced colours, 200 % text size and the phone width. | A's sweeps; B's end-to-end suite | P, A |
| UIB-A3 | A control that cannot be used now stays focusable and says why (`disabledReason`), in the same way everywhere. | both hosts' `Button` | P, A |
| UIB-A4 | Keys are registered through one small port. The base ships no global key registry: each host has its own, and they differ (07 §3). | 07 §3 | P, A |
| UIB-A5 | A dialog, a menu and a popup keep the focus rules in one place: trap, return to the opener, close on Escape. | both hosts' `Dialog` | U, P, A |

## 5. Technology

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| UIB-X1 | Svelte 5 with runes only: no `export let`, no `<slot>`, no store in a control's interface. | A is runes only; B's 11 legacy controls are modernised by the same step (07 §2) | A, P |
| UIB-X2 | `svelte` is the only runtime dependency, as a peer. | 07 §1: the designer's closure has no other | P, A |
| UIB-X3 | The base is one package with its own version, its own tests and its own changelog. It imports nothing of the repository it lives in. | owner ("later move it out") | — |
| UIB-X4 | Importing the base runs no code that needs a browser, so a host can build and test without one. | both hosts build statically and test in jsdom | P, A |
| UIB-X5 | Every control has a unit test of its interface and its keyboard behaviour, and a page in a catalogue of the base that shows each state in both hosts' token sets. | orchestrator; UIB-L2 needs a place to be seen | P, A |

## 6. Adoption

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| UIB-D1 | A host need not replace its own controls to use the workflow UI. Its kit and the base live side by side. | 07 §5.5: neither kit can be the base as it is | P, A |
| UIB-D2 | A host may replace one of its controls by the base's, one at a time; pm does so for each control it still has in legacy syntax, so that a control is modernised once. The base's interface of a control is therefore decided once, with both hosts' needs on the table. | owner (reuse); RESULT-INV-01 (22 pairs with different interfaces) | P, A |
| UIB-D3 | A control copied from a host records where it came from and at which commit, as both hosts do for copies today. | RESULT-INV-01 §C ("record each copy") | — |

## 7. Out of scope

| Excluded | Trigger to reconsider |
|---|---|
| The shell: app frame, navigation rail, top bar, command palette | a third host, or one host adopting the other's shell |
| Page templates and the column engine (`columnWindow.ts`, identical in both hosts today) | the first shared page |
| Form generation from a schema (A's `forms/`) | pm needing schema-driven forms |
| Charts, seals, scores, chat, plans: each host's domain | — |
| A's generic controls that pm lacks (`Tooltip`, `Combobox`, `Disclosure`) | the workflow UI or pm needing one (UIB-S1) |
| A design of its own: the base has an interface and a structure, and takes its look from the host | — |

## 8. Where each requirement is met

| Requirement | Met in |
|---|---|
| UIB-S1 to -S3 | 03B §1, §2 |
| UIB-L1 to -L4 | 03B §3; 04B §2 |
| UIB-T1 to -T3 | 03B §4; 04B §3 |
| UIB-A1 to -A5 | 03B §5; 04B §4, §5 |
| UIB-X1 to -X5 | 03B §6; 04B §1, §6 |
| UIB-D1 to -D3 | 03B §7; 05U §3 |
