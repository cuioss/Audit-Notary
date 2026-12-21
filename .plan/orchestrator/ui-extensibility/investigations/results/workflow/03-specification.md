# 03 Specification

How the requirements of 02 are met.

The DSL sketches follow pm's grammar (`pm-mcp-core/doc/specification/workflow-dsl/01-grammar.adoc`). The unit, act and
predicate names in them are illustrative.

## 1. Vocabulary

| Term | Meaning | pm today |
|---|---|---|
| **unit** | one definition: states, acts, steps; may be called | unit (`.pmwf`) |
| **act** | what a person may do in a state: a link with guard, primitive and outcome routes | operator link |
| **guard** | a three-valued condition on an act: held, not held (with a reason), cannot tell | guard |
| **primitive** | what an act does; for documents it is pure: it reads the tip and returns an outcome and the files to write | primitive (runs side effects) |
| **instance status** | where one instance stands: unit, version, state, call stack, bound arguments | `WorkflowStatus` |
| **review record** | one verdict, signed, on one content revision | — (new) |
| **task** | a persisted request to a person or role, with outcome. The core never sees it. It is not pm's queue task | — (new) |

## 2. The format and what the core gains

**One text format for every client: the core's line DSL (Q1).** Its parser, its printer (a round trip) and its
refusals with line and column already exist.

An act of a document type looks like this:

```
state draft
    link next submit ()
        guard predicate:doc.may-edit and predicate:doc.mandatory-complete and predicate:doc.stages-complete
        do doc.submit
        submitted -> in-review
```

**What the core gains (generic; each item is a core change, listed in 04 §2):**

| Gain | Why | Requirement |
|---|---|---|
| `GuardContext {actor, frame args, status}` passed to every guard atom; today `predicate(primitiveId)` takes nothing (`GuardEvaluator.java:76`) | independence, `required`, rights | WF-X2 |
| `NotHeld(reasonKey)`; under `and`, the first not-held atom gives the reason. Today `NotHeld()` is empty (`GuardResult.java:29`) | the reason on refused acts | WF-X3 |
| an **offer** evaluation returning every act of the state with its tri-state result, raising no condition. pm keeps omitting acts and raising `GUARD_INDETERMINATE` in its own hypermedia | `granted` / "cannot tell" without freezing the instance | WF-X3, WF-X4 |
| `advance` re-evaluates the act's guard and refuses with the reason. Today an `OperatorAct` does not re-check it (`WorkflowEngine.java:638`) | no gap between offer and act | WF-X4 |
| an actor on `OperatorAct` | as above | WF-X2 |
| act attributes `step-up`, `right`, `finalize` | the offer shows them; the writer acts on them | WF-X4, WF-X6 |
| scope `document`, resident (Rule 3 asks no terminal of it, as for `workspace`) | a MANY document never ends | WF-D2 |
| client rule sets | the C-profile; pm's plan rules | WF-D1 |

## 3. The units and the C-profile

