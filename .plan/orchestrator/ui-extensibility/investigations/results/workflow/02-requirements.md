# 02 Requirements

"Must" throughout. This page says *what*; the argument values, file names and wire shapes are in 03.

**Sources:**
- **owner**: the owner's decisions of 2026-12-21 and 2026-12-22 (README).
- **AUN-…, UC-…**: Audit Notary. **GDR-…**: the library. An ADR id names its repository, because the numbers overlap.
- **pm**: pm-workflow as built.
- **new**: introduced here.

The client a requirement lands in is in brackets: **[core]**, **[forms]** (git-forms), **[AN]** (Audit Notary),
**[pm]**.

**Vocabulary:**
- Audit Notary says *release*; the library says *finalize* and *version*, and never *release* or *tag* for a version
  (GDR-GEN-6, library ADR-0011). Whatever git-forms ships carries the library's words; Audit Notary maps them at its
  REST boundary.
- An **editor** of a version is a person who saved content since the last finalize (library PLAN-16's `editors`). The
  word *author* is not used: in the library it is the Git author of any commit, a reviewer's included.
- A **verdict** is a reviewer's answer. The answer of a guard is a **grant** (`yes`, `no`, `unknown`).
- A task has a **type**. The word *kind* stays the library's word for document kinds.

## 1. Definition: the structure

| ID | Requirement | Source |
|---|---|---|
| WF-D1 | Every workflow is defined in one text format, read by one parser, checked by the generic rules plus the client's rule sets. **[core]** | owner |
| WF-D2 | A definition is a unit: states, acts, guards, actions; it may call other units through declared entries and exits. **[core]** | owner, pm |
| WF-D3 | A called unit takes written-out arguments. An undeclared argument, a wrong type and a missing required argument are refused at load. **[core]** | pm Rule 6 |
| WF-D4 | A refused definition names the rule, the file, the line and the column. **[core]** | pm `dsl`, `verify` |
| WF-D5 | A definition carries a version. A changed definition declares how instances in removed states move (`migrate <old> -> <new>`), and the runtime applies it. **[core]** | pm (syntax and static check); the runtime part is new |
| WF-D6 | A document category's unit is written in full in the configuration area. A module's document type fixes its lifecycle in code, and its review variant is a **module setting**, written in full under `settings:` of `modules/<id>.yaml`. **[AN]** | Audit Notary ADR-0007, AUN-CONF-5, owner |
| WF-D7 | Several document types may share one unit. Audit Notary does not use this: it builds one unit per document type (03 §3). **[forms]** | library design |
| WF-D8 | A definition is checked before activation: the rules, the document profile and the migration of every open document, called units included. **[AN]** | new, extends UC-KND-4 |

## 2. Instance: the state

| ID | Requirement | Source |
|---|---|---|
| WF-I1 | The instance of every document (its status, stage completions, review records and tasks) is persisted in Git, inside the document. **[forms]** | owner, AUN-GEN-3 |
| WF-I2 | An act writes content, status and record changes in one signed commit that names the act in a trailer. **[forms]** | new; the trailer is library PLAN-15 deliverable 4 |
| WF-I3 | The instance has the document's read access and retention, because it lives in the same repository and path. **[forms]** | new |
| WF-I4 | Instance files are not content: they never change a document's revision and never make an actor an editor. **[forms]** | new |
| WF-I5 | Whatever can be derived is computed, never stored: deadlines, overdue status, Due items, who may act now, the next version number. The one exception is the list of a version's editors, which the status carries and a check compares with the commits (03 §5). **[forms][AN]** | UC-DOC-9, AUN-GEN-3, GDR-FORMS-6 |

## 3. Runtime and acts

| ID | Requirement | Source |
|---|---|---|
| WF-X1 | One act is one `advance` on the instance read at the tip it commits on, re-run on every attempt with the same clock value and the same result for the same tip. The runtime persists nothing and calls nothing but what the client registered with it (08 §4). **[core][forms]** | owner, GDR-STORE-3 (the per-attempt step) |
| WF-X2 | A guard and an action read the actor, the called unit's arguments and the client's view of the instance. **[core]** | new |
| WF-X3 | Guards are three-valued. A refusal carries a reason. "Cannot tell" never changes or blocks the instance; the act is shown as "cannot tell right now". **[core][AN]** | pm (three values); reason and no blocking are new |
| WF-X4 | The server offers every act of the current state with its right, step-up, release marker, grant and reason; clients render only those. The guard is checked again when the act runs. **[core][forms][AN]** | `rest-api.adoc`, Decided Lifecycle 6 |
| WF-X5 | The web app and the MCP server get the same outcome for the same act. **[AN]** | AUN-GEN-2 |
| WF-X6 | An act declares whether it needs step-up; the installation's `step-up.enabled` applies. **[forms][AN]** | AUN-AUTH-4 |
| WF-X7 | An act names the state it was offered in; an act offered in another state is refused. **[core][forms]** | pm (`OperatorAct.stateId`) |

## 4. Review

| ID | Requirement | Source |
|---|---|---|
| WF-R1 | Every document type that has a workflow has a review variant from the named variants below. **[forms][AN]** | owner |
| WF-R2 | A review is required by the variant or asked for (a review task for a person or role). An asked-for review is a verdict like any other and counts toward a required one. **[forms][AN]** | owner |
| WF-R3 | An approval counts only for the content revision it saw; a content change voids it. A verdict and a finalize name the revision the actor saw, and are refused when the document has changed since. **[forms][AN]** | UC-DOC-7, extended; library PLAN-16; `CHANGED_SINCE_REVIEW` of `rest-api.adoc` |
| WF-R4 | Independence is checkable from the repository alone: a counted reviewer is not an editor of the version and not another counted reviewer. A person who is not independent can give no verdict. **[forms]** | owner; library PLAN-16 `distinct-from`, `editors` |
| WF-R5 | A verdict is *approve* (an optional note) or *changes* (a required note). Its commit carries the reviewer as Git author and `Actor`, signed by the application as every commit is. **[forms][AN]** | new; GDR-STORE-8, -12, -13 |
| WF-R6 | The finalized version shows who submitted, who reviewed (with the revision) and who finalized. **[forms]** | new |

**The named variants** (the owner's "one person, four eyes, six eyes"):

| Variant | Meaning |
|---|---|
| `alone` | no approval is required; whoever may release reviews, and may be an editor (today) |
| `four-eyes` | one approval by a person who is no editor of the version |
| `six-eyes` | two approvals by two different persons who are no editors of the version |

## 5. Verification (incidents first)

| ID | Requirement | Source |
|---|---|---|
| WF-V1 | A stage may require verification by another person than the one who completed it. **[forms]** | owner |
| WF-V2 | A verification may target one claim and be asked of a person or of the holders of a role in a team. **[forms][AN]** | owner |
| WF-V3 | A verification may be done after the release of a frozen type (follow-up effectiveness). **[forms][AN]** | owner |

## 6. Tasks

| ID | Requirement | Source |
|---|---|---|
| WF-T1 | A task records who must do what, about which document (or stage, or claim), by when, and its outcome. It is persisted. **[forms]** | owner |
| WF-T2 | A task is assigned to a person or to the holders of a role in a team. The assignment *narrows* who may do it and never grants a right. **[forms][AN]** | owner; AUN-AUTH-2 ("no right may be derived from a directory role") |
| WF-T3 | The types are review, verification, action and release request. **[forms][AN]** | owner, UC-DOC-8 |
| WF-T4 | A task may carry an issue id of the ticket system; nothing is synchronised. **[AN]** | incident concept |
| WF-T5 | Open tasks with their due dates are in the assignee's Due list, own tasks and role tasks alike. **[AN]** | UC-DOC-9 |
| WF-T6 | An agent creates a release request under its scope `audit-notary:request-release`, and a review task under a fourth scope. It never gives a verdict and never completes a verification. **[AN]** | AUN-MCP-4, AUN-MCP-6; the review task: owner (Q10) |
| WF-T7 | Erasing a person treats the pseudonyms in tasks and review records as those in documents: they stay, and no longer resolve to a person. **[AN]** | AUN-DP-3; library `data-protection.adoc` |
| WF-T8 | A task never disagrees with the workflow: a task that an act completes is closed by that act in the same commit, and a task whose subject is gone is cancelled. **[forms]** | answers the reason library ADR-0014 gives for rejecting stored tasks |

## 7. Tooling

| ID | Requirement | Source |
|---|---|---|
| WF-L1 | A diagram is generated from a unit, with the current state marked where an instance is given. **[core][AN]** | owner; pm (`renderMermaid(definition, activeState)`) |
| WF-L2 | The category editor writes a unit from a form through the printer and shows its text. **[AN]** | new |
| WF-L3 | The core is released where every client can depend on it; Audit Notary releases to Maven Central. **[core]** | Audit Notary `AGENTS.md` |
| WF-L4 | The core depends on none of its clients, and on no Git, plan or document code. **[core]** | owner |

## 8. Out of scope (now)

| Not done | Trigger that changes it |
|---|---|
| Review variants for configuration and category changes (W10, W11): they stay "step-up, no second approval" (Q9) | an owner decision |
| Tasks for what is not a document: W10, W12, W13 stay unmodelled; a task always belongs to one document | a hand-over that must be recorded |
| Time-triggered acts: no workflow found needs one; deadlines stay computed | a state that must be left by time |
| A variant in which the releaser must be neither editor nor reviewer; a variant with approvals by named roles in order | a document type that needs it (Q16) |
| A unit of a document category that departs from the document profile, and with it a text field for units in the category editor | a document category that needs another graph (Q5) |
| An agent assigning a verification or an action task | a case that needs it |
| Synchronisation with a ticket system | — |

## 9. Where each requirement is met

| Requirements | Met in |
|---|---|
| WF-D1, -D4 | 03 §2; 08 §3.5 |
| WF-D2, -D3 | 08 §3.1, §3.4 |
| WF-D5, -D8 | 03 §9; 08 §3.3 (`normalise`); 07 §3 |
| WF-D6 | 03 §3; 07 §2 |
| WF-D7 | 08 §5 (the unit source) |
| WF-I1, -I3 | 03 §7 |
| WF-I2 | 03 §4; 06 §3 |
| WF-I4 | 03 §5, §8 |
| WF-I5 | 03 §5 (the exception), §6, §7, §8 |
| WF-X1 | 03 §4; 08 B4, B5 |
| WF-X2 | 08 §3.3, §4 |
| WF-X3, -X4, -X6 | 03 §4; 08 §3.3 (`offer`); 07 §3, §4 |
| WF-X5 | 07 §3 |
| WF-X7 | 03 §4 (the document state, checked by git-forms); 08 §3.3 (the resting state, checked by the core) |
| WF-R1 | 03 §3; 07 §2 |
| WF-R2 to -R6 | 03 §4, §5 |
| WF-V1 | 03 §8 |
| WF-V2 | 03 §6, §8 |
| WF-V3 | 03 §7 |
| WF-T1 to -T4, -T8 | 03 §6 |
| WF-T5 | 07 §3 |
| WF-T6 | 03 §6; 07 §3 |
| WF-T7 | 06 §6; 07 §5 |
| WF-L1 | 08 §3.5; 07 §3, §4 |
| WF-L2 | 03 §3; 07 §4 |
| WF-L3 | 04 §3, §4 |
| WF-L4 | 08 B1 |
