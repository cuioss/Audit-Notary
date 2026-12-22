# 02D Requirements: documents (git-forms and Audit Notary)

What the workflow system must do for documents. "Must" throughout. This page says *what*; the argument values, file
names and wire shapes are in 03D. What the core must do for every client is 02C, and a requirement here that rests
on one names it. pm-workflow's requirements are 02P.

The numbers are those of the undivided list: the gaps are the requirements that moved to 02C (02C §11).

**Sources:**
- **owner**: the owner's decisions of 2026-12-21 and 2026-12-22 (README).
- **AUN-…, UC-…**: Audit Notary. **GDR-…**: the library. An ADR id names its repository, because the numbers overlap.
- **new**: introduced here.

The module a requirement lands in is in brackets: **[forms]** (git-forms), **[AN]** (Audit Notary).

**Vocabulary:**
- Audit Notary says *release*; the library says *finalize* and *version*, and never *release* or *tag* for a version
  (GDR-GEN-6, library ADR-0011). Whatever git-forms ships carries the library's words; Audit Notary maps them at its
  REST boundary.
- An **editor** of a version is a person who saved content since the last finalize (library PLAN-16's `editors`). The
  word *author* is not used: in the library it is the Git author of any commit, a reviewer's included.
- A **verdict** is a reviewer's answer. The answer of a guard is a **grant** (`yes`, `no`, `unknown`).
- A task has a **type**. The word *kind* stays the library's word for document kinds.

## 1. Definition: the structure

The format, its parser and its generic rules are the core's (WFC-D1 to WFC-D7).

| ID | Requirement | Source |
|---|---|---|
| WFD-D6 | A document category's unit is written in full in the configuration area. A module's document type fixes its lifecycle in code, and its review variant is a **module setting**, written in full under `settings:` of `modules/<id>.yaml`. **[AN]** | Audit Notary ADR-0007, AUN-CONF-5, owner |
| WFD-D7 | Several document types may share one unit. Audit Notary does not use this: it builds one unit per document type (03D §3). **[forms]** | library design |
| WFD-D8 | A definition is checked before activation: the rules, the document profile and the migration of every open document, called units included. **[AN]** | new, extends UC-KND-4 |
| WFD-D9 | The unit text of a document category is a file with the suffix `.cwf` in the configuration area (WFC-D7). **[AN]** | owner, 2026-12-22 |

## 2. Instance: the state

| ID | Requirement | Source |
|---|---|---|
| WFD-I1 | The instance of every document (its status, stage completions, review records and tasks) is persisted in Git, inside the document. **[forms]** | owner, AUN-GEN-3 |
| WFD-I2 | An act writes content, status and record changes in one signed commit that names the act in a trailer. **[forms]** | new; the trailer is library PLAN-15 deliverable 4 |
| WFD-I3 | The instance has the document's read access and retention, because it lives in the same repository and path. **[forms]** | new |
| WFD-I4 | Instance files are not content: they never change a document's revision and never make an actor an editor. **[forms]** | new |
| WFD-I5 | Whatever can be derived is computed, never stored: deadlines, overdue status, Due items, who may act now, the next version number. The one exception is the list of a version's editors, which the status carries and a check compares with the commits (03D §5). **[forms][AN]** | UC-DOC-9, AUN-GEN-3, GDR-FORMS-6 |

## 3. Runtime and acts

| ID | Requirement | Source |
|---|---|---|
| WFD-X1 | One act is one `advance` (WFC-X1) on the instance read at the tip it commits on, re-run on every attempt with the same clock value and the same result for the same tip. **[forms]** | owner, GDR-STORE-3 (the per-attempt step) |
| WFD-X3 | A refusal of an act carries a reason (WFC-X3). "Cannot tell" never changes or blocks the document; the act is shown as "cannot tell right now". **[forms][AN]** | new |
| WFD-X4 | The server offers every act of the current state (WFC-X4) with its right, step-up, release marker, grant and reason; clients render only those. The guard is checked again when the act runs. **[forms][AN]** | `rest-api.adoc`, Decided Lifecycle 6 |
| WFD-X5 | The web app and the MCP server get the same outcome for the same act. **[AN]** | AUN-GEN-2 |
| WFD-X6 | An act declares whether it needs step-up; the installation's `step-up.enabled` applies. **[forms][AN]** | AUN-AUTH-4 |
| WFD-X7 | A request names the document state the act was offered in (WFC-X5); an act offered in another document state is refused. **[forms]** | new |

## 4. Review

| ID | Requirement | Source |
|---|---|---|
| WFD-R1 | Every document type that has a workflow has a review variant from the named variants below. **[forms][AN]** | owner |
| WFD-R2 | A review is required by the variant or asked for (a review task for a person or role). An asked-for review is a verdict like any other and counts toward a required one. **[forms][AN]** | owner |
| WFD-R3 | An approval counts only for the content revision it saw; a content change voids it. A verdict and a finalize name the revision the actor saw, and are refused when the document has changed since. **[forms][AN]** | UC-DOC-7, extended; library PLAN-16; `CHANGED_SINCE_REVIEW` of `rest-api.adoc` |
| WFD-R4 | Independence is checkable from the repository alone: a counted reviewer is not an editor of the version and not another counted reviewer. A person who is not independent can give no verdict. **[forms]** | owner; library PLAN-16 `distinct-from`, `editors` |
| WFD-R5 | A verdict is *approve* (an optional note) or *changes* (a required note). Its commit carries the reviewer as Git author and `Actor`, signed by the application as every commit is. **[forms][AN]** | new; GDR-STORE-8, -12, -13 |
| WFD-R6 | The finalized version shows who submitted, who reviewed (with the revision) and who finalized. **[forms]** | new |

**The named variants** (the owner's "one person, four eyes, six eyes"):

| Variant | Meaning |
|---|---|
| `alone` | no approval is required; whoever may release reviews, and may be an editor (today) |
| `four-eyes` | one approval by a person who is no editor of the version |
| `six-eyes` | two approvals by two different persons who are no editors of the version |

## 5. Verification (incidents first)

| ID | Requirement | Source |
|---|---|---|
| WFD-V1 | A stage may require verification by another person than the one who completed it. **[forms]** | owner |
| WFD-V2 | A verification may target one claim and be asked of a person or of the holders of a role in a team. **[forms][AN]** | owner |
| WFD-V3 | A verification may be done after the release of a frozen type (follow-up effectiveness). **[forms][AN]** | owner |

## 6. Tasks

| ID | Requirement | Source |
|---|---|---|
| WFD-T1 | A task records who must do what, about which document (or stage, or claim), by when, and its outcome. It is persisted. **[forms]** | owner |
| WFD-T2 | A task is assigned to a person or to the holders of a role in a team. The assignment *narrows* who may do it and never grants a right. **[forms][AN]** | owner; AUN-AUTH-2 ("no right may be derived from a directory role") |
| WFD-T3 | The types are review, verification, action and release request. **[forms][AN]** | owner, UC-DOC-8 |
| WFD-T4 | A task may carry an issue id of the ticket system; nothing is synchronised. **[AN]** | incident concept |
| WFD-T5 | Open tasks with their due dates are in the assignee's Due list, own tasks and role tasks alike. **[AN]** | UC-DOC-9 |
| WFD-T6 | An agent creates a release request under its scope `audit-notary:request-release`, and a review task under a fourth scope. It never gives a verdict and never completes a verification. **[AN]** | AUN-MCP-4, AUN-MCP-6; the review task: owner (Q10) |
| WFD-T7 | Erasing a person treats the pseudonyms in tasks and review records as those in documents: they stay, and no longer resolve to a person. **[AN]** | AUN-DP-3; library `data-protection.adoc` |
| WFD-T8 | A task never disagrees with the workflow: a task that an act completes is closed by that act in the same commit, and a task whose subject is gone is cancelled. **[forms]** | answers the reason library ADR-0014 gives for rejecting stored tasks |

## 7. Tooling

| ID | Requirement | Source |
|---|---|---|
| WFD-L1 | The category editor and the document sheet show the diagram of a unit, with the document's current state marked (WFC-L1). **[AN]** | owner |
| WFD-L2 | The category editor writes a unit from a form through the printer and shows its text (WFC-D6). **[AN]** | new |

## 8. Out of scope (now)

| Not done | Trigger that changes it |
|---|---|
| Review variants for configuration and category changes (W10, W11): they stay "step-up, no second approval" (Q9) | an owner decision |
| Tasks for what is not a document: W10, W12, W13 stay unmodelled; a task always belongs to one document | a hand-over that must be recorded |
| Time-triggered acts: no workflow found needs one; deadlines stay computed | a state that must be left by time |
| A variant in which the releaser must be neither editor nor reviewer; a variant with approvals by named roles in order | a document type that needs it (Q16) |
| Step-up on a verdict (`approve`, `changes`): only the finalize asks it | an installation that must re-authenticate an approval (06 R11) |
| A unit of a document category that departs from the document profile, and with it a text field for units in the category editor | a document category that needs another graph (Q5) |
| An agent assigning a verification or an action task | a case that needs it |
| Synchronisation with a ticket system | — |

## 9. Where each requirement is met

| Requirements | Met in |
|---|---|
| WFD-D8 | 03D §9; 05A §3 |
| WFD-D6 | 03D §3; 05A §2 |
| WFD-D7 | 03C §5 (the unit source) |
| WFD-D9 | 03D §3 |
| WFD-I1, -I3 | 03D §7 |
| WFD-I2 | 03D §4; 05G §3 |
| WFD-I4 | 03D §5, §8 |
| WFD-I5 | 03D §5 (the exception), §6, §7, §8 |
| WFD-X1 | 03D §4 |
| WFD-X3, -X4, -X6 | 03D §4; 05A §3, §4 |
| WFD-X5 | 05A §3 |
| WFD-X7 | 03D §4 |
| WFD-R1 | 03D §3; 05A §2 |
| WFD-R2 to -R6 | 03D §4, §5 |
| WFD-V1 | 03D §8 |
| WFD-V2 | 03D §6, §8 |
| WFD-V3 | 03D §7 |
| WFD-T1 to -T4, -T8 | 03D §6 |
| WFD-T5 | 05A §3 |
| WFD-T6 | 03D §6; 05A §3 |
| WFD-T7 | 05G §6; 05A §5 |
| WFD-L1 | 05A §3, §4 |
| WFD-L2 | 03D §3; 05A §4 |
