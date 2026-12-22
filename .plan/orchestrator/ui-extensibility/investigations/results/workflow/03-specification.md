# 03 Specification

How the requirements of 02 are met for documents. What the core itself models is in 08.

The sketches follow pm's grammar (`pm-mcp-core/doc/specification/workflow-dsl/01-grammar.adoc`) and are abridged: the
mandatory frontmatter is left out, and a line marked `+` uses an addition of 08 §4. The unit, act and atom names are
illustrative.

## 1. Vocabulary

| Term | Meaning | pm today |
|---|---|---|
| **unit** | one definition: states, acts, actions; may be called | unit (`.pmwf`) |
| **act** | what a person may do in a state: a link with guard, action, outcome routes and attributes | operator link |
| **guard** | a three-valued condition on an act: held, not held (with a reason), cannot tell | guard; `NotHeld` carries no reason; no link guard is evaluated at run time |
| **guard atom** | one named condition of a guard, registered by a client | `predicate:<primitive id>` and three keywords |
| **action** | what an act does. For documents it is pure: it reads the tip and returns an outcome and the files to write | primitive (runs side effects; returns an outcome and facts) |
| **instance status** | where one instance stands: unit and version, current state, call stack with bound arguments | `WorkflowStatus`, which has no unit id and no unit version |
| **document state** | the state of the document type's own unit: what the index, the wire and the web app show | — |
| **review record** | one verdict on one content revision | — (new) |
| **task** | a persisted request to a person or to the holders of a role, with outcome. The core never sees it. It is not pm's queue task | — (new) |

## 2. The format

**One text format for every client: the core's line DSL (Q1).** Its parser, its printer (a round trip) and its
refusals with line and column exist in pm. The vocabulary of pm's grammar is closed today (unit types, scopes, link
relations, frontmatter keys); 08 §4 says how a client brings its own.

An act of a document type:

```
state draft
    link next submit ()
        guard predicate:doc.mandatory-complete and predicate:doc.stages-complete
      + with right=edit
        do doc.submit
        submitted -> in-review
```

## 3. The units and the document profile

```
 a document type's unit (the document profile)

     ┌─────────── withdrawn ───────────┐
     ▼                                 │
   draft ──submit──► in-review: call document.review (approvals=n) ──finalized──► released
     ▲                                                                              │ ONCE: terminal (frozen)
     └────────────────── save (MANY only; becomes version n+1) ────────────────────┘
```

**The library (git-forms) ships the unit `document.review` and its guard atoms (Q11).** Independence and the count of
approvals must hold for every writer and be verifiable from the repository alone, which is the library's placement
rule (`handover-audit-notary.md`, WS-06). The unit carries the library's words: it finalizes, it never releases.

```
 document.review   (git-forms; one argument: approvals = 0 | 1 | 2)

 state asked
   act        params   right     guard                                                    then
   save       —        edit      —                                                        asked
   approve    note?    approve   review.independent                                       asked      a review record
   changes    note     approve   review.independent                                       asked      a review record
   finalize   —        approve   review.enough, doc.mandatory-complete, doc.stages-complete   exit finalized   step-up, finalize
   withdraw   —        edit      —                                                        exit withdrawn
```

| Variant (02 §4) | Argument |
|---|---|
| `alone` | `approvals=0` |
| `four-eyes` | `approvals=1` |
| `six-eyes` | `approvals=2` |

**Why finalize sits inside the review unit:**
- A state either calls a unit or offers acts, never both (pm grammar `state_body`).
- Only inside the unit can the finalize guard read the argument.
- There is no `ready` state: no new display state, and a save during review needs no route back.

**Consequences worth stating:**
- **Saves are acts.** `save` is offered in `draft`, in `asked` and, for a MANY type, in `released`. A save during review
  changes the revision, so earlier approvals no longer count (§5).
- **Every type can go back to draft.** `withdraw` is part of the review unit, so W4 ("back to editing") exists for
  every document type and no longer has to be declared.
- **Finalize is no verdict.** With `four-eyes`, a non-editor who wants to release approves first and finalizes then.
- **A `changes` verdict** keeps the document in review (Q8). `review.enough` fails while the current revision carries a
  `changes`. The next content save creates a new revision, and with it a new count.
- **The rights are tokens.** The unit names `edit` and `approve` as each act's right. The library passes the token to
  the application's access check and never interprets it (§4). This amends library PLAN-15, in which a right is a
  string only the application writes.

