# 02 Requirements

"Must" throughout.

**Sources:**
- **owner**: the owner's decisions of 2026-12-21 (README).
- **AUN-…, UC-…, ADR-…, GDR-…**: existing statements.
- **new**: introduced here.

The client a requirement lands in is in brackets: **[core]**, **[forms]** (git-forms), **[AN]** (Audit Notary),
**[pm]**.

**Vocabulary:** Audit Notary says *release*; the core and the library say *finalize* (library constraint, owner,
2026-12-08).

## 1. Definition: the structure

| ID | Requirement | Source |
|---|---|---|
| WF-D1 | Every workflow is defined in one text format, read by one parser, checked by one rule set plus registered client rule sets. **[core]** | owner |
| WF-D2 | A definition is a unit: states, acts, guards, steps; it may call other units through declared entries and exits. **[core]** | owner |
| WF-D3 | A called unit takes written-out arguments; a missing or undeclared argument is refused at load. **[core]** | pm Rule 6 |
| WF-D4 | A refused definition names the rule, the file, the line and the column. **[core]** | pm `dsl` |
| WF-D5 | A definition carries a version. A changed definition declares how documents in removed states move (`migrate <old> -> <new>`). **[core]** | new |
| WF-D6 | A document category's unit is structure, written in full in the configuration repository. A module's unit is code, and the review policy of each of its document types is a **module setting**, written in full in `modules/<id>.yaml`. **[AN]** | ADR-0007, AUN-CONF-5, owner |
| WF-D7 | Several document types may share one unit. **[forms]** | library design |
| WF-D8 | A definition is checked before activation: rules, the C-profile and the migration of existing documents, including called units. **[AN]** | UC-KND-4 |

## 2. Instance: the state

| ID | Requirement | Source |
|---|---|---|
| WF-I1 | The instance of every document (its status, reviews and tasks) is persisted in Git, beside the document: in its folder, or beside the entry of a numbered kind. **[forms]** | owner, AUN-GEN-3 |
| WF-I2 | An act writes content, status and task changes in one signed commit, with the act in the trailers. **[forms]** | new |
| WF-I3 | The instance has the document's read access and retention, because it lives in the same repository and path. **[forms]** | new |
| WF-I4 | Instance files are not content: they never change a document's revision and never make an actor an author. **[forms]** | new |
| WF-I5 | Whatever can be derived is computed, never stored: deadlines, overdue status, Due items, who may act now, the next version number. **[forms][AN]** | UC-DOC-9, AUN-GEN-3 |

## 3. Runtime and acts

| ID | Requirement | Source |
|---|---|---|
| WF-X1 | One act is one runtime step on the instance read at the tip it commits on, re-run on every attempt. The runtime persists nothing itself. **[core][forms]** | owner, GDR-STORE-4 |
| WF-X2 | An act carries its actor; a guard reads the actor, the called unit's arguments and the instance. **[core]** | new |
| WF-X3 | Guards are three-valued. A refusal carries a reason. "Cannot tell" never blocks the instance; the act is shown as "cannot tell right now". **[core][AN]** | new |
| WF-X4 | The server offers every act of the current state with its right, step-up, release marker, verdict (granted, refused, cannot tell) and reason; clients render only those. The guard is checked again when the act runs. **[core][forms][AN]** | rest-api, Decided Lifecycle 6 |
| WF-X5 | The web app and the MCP server get the same outcome for the same act. **[AN]** | AUN-GEN-2 |
| WF-X6 | An act declares whether it needs step-up; the installation's `step-up.enabled` applies. **[forms][AN]** | AUN-AUTH-4 |

## 4. Review

| ID | Requirement | Source |
|---|---|---|
| WF-R1 | Every document type has a review policy from the named variants below. **[forms][AN]** | owner |
| WF-R2 | A review is required by the policy or asked for (a review task for a person or role). An asked-for review counts toward a required one when the policy admits the reviewer. **[forms][AN]** | owner |
| WF-R3 | An approval counts only for the content revision it saw; a content change voids it. **[forms]** | UC-DOC-7, extended |
| WF-R4 | Independence is checkable: not an author since the last release; not another counted reviewer; not the releaser, where the policy says so. **[forms]** | owner; library PLAN-16 `distinct-from` |
| WF-R5 | A verdict is *approve* (an optional note) or *changes* (a required note), signed in the reviewer's name. **[forms][AN]** | new |
| WF-R6 | The finalized version carries who submitted, who reviewed (with the revision) and who released. **[forms]** | new |

**The named variants:**

| Variant | Meaning | Arguments of the `review` unit |
|---|---|---|
| `alone` | the releaser reviews; may be the author (today) | `required=0` |
| `four-eyes` | one approval by a non-author | `required=1, independent=AUTHORS` |
| `two-reviewers` | two approvals by different non-authors | `required=2, independent=AUTHORS_AND_EACH_OTHER` |
| `separate-releaser` | one approval by a non-author; the releaser is neither author nor reviewer | `required=1, independent=AUTHORS, releaser=NOT_REVIEWER` |
| `by-roles` | approvals by named roles, in order | **deferred** (it needs role-valued arguments) |

## 5. Verification (incidents first)

| ID | Requirement | Source |
|---|---|---|
| WF-V1 | A stage may require verification by another person than the one who completed it. **[forms]** | owner |
| WF-V2 | A verification may target one claim (a JSON Pointer) and be asked of a person or role. **[forms][AN]** | owner |
| WF-V3 | A verification may be done after the release of a frozen type (follow-up effectiveness). **[forms][AN]** | owner |

## 6. Tasks

| ID | Requirement | Source |
|---|---|---|
| WF-T1 | A task records who must do what, about which document (or stage, or row), by when, and its outcome. It is persisted. **[forms]** | owner |
| WF-T2 | A task is assigned to a person or a role. The assignment *narrows* who may do it and never grants a right. **[forms][AN]** | owner, INV-03 |
| WF-T3 | The kinds are review, verification, action and release request. **[forms][AN]** | owner, UC-DOC-8 |
| WF-T4 | A task may carry an issue id of the ticket system; nothing is synchronised. **[AN]** | incident concept |
| WF-T5 | Open tasks with their due dates are in the assignee's Due list, own tasks and role tasks alike. **[AN]** | UC-DOC-9 |
| WF-T6 | An agent may create review and release requests, each under its own token scope. It never completes a review or a verification. **[AN]** | AUN-MCP-6 |
| WF-T7 | Erasing a person covers the pseudonyms in tasks as in documents. **[AN]** | AUN-DP-3 |

## 7. Tooling

| ID | Requirement | Source |
|---|---|---|
| WF-L1 | A diagram is generated from a unit, and from an instance (where it stands). **[core][AN]** | owner |
| WF-L2 | The category editor writes units through the printer: a form for the C-profile, and text for the rest. **[AN]** | new |
| WF-L3 | The core is released where every client can depend on it; Audit Notary releases to Maven Central. **[core]** | AGENTS.md |
| WF-L4 | The core depends on none of its clients, and on no Git, plan or document code. **[core]** | owner |

## 8. Out of scope (now)

- Review variants for configuration and category changes (W10, W11): they stay "step-up, no second approval" (Q9).
- Time-triggered acts. No workflow found needs one; deadlines stay computed.
- The `by-roles` variant.
- Synchronisation with a ticket system.