**The library (git-forms) ships the review unit and the guard atoms (Q11).** Review must hold for every writer
(library PLAN-16's objective). Audit Notary ships the document types' units and the C-profile rule set.

```
 a document type's unit (C-profile)

     ┌─────────── withdrawn ───────────┐
     ▼                                 │
   draft ──submit──► in-review: call document.review(args) ──released──► released
     ▲                                                                     │ ONCE: terminal (frozen)
     └────────────────── save (MANY only; becomes version n+1) ───────────┘
```

```
 document.review  (shipped by git-forms)
   args: required    = 0 | 1 | 2
         independent = NONE | AUTHORS | AUTHORS_AND_EACH_OTHER
         releaser    = ANY | NOT_REVIEWER

   asked ── approve (note?)  [review.may-review]                          ──► asked     writes a review record
        ── changes (note)    [review.may-review]                          ──► asked     writes a review record
        ── finalize          [doc.may-approve, review.enough, review.releaser-ok]  step-up ──► exit released
        ── withdraw          [doc.may-edit]                               ──► exit withdrawn
```

**Why release sits inside the review unit:**
- A state either calls a unit or offers acts, never both (pm grammar `state_body`).
- Only inside the unit can the release guard read the arguments.
- There is no `ready` state: no new display state, and a save during review needs no route back.

**The four named variants** (02 §4) are the four argument sets. `alone` is `required=0`: the document passes review at
once and the person who may approve releases it.

**A `changes` verdict** keeps the document in review (Q8). `review.enough` fails while the current revision carries a
`changes`. The next content save creates a new revision, and with it a new count.

```
 incident.pmwf  (Audit Notary, C-profile)
   workflow incident version 3 format 1
   scope document
   start draft
   state in-review
       call document.review (required=1, independent=AUTHORS, releaser=ANY)
           released  -> released
           withdrawn -> draft
   state released
       end
```

**The C-profile** is a rule set Audit Notary registers with the core (Q5). A document type's unit:
- has the states `draft`, `in-review` and `released`, starting at `draft`;
- calls `document.review` in `in-review`, and only there;
- makes `released` terminal (ONCE), or an operator wait whose only act is `save -> draft` (MANY).

**The category editor** writes the unit through the printer from a form (ONCE or MANY, variant, arguments) (WF-L2).

## 4. The runtime: one act

**The act runs inside the store's per-attempt step.** The library re-applies that step onto every new remote tip
(`TransitionStep.java:37-46`).

```
 request (person or agent; web or MCP)
   │
   ▼ step-up, if the act declares it
 git-store: attempt on the current tip of the working branch ◄───────────── re-run on a new tip ─┐
   │                                                                                             │
   ▼                                                                                             │
 git-forms: read status.yaml, reviews/, tasks/ at the tip                                        │
   ▼                                                                                             │
 core: advance(status, OperatorAct(actor, act, params))                                          │
   ├─ re-checks the guard → refused with a reason                                                │
   └─ runs the pure primitive → outcome + files to write → new status                            │
   ▼                                                                                             │
 git-forms: ONE commit: content + status.yaml + review record + task changes ─── push rejected ──┘
   ▼ the act declares finalize
 git-store: finalize (merge into main, tag <collection>/<id>/v<n>)
```

- **The status is re-derived on every attempt, never merged.** Two approvals at once: the second attempt re-runs on
  the tip that already holds the first, so it counts both.
- **The only event is `OperatorAct`.** Verdicts are acts. No document state waits for time: deadlines stay computed.

**Guard atoms** are registered by git-forms:

| Atom | Holds when |
|---|---|
| `doc.may-edit`, `doc.may-approve` | the actor holds `edit` / `approve` on the element (the access callback, library PLAN-15) |
| `doc.mandatory-complete` | no mandatory field is missing (AUN-SAMM-3) |
| `doc.stages-complete` | every applicable stage is completed and, where declared, verified (WF-V1) |
| `review.may-review` | the actor holds `approve`, and `independent` does not exclude them |
| `review.enough` | approvals of the current revision ≥ `required`, and no `changes` on it |
| `review.releaser-ok` | `releaser=ANY`, or the actor approved nothing in this revision |

An input that cannot be read makes an atom "cannot tell": Git unreachable, or an access callback answering
UNAVAILABLE. The act is offered as `unknown` and is refused if picked.

**The offered act on the wire** extends today's `DocumentTransition` (`types.ts:1053-1059`):

```json
{ "id": "incident.finalize", "to": "released", "right": "approve", "stepUp": true, "release": true,
  "granted": "no", "reason": "workflow.reason.review-missing" }
```

- **`id`** is `<type prefix>.<link id>`, composed by git-forms; pm's link ids have no dot (`01-grammar.adoc:180`).
- **`right`** comes from the act attribute.
- **`granted`** is `yes`, `no` or `unknown`.
- **`reason`** is a key in the shared `workflow.reason.*` catalogue, empty when granted.

## 5. Review semantics

```
 save ─► revision r1 ─► A approves r1 ✔ ─► save ─► revision r2: A's approval no longer counts
                                                 ─► B approves r2 ✔ ─► finalize r2 (required=1: ok)
```

- **Revision:** the tree id over the content paths, that is every path of the document except `status.yaml`,
  `reviews/` and `tasks/` (WF-I4). An act that changes only instance files leaves the revision as it is.
- **Author:** the actor of a commit since the last finalize that changes a content path. An agent's save counts as its
  user's. This is library PLAN-16's `editors`.
- **Review record** (`reviews/<ulid>.yaml`): `{ by, at, verdict: approve | changes, note, revision }`. The commit is
  signed in the reviewer's name. A verdict answering a review task closes that task in the same commit.
- **Counted:** the `approve` records of the current revision whose author the arguments admit.
- **Who may review:** a holder of `approve` on the element. A review task assigned to someone only narrows who may answer
  it (WF-T2).
- **Rights against INV-03:** INV-03 concluded "finalize needs `approve`, everything else `edit`". A verdict needs
  `approve` as well. This amends INV-03's rule, not its vocabulary (`read | edit | approve`).

## 6. Tasks

```yaml
# <collection>/<id>/tasks/<task-ulid>.yaml
kind: verification               # review | verification | action | release-request
subject: /response/actions/2     # a JSON Pointer, a stage id, or empty for the whole document
title: …
assignee: { role: role:dpo }     # or { person: p-19c2 }; narrows, never grants
due: 2026-12-23                  # optional
issue: OPS-4711                  # optional; never synchronised (Q6)
state: open                      # open | done | cancelled
created: { by: p-7f3a, at: … }
done:    { by: p-19c2, at: …, outcome: confirmed, note: … }
```

```
 create ──► open ──done (assignee or role holder, with read + the kind's right)──► done
              └──cancel (the creator, or when the subject is removed)───────────► cancelled
 overdue, "my tasks", Due: computed from the files, never stored
```

| Kind | Created by | Done | Right to do it |
|---|---|---|---|
| review | a person asking for one | by a verdict act (§5) | `approve` |
| verification | a stage declaring `verify`, or a person | outcome `confirmed` / `rejected` | `approve` |
| action | a responder: a row of `response` or `review`, a stage, a follow-up | marked done | `edit` |
| release-request | an agent (`request_release`) or a person; the assignee is the requester | by the finalize, or cancelled | — |

- **The record belongs to the library (Q4).** git-forms owns it, so that `doc.stages-complete` can read verifications.
  Audit Notary gives each kind its meaning, its catalogue texts and its UI.
- **Roles are referenced as `role:<id>`,** a catalog entry (ADR-0013). Holding the role is a narrowing, not a right.
- **Creating a task may send one inbox message to the assignee.** The task is the record.

## 7. The instance in Git

```
 <collection>/<id>/                       a numbered kind (register entry R-043):
   document.yaml       content only         <collection>/R-043.yaml
   <stage>.yaml        content (as today)   <collection>/R-043.status.yaml
   narrative/*.adoc                         <collection>/R-043.reviews/…
   status.yaml         instance             <collection>/R-043.tasks/…
   reviews/<ulid>.yaml instance             all four are in the entry's finalize path set
   tasks/<ulid>.yaml   instance
```

```yaml
# status.yaml
unit: incident@3
config: 5e1a9c0          # the configuration commit the unit was read from
state: in-review
call-stack:
  - { unit: document.review@1, state: asked, args: { required: 1, independent: AUTHORS, releaser: ANY } }
```

- **Same access, same retention.** The instance files sit in the document's repository and path, so they are read
  and deleted with it (WF-I3).
- **Finalized as evidence.** The instance files are merged into `main` and tagged with the version (WF-R6).
- **The next version number is derived** from the tags `<collection>/<id>/v<n>` (WF-I5).
- **Frozen types (Q7).** After a ONCE finalize there is no act left. A verification or action after it is a task write
  through `POST …/tasks/{id}/done`, outside the runtime. It is a commit to `main` that changes only `tasks/`. This
  amends library PLAN-16 (`DOCUMENT_FROZEN` refuses every write) and needs git-store to allow it (06 §3).

## 8. Stages and deadlines (Q3)

- **They stay library concepts beside the state machine.** Stages run side by side and apply by condition, and the
  core has a call stack, not parallel regions.
- **They are declared in the document type's `stages.yaml` and `deadlines.yaml`,** with today's keys
  (`staged-documents.adoc`, AUN-IR-2).
- **Stage verification (WF-V1):** a stage may declare `verify: { by: role:<id> }`. Its completion counts once a
  verification task for it is done (`confirmed`) by someone other than the person who completed the stage.
- **Deadlines** stay computed (OPEN / MET / MISSED). "Since the state was entered" reads the history of `status.yaml`.

## 9. Changing a definition

```
 edit (form or text) ─► core rules + C-profile ─► migration check over every open document
   (its state, and the states of the called units on its stack, exist or are migrated: migrate old -> new)
   ─► activate (step-up) ─► a document keeps unit@old (config <commit>) until its next act,
      which moves it to unit@new through the declared migration
```

- **The activation is refused** while a document's state has no target. Those documents are listed (UC-KND-4, WF-D5,
  WF-D8).
- **"Migrate on the next act" is a new core feature.** pm today keeps a running instance on its version, and its Rule 5
  checks a baseline of released states (`04-ast-node-model.adoc:118`). The core gains:
  - loading a unit at a configuration commit;
  - migrating the frames on the call stack.