```
 the unit of the document type "incident" (ONCE, four-eyes), abridged
   workflow incident version 3 format 1
 + scope document
   start draft
   state draft
       …                                           (save, submit as in §2)
   state in-review
       call document.review (approvals=1)
           finalized -> released
           withdrawn -> draft
   state released terminal released success
```

**The document profile** is a rule set that Audit Notary adds to the rules of git-forms (Q5). A document type's unit:
- has the states `draft`, `in-review` and `released`, starting at `draft`;
- offers `save` and `submit` in `draft`;
- calls `document.review` in `in-review`, and only there, routing `finalized -> released` and `withdrawn -> draft`;
- makes `released` terminal (ONCE), or a state whose only act is `save`, routed to `draft` (MANY).

A unit of the profile is determined by three values: the type id, ONCE or MANY, and the variant. **Audit Notary builds
every unit from those three values** with one builder and the core's printer:

| | ONCE or MANY | Variant | The unit is |
|---|---|---|---|
| a module's document type | code | the module setting (07 §2) | built when it is read; never stored |
| a document category's type | the form of the category view | the same form | written to the configuration area as text (WF-D6) |

The profile rule set is the check that a unit read from the configuration area is one the builder produces.

## 4. The runtime: one act

**The act runs inside the store's per-attempt step.** The library re-applies that step onto every new remote tip
(`TransitionStep.java:37-46`, GDR-STORE-3). The step runs under the save's locks, is expected to return within
milliseconds and calls no remote service (`SaveStep.java:45-49`). Everything that may call out therefore happens
before it.

```
 request (person or agent; web or MCP)                      names the act and the state it was offered in
   │
   ▼ before the write, outside every lock
 git-forms: access check with the act's right token (the application's callback, library PLAN-15)
            identity verification, if the act declares step-up (IdentityVerifier, as today)
   │
   ▼
 git-store: save, attempt on the current tip of the working branch ◄──────────── re-run on a new tip ─┐
   │                                                                                                  │
   ▼ the per-attempt step                                                                             │
 git-forms: read status, review records, tasks and the content revision at the tip                    │
   ▼                                                                                                  │
 core: advance(status, Act(state, act, params), invocation)                                           │
   ├─ applies the unit's migrations to the status (§9)                                                │
   ├─ re-checks the guard → refused with a reason                                                     │
   └─ runs the pure action → outcome + files to write → new status                                    │
   ▼                                                                                                  │
 git-forms: ONE commit: content + status + review record + task changes ─────── push rejected ────────┘
   ▼ the act carries the attribute finalize
 git-store: finalizeVersion, pinned to the commit just saved (merge into main, version v<n>)
```

- **The status is re-derived on every attempt, never merged.** Two approvals at once: the second attempt re-runs on
  the tip that already holds the first, so it counts both.
- **The same clock value for every attempt of one act.** The invocation carries it (08 §5), so a re-run on the same
  tip gives the same result.
- **The revision the releaser saw.** The release request carries the revision shown in the diff. The step compares it
  with the revision at the tip and refuses with `CHANGED_SINCE_REVIEW`. The store's pin stays a commit id: the commit
  the save just made. The store learns nothing about instance paths.
- **A save and a finalize are two store operations.** When the status says `released` and no version exists, the
  finalize is resumed, as the library resumes an incomplete finalize today (`SAVED_NOT_FINALIZED`, git-forms
  `design.adoc`, "Resuming an Incomplete Finalize").
- **An act that changes no content** (a verdict, a withdraw) writes instance files only, and none of the actor's
  unsaved content draft. Today a save without a draft change calls no step (`SaveStep.java:41`): 06 §3.
- **The only event is the act.** No document state waits for time: deadlines stay computed.

**Guard atoms** are registered by git-forms. Each reads only what the step holds in memory, so each can always tell:

| Atom | Holds when | Refusal |
|---|---|---|
| `doc.mandatory-complete` | no mandatory field is missing (AUN-SAMM-3) | `MANDATORY_FIELDS_MISSING` (built) |
| `doc.stages-complete` | every applicable stage is completed and, where declared, verified (WF-V1) | `STAGES_OPEN` (built) |
| `review.independent` | the actor is no editor of this version and has given no verdict on this revision | `SAME_PERSON` (library PLAN-16) |
| `review.enough` | the approvals of the current revision by different persons ≥ `approvals` | `REVIEW_MISSING` (new) |
| | … and the revision carries no `changes` | `CHANGES_REQUESTED` (new) |

"Cannot tell" has one source for documents: the access check answering UNAVAILABLE. The act is offered as `unknown`
and is refused if picked.

