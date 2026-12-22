# 02U Requirements: the workflow viewer and editor (`workflow-ui`)

What the shared user interface for workflows must do. It has two parts: the **viewer**, which shows a unit and where
an instance stands in it, and the **editor**, which changes a unit's text. Both are for every client of the core:
pm-web-app, where the editor exists today as the process designer, and Audit Notary, where workflows are to be set
up and adapted as well (owner, 2026-12-22). The evidence is 07; the specification is 03U and the types are 04U.

**Vocabulary.** A *host* is a web app that embeds the viewer or the editor. The *contract* is the three payloads the
core derives (02C §6): the structure of a unit, the catalogue of building blocks, and the validation result. A
*finding* is one refusal of the verifier, with rule, line and column.

**Needed by:** P = pm-web-app, A = Audit Notary.

## 1. Common to both parts

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFU-C1 | Both parts work on the contract alone. They know no word of a dialect: not "plan", "phase" or "project", not "document", "review" or "release". | owner (one UI for every client); B2 in spirit | P, A |
| WFU-C2 | The browser never parses a unit's graph. The structure it draws is the one the server derived from the same text. | pm (`process-designer.adoc`: "the runtime's parse of the text, never the client's") | P, A |
| WFU-C3 | The components send no request themselves: everything they need comes through props and through ports. The package ships one implementation of the ports, a client for the REST interface of `workflow-api`; a host may pass its own. | owner (reuse in two apps; a Jakarta REST API, 2026-12-22) | P, A |
| WFU-C4 | Both rest on `ui-base` for every general control and obey its rules for look, texts and accessibility (02B). | owner (the technical base) | P, A |
| WFU-C5 | Every text has a message key in the namespace `workflow.`, with default texts in English and German that the host may replace. A name a dialect brings (a state, an act, a block) is shown as the host resolves it, or as its id. | 07 §2 (140 keys, 131 under `designer.`); A's rule against literals | P, A |
| WFU-C6 | An icon is named by an id. The viewer ships the icons of the generic kinds (state, call, entry, exit, terminal, wait); the host resolves every other id and may leave one unresolved. | pm (`workflowIcons.ts`: 42 icons, most of them pm's units and phases) | P, A |
| WFU-C7 | The viewer can be used without the editor, and loading it does not load the editor. | owner ("the viewer we need as well") | A, P |

## 2. The viewer

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFU-V1 | A unit is shown as a flow: its states in order, each with its kind, its acts or its action, its outcomes with their targets, and the unit it calls. Its entries and exits are shown with it. | pm (`FlowRail`) | P, A |
| WFU-V2 | The same unit is shown as an outline, a tree a screen reader walks; a person switches between the two, and the choice is the host's to remember. | pm (`OutlineTree`, the switch Flow / Outline) | P, A |
| WFU-V3 | Every route is readable: the outcome and where it leads. Choosing a target selects that state. | orchestrator: a document unit has routes back (`withdrawn -> draft`), and the rail draws no edges | A, P |
| WFU-V4 | A called unit can be opened one step down and left again, with the path shown. | pm (`path`, `back`, `onOpenCall`) | P, A |
| WFU-V5 | Where an instance is given, the state it stands in is marked, and the frames of its call stack are the path. | owner (WFC-L1: "the active state marked"); A (where a document stands) | A, P |
| WFU-V6 | A host can decorate a state with what only it knows: a status, a duration, a count. The viewer lays the decoration out and never interprets it. | pm (the plan view's `status`, `duration`, `tasks` on a node) | P |
| WFU-V7 | A finding marks the state it lies in, with its rule. | pm | P, A |
| WFU-V8 | A unit's text is shown read-only with line numbers and finding marks; choosing a state shows its lines, and choosing a line selects its state. | A (05A §4: "the unit text read-only"); pm (the read-only compiled units) | A, P |
| WFU-V9 | The findings of a validation are listed with stage, rule, line, column and message; choosing one shows its line. | pm (`WorkflowValidationResults`) | P, A |
| WFU-V10 | The viewer changes nothing and offers no act of an instance. The acts a person may take stay the host's (A: the transition bar). | orchestrator: an act needs the host's rights, step-up and requests | A |

## 3. The editor

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFU-E1 | A unit's text is edited as plain text, with line numbers and with every finding marked at its line. | pm | P, A |
| WFU-E2 | The structure beside the text follows the text: after a pause in typing it is validated quietly and drawn anew; the last request wins, and an older answer is dropped. | pm ("Kept in step") | P, A |
| WFU-E3 | An explicit validation reports each stage and each finding, and says when the text has changed since. | pm ("Validating") | P, A |
| WFU-E4 | The building blocks of the dialect are offered in groups, searchable, each with its parameters, its outcomes, where it may be used and the text it inserts. Inserting puts that text at the cursor. | pm (`BlockPalette`) | P, A |
| WFU-E5 | The unit's frontmatter is edited in a panel kept in step with the text both ways. The text stays the source: an unknown field and a comment survive an edit. Which fields the panel shows is the dialect's. | pm (`frontmatter.ts`); 03C §4 (the frontmatter's keys are dialect words) | P, A |
| WFU-E6 | A unit is opened from a list the host supplies, from a file, from pasted text or from a template. | pm ("Choosing the Input") | P, A |
| WFU-E7 | An unsaved text survives a reload on the same device, and leaving it asks first. Where it is kept is the host's. | pm ("The Draft") | P, A |
| WFU-E8 | The editor ends in one act of the host: *use this text*. What that means (placing a unit at a level; saving and activating a category with step-up and a migration report) is the host's, with its own dialogs. The act is offered only for the explicit, current, valid text. | pm ("Placing"); A (05A §4) | P, A |
| WFU-E9 | Two texts are compared line by line: the draft against what it replaces. | pm (`lineDiff`, the placing dialog) | P, A |
| WFU-E10 | A host can make the editor read-only, and can fix parts of a unit: the editor then shows them and refuses to change them, with the host's reason. | pm ("The interface of a replacing unit"); A (a document type's unit under the document profile) | P, A |
| WFU-E11 | At phone width the three panes become tabs, and everything stays reachable. | pm ("At Phone Width") | P, A |

## 4. Quality

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFU-Q1 | pm-web-app shows no difference after it moves onto the shared parts: its designer's tests (4,648 lines) and its end-to-end suite stay green with their assertions unchanged, but for imports and message keys. | owner (pm must not lose); 07 §1 | P |
| WFU-Q2 | Each part has its own tests against the contract, with a neutral example dialect that is neither pm's nor the documents'. | WFU-C1 | P, A |
| WFU-Q3 | No word of a host appears in the package: a test searches for the terms, as the core's does (02C B1). | WFU-C1 | P, A |
| WFU-Q4 | The package passes the gates of 02B (UIB-A2) in both hosts' token sets. | UIB-A2 | P, A |

## 5. Out of scope

| Excluded | Trigger to reconsider |
|---|---|
| A graph drawing with edges and automatic layout: the flow is a rail, and a route is text (WFU-V3) | a unit whose routes cannot be followed as text |
| Editing by dragging states and edges | a host whose authors do not write text |
| Syntax highlighting and completion inside the text | authors asking for it; it needs a tokeniser in the browser, against WFU-C2 in spirit |
| The composed process of a plan ("if a plan started now"), projects, levels, placing, author, release and signature | pm keeps them in its own view (WFU-E8) |
| The acts of a running instance, tasks, review records | each host (WFU-V10) |
| Editing a document type's unit freely in Audit Notary: the editor is built for it, the rule that allows it is not decided (Q5, 03D §3) | the owner's decision on the document profile as a minimum |

## 6. Where each requirement is met

| Requirement | Met in |
|---|---|
| WFU-C1 to -C7 | 03U §1, §2; 04U §1, §2 |
| WFU-V1 to -V10 | 03U §3; 04U §3 |
| WFU-E1 to -E11 | 03U §4; 04U §4 |
| WFU-Q1 to -Q4 | 03U §6; 05U §2 |