**The offered act on the wire** extends today's `DocumentTransition` (`types.ts:1053-1059`) by two fields:

```json
{ "id": "incident.release", "to": "released", "right": "approve", "stepUp": true, "release": true,
  "granted": "no", "reason": "workflow.reason.review-missing" }
```

- **`id`** is composed by Audit Notary: today's prefix, a dot, and the act id. The library's `finalize` is `release` on
  the wire (02, Vocabulary). The existing ids (`samm.submit`, `isms.release`) keep their names.
- **`to`** is the document state after the act, so `in-review` for a verdict.
- **`right`**, **`stepUp`** and **`release`** come from the act's attributes.
- **`granted`** is `yes`, `no` or `unknown`: the guard's grant, joined with the access check.
- **`reason`** is the message key of the refusal in the table above (`workflow.reason.<refusal in kebab case>`), empty
  when granted. A refused request answers with the same refusal.

## 5. Review semantics

```
 save ─► revision r1 ─► A approves r1 ✔ ─► save ─► revision r2: A's approval no longer counts
                                                 ─► B approves r2 ✔ ─► finalize r2 (approvals=1: ok)
```

- **Revision:** a digest computed over the blob ids of the document's content paths: every path except the instance
  directory (§7) and generated output such as `report.adoc`. Git has no tree id for such a subset. An act that changes
  only instance files leaves the revision as it is (WF-I4).
- **Editor:** the `Actor` of a commit since the last finalize that changes a content path. An agent's save counts as
  its user's.
- **Review record** (`gdr/reviews/<ulid>.yaml`, §7): `{ by, at, verdict: approve | changes, note, revision }`. A verdict
  answering a review task closes that task in the same commit (WF-T8).
- **Counted:** the `approve` records of the current revision, one per person, by persons who are no editors.
- **Who may review:** a holder of `approve`. A review task assigned to someone only narrows who may answer it (WF-T2).
- **Rights.** RESULT-INV-03 recommends "finalize needs `approve`, everything else `edit`". A verdict needs `approve` as
  well. This extends that recommendation and changes AUN-AUTH-2, whose table gives `approve` to releases only. Rights
  are per repository today; rights per content element are Audit Notary ADR-0008 and RESULT-INV-03's proposal, both
  unbuilt.
- **Evidence (WF-R6).** Who submitted and who finalized are the `Actor` and act trailers of the version's commits; who
  reviewed is in the review records.

## 6. Tasks

```yaml
# gdr/tasks/<task-ulid>.yaml (§7)
type: verification                    # review | verification | action | finalize-request
subject:                              # empty: the whole document
  stage: response                     # optional
  pointer: /actions/2                 # optional: a JSON Pointer into the document, or into the stage's part
title: …
assignee: { team: security, role: dpo }   # or { person: p-19c2 }; narrows, never grants
due: 2026-12-23                       # optional
issue: OPS-4711                       # optional; never synchronised (Q6)
state: open                           # open | done | cancelled
created: { by: p-7f3a, at: … }
done:    { by: p-19c2, at: …, outcome: confirmed, note: … }
```

```
 create ──► open ──done (the assignee or a holder of the role, with read + the type's right)──► done
              └──cancel (the creator; or the library, when the subject is removed)────────────► cancelled
 overdue, "my tasks", Due: computed from the files, never stored
```

| Type | Created by | Done | Right to do it |
|---|---|---|---|
| review | a person asking for one | by a verdict act (§5) | `approve` |
| verification | the completion of a stage that declares `verify`, or a person | outcome `confirmed` / `rejected` | `approve` |
| action | a person with `edit`: for a row of `response` or `review`, a stage, a follow-up | marked done | `edit` |
| finalize-request (Audit Notary: release request) | an agent (`request_release`); the assignee is the agent's user (AUN-MCP-6) | by the finalize, or cancelled | — |

- **Task writes are not acts of the unit.** Creating, doing and cancelling a task are writes of git-forms, each one
  commit that touches instance files only. The three states are fixed in code. Two task types are closed by an act
  instead: a review task by its verdict, a finalize request by the finalize.
- **The record belongs to the library (Q4).** git-forms owns it, so that `doc.stages-complete` can read verifications.
  Audit Notary gives each type its meaning, its catalogue texts and its UI.
- **A role alone names no one.** A membership is a team and a role (`PersonDirectory.holders(team, role)`), so an
  assignee is a person or that pair. Holding the role is a narrowing, not a right.
- **A person assignee** is checked like a person field: a current member (GDR-FORMS-13).
- **Free text** (`title`, `note`) never reaches logs, details or commit messages (GDR-NFR-3, AUN-DP-5).

## 7. The instance in Git

The instance files sit in one reserved directory of the document. Its name is set together with the library's staged
PLAN-11, which already reserves `gdr` for the library's own data and turns a numbered entry into a directory; the
working name here is `gdr/`.

```
 <collection>/<id>/                         a numbered entry, after library PLAN-11 deliverable 4:
   document.yaml         content only         <collection>/<number>/   with the same layout
   <property>.yaml       content (split parts, as today)
   narrative/*.adoc      content
   gdr/status.yaml       instance
   gdr/reviews/<ulid>.yaml
   gdr/tasks/<ulid>.yaml
```

Sidecars beside a numbered entry file would not do: the store counts `<collection>/R-043.status.yaml` as part of the
entry, and `<collection>/R-043.reviews/x.yaml` as part of no document (`DocumentPaths.java:62-88`).

```yaml
# gdr/status.yaml: in review, inside document.review
unit: incident@3
state: asked
call-stack:
  - { unit: document.review@1, entry: review, caller-state: in-review, args: { approvals: 1 } }
```

- **The document state** is the caller state of the outermost frame, or `state` when the stack is empty: here
  `in-review`. It is what the index carries (GDR-FORMS-11) and what the wire shows.
- **Same access, same retention.** The instance files are read and deleted with the document (WF-I3).
- **Finalized as evidence.** The instance files are merged into `main` and are part of the version.
- **The next version number is derived** from the existing versions (WF-I5).
- **A reserved directory avoids a collision.** A schema property named `status` is stored as `status.yaml` today.
- **Frozen types and what comes after (Q7).** After a ONCE finalize the unit has ended and offers no act. A
  verification or an action after it is a task write: a save on the document's working branch that touches the
  instance directory only. The library's staged frozen rule (`DOCUMENT_FROZEN`, PLAN-16, a rule of git-forms) exempts
  that directory. Such a write is not part of the finalized version; whether it is ever finalized as a further version
  is open (Q7).

## 8. Stages and deadlines (Q3)

- **They stay library concepts beside the state machine.** Stages run side by side and apply by condition, and the
  core has a call stack, not parallel regions. Completing and reopening a stage are writes of git-forms, not acts of
  the unit.
- **Today they are the keys `stages` and `deadlines` of the workflow file** (`Workflow.java:99`; `staged-documents.adoc:85`;
  AUN-IR-2). The unit replaces that file's `states` and `transitions`. The two keys move, unchanged, to one new YAML
  file that `kinds.yaml` references. The state names a stage gate or a deadline uses are checked against the unit, as
  they are checked inside one file today. GDR-FORMS-5 and GDR-FORMS-6 change with it.
- **Stage verification (WF-V1):** a stage may declare `verify: { team: <id>, role: <id> }`. Completing the stage
  creates a verification task. The completion counts once that task is done with `confirmed` by someone other than
  the person who completed the stage. `rejected` leaves the stage completed and unverified; reopening the stage
  cancels its open verification task. Which stage is verified, and by whom, is Q17.
- **Deadlines** stay computed. The statuses OPEN, MET and MISSED are library PLAN-16 deliverable 5. "Since the state
  was entered" reads the history of the status file, as it reads the history of the document file today.

## 9. Changing a definition

```
 edit (the form) ─► core rules + git-forms rules + the document profile ─► migration check over every open document
   (its state, and the states of the called units on its stack, exist in the new unit or are the old side of a migrate)
   ─► activate (step-up) ─► a document's status still says unit@old; every read and every act applies the
      new unit's migrations to it; the next act writes the result
```

- **The activation is refused** while an open document's state has no target. Those documents are listed (WF-D5,
  WF-D8).
- **No old version of a unit is ever loaded.** A unit keeps its `migrate` declarations for as long as an instance may
  still stand in the old state; pm's Rule 5 checks exactly that against a baseline of state names. For Audit Notary the
  baseline is the set of states the open documents stand in.
- **Literal arguments are re-read from the call site.** A frame's `args` in the status are evidence. A changed variant
  therefore holds at once for the documents already in review, and a module setting needs no unit version.
- **What is new in the core:** applying a migration at run time, and the unit and version in the status. pm has the
  syntax and the static rule only: its engine never applies a migration (`WorkflowValidator.java:3202-3207` is the
  only reader).
