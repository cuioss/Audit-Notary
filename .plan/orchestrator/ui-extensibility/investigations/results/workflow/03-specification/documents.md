# 03D Specification: documents

How the requirements of 02D are met. What the core itself models is in 03C.

The sketches follow pm's grammar (`pm-mcp-core/doc/specification/workflow-dsl/01-grammar.adoc`) and are abridged:
- the mandatory frontmatter is left out;
- a line marked `+` uses an addition of 03C §4;
- they assume the document dialect (03C §4): the scope `document`, a unit type of its own, and no `stepped_out` route,
  which pm's Rule 6 demands of every call site today.

The unit, act and atom names are illustrative.

## 1. Vocabulary

| Term | Meaning | pm today |
|---|---|---|
| **unit** | one definition: states, acts, actions; may be called | unit (a `.pmwf` file; `.cwf` in the core, WFC-D7) |
| **act** | what a person may do in a state: a link with guard, action, outcome routes and attributes | operator link |
| **guard** | a three-valued condition on an act: held, not held (with a reason), cannot tell | guard; `NotHeld` carries no reason; no link guard is evaluated at run time |
| **guard atom** | one named condition of a guard, registered by a client | `predicate:<primitive id>` and three keywords |
| **action** | what an act does. For documents it is pure: it reads the tip and returns an outcome and the files to write | primitive (runs side effects; returns an outcome and facts) |
| **instance status** | where one instance stands: unit and version, current state, call stack with bound arguments | `WorkflowStatus`, which has no unit id of its own and no unit version beyond the plan's `instanceVersion` |
| **document state** | the state of the document type's own unit: what the index, the wire and the web app show | — |
| **revision** | a digest of a document's content (§5) | — (new) |
| **review record** | one verdict on one revision | — (new) |
| **task** | a persisted request to a person or to the holders of a role, with outcome. The core never sees it. It is not pm's queue task | — (new) |

## 2. The format

**One text format for every client: the core's line DSL (Q1).** Its parser, its printer (a round trip) and its
refusals with line and column exist in pm. The vocabulary of pm's grammar is closed today (unit types, scopes, link
relations, frontmatter keys); 03C §4 says how a client brings its own.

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
     └────────── save (MANY only; the next finalize gives version n+1) ────────────┘
```

**The library (git-forms) ships the unit `document.review` and its guard atoms (Q11).** Independence and the count of
approvals must hold for every writer and be verifiable from the repository alone, which is the library's placement
rule (`handover-audit-notary.md`, WS-06). The unit carries the library's words: it finalizes, it never releases.

```
 document.review   (git-forms; callable; one argument: approvals = 0 | 1 | 2)
                   one entry, review, which starts at asked; two exits, finalized and withdrawn

 state asked
   act        params         right     guard                                                        then             writes / attributes
   save       —              edit      —                                                            asked            content
   approve    note?, task?   approve   review.independent                                           asked            a review record
   changes    note, task?    approve   review.independent                                           asked            a review record
   finalize   —              approve   review.enough, doc.mandatory-complete, doc.stages-complete   exit finalized   step-up, finalize
   withdraw   —              edit      —                                                            exit withdrawn
```

| Variant (02D §4) | Argument |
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
  every document type and no longer has to be declared. Approvals of an unchanged revision survive a withdraw and a
  new submit, because they belong to the revision.
- **Finalize is no verdict, and it asks no independence.** With `four-eyes`, a non-editor who wants to release
  approves first and finalizes then. An editor who holds `approve` may finalize once the approvals of others are
  there. A releaser who must be neither editor nor reviewer is deferred (Q16).
- **A `changes` verdict** keeps the document in review (Q8). `review.enough` fails while the current revision carries a
  `changes`. Only a content save lifts it: it creates a new revision, and with it a new count. The reviewer who
  asked for changes need not be the one who approves the new revision (owner, 2026-12-22; 06 R10).
- **A reviewer who saves becomes an editor** of the version and can no longer approve it. A document needs as many
  persons with `approve` who have not saved as its variant asks approvals; with fewer it stays in review until the
  variant is changed. No way out is built, and no signal for this case either (owner, 2026-12-22; 06 R9): whether
  a document needs the approval of another person is decided by the setup, through the variant, and by nothing at
  run time. A team that cannot supply independent approvers sets `alone`.
- **A verdict asks no step-up** (owner, 2026-12-22; 06 R11). Only `finalize` carries the attribute. The attribute
  exists per act, so an installation that needs a re-authenticated approval can get it later as a further argument
  of the unit; none is built now.
- **The rights are tokens.** The unit names `edit` and `approve` as each act's right. The library passes the token to
  the application's access check and never interprets it (§4). This amends library PLAN-15, in which a right is a
  string only the application writes.

```
 the unit of the document type "incident" (ONCE, four-eyes), abridged
   workflow incident version 3 format 1
 + scope document
   start draft
   state draft
       …                                           (submit as in §2; save alike)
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
| a module's document type | code | the module setting (05A §2) | built when it is read; never stored |
| a document category's type | the form of the category editor | the same form | written to the configuration area as a `.cwf` file (WFD-D6, WFD-D9) |

- **The profile rule set** is the check that a unit read from the configuration area is one the builder produces.
- **The version of a built unit** is the builder's: a constant in code that changes when the profile's graph changes.
  A changed variant changes an argument, not the version (§9).

## 4. The runtime: one act

**The act runs inside the store's per-attempt step.** The library re-applies that step onto every new remote tip
(`TransitionStep.java:37-46`, GDR-STORE-3). The step runs under the save's locks, is expected to return within
milliseconds, reads the store's view of the tip only and calls no remote service (`SaveStep.java:47-49`). It sees
files, not history. Everything that may call out, or that needs history, therefore happens outside it.

```
 request (person or agent; web or MCP)         names the act and the document state it was offered in;
   │                                           a verdict and a finalize also name the revision the actor saw
   ▼ before the write, outside every lock
 git-forms: look the act up in the unit by document state and act id (no instance is needed): right, step-up
            access check with the right token (the application's callback, library PLAN-15)
            identity verification, if the act declares step-up (IdentityVerifier, as today)
   │
   ▼
 git-store: save, attempt on the current tip of the target branch ◄──────────── re-run on a new tip ──┐
   │        (the document's working branch; for a numbered entry the collection's branch)             │
   ▼ the per-attempt step                                                                             │
 git-forms: read status, review records, tasks and stage completions at the tip; compute the revision │
            refuse: another document state (STALE_STATE); another revision (CHANGED_SINCE_REVIEW)     │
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

- **Creating a document is `start`.** The first save writes the status at the unit's start state. A stored document
  without a status file has no instance; the library may break the stored format before 1.0 (05G §6).
- **The status is re-derived on every attempt, never merged.** Two approvals at once: the second attempt re-runs on
  the tip that already holds the first, so it counts both. The attempts are bounded (`save.max-attempts`); after the
  last one the act ends `REJECTED`.
- **The same clock value and the same ids for every attempt of one act.** The invocation carries the instant
  (03C §3.3). The id of a review record or of a task the act creates is fixed before the first attempt as well, and
  reaches the action with the request: a ULID has a random part, and drawn inside the step it would name the file
  differently on every re-run. So a re-run on the same tip gives the same result (06 §3).
- **A document action is pure in a strict sense.** Beyond the clock and the ids it reads no static field and no
  environment value, and its result never depends on the iteration order of an unordered collection. A test of
  git-forms runs every act twice on the same tip and compares the results (06 §3).
- **The state on the wire is the document state.** git-forms compares the named document state with the one at the
  tip, and hands the core the instance's own resting state. `document.review` has one resting state, so the document
  state identifies it. A called unit with several resting states would have to put its state on the wire.
- **The revision the actor saw.** A verdict and a finalize carry the revision the actor was shown. The step compares
  it with the revision at the tip and refuses with `CHANGED_SINCE_REVIEW`; without it a verdict given while another
  person saves would be recorded for content the reviewer never saw (WFD-R3). This replaces library PLAN-16
  deliverable 3, which compares commit ids: a commit id changes with every instance write and, for a numbered entry,
  with every save of another entry. The store learns nothing about instance paths.
- **A save and a finalize are two store operations.** The store's pin is built
  (`StoreWriter.finalizeVersion(…, expectedCommitId)`) and takes the commit the act's save made. When the finalize
  fails after the save, the status already stands behind the act. Performing the act again resumes it. As today, the
  resume is an operation of git-forms outside the unit (git-forms `design.adoc`, "Resuming an Incomplete Finalize"):
  the status is in the state the act's route leads to, the version is not complete, so git-forms runs the access check
  and the identity verification again and finalizes the saved state, with no `advance`. The offer shows the act for as
  long as its finalize is incomplete. Whether a MANY type may be saved, and so reopened, in that interval is not
  designed (README, Left open).
- **When a version is complete** stays the library's rule per key: for a per-document key a version points at a commit
  with the branch tip in its history; for a numbered key the trailer `Source-Commit` decides. The rule has to ignore
  commits that touch instance files only (§7).
- **A numbered collection shares one branch.** A save of another entry between an act's save and its finalize moves
  the tip, and the pin refuses (`CONFLICT`). That case ends in the resume as well.
- **A collection of the kind `MAIN` has no versions**, so a document type in one cannot have a unit of the profile:
  it has no unit and no workflow.
- **An act that changes no content** (a verdict, a withdraw) writes instance files only, and none of the actor's
  unsaved content draft. Today a save without a draft change calls no step (`SaveStep.java:43-44`): 05G §3.
- **The only event is the act.** No document state waits for time: deadlines stay computed.

**Guard atoms** are registered by git-forms. Each reads only the files the step holds in memory, so each can always
tell:

| Atom | Holds when | Refusal |
|---|---|---|
| `doc.mandatory-complete` | no mandatory field is missing (UC-DOC-6, AUN-IR-3) | `MANDATORY_FIELDS_MISSING` (built) |
| `doc.stages-complete` | every applicable stage is completed and, where declared, verified (WFD-V1) | `STAGES_OPEN` (built) |
| `review.independent` | the actor is not among the editors in the status (§5) and has given no verdict on this revision | `SAME_PERSON` (library PLAN-16) |
| `review.enough` | the approvals of the current revision by different persons ≥ `approvals` | `REVIEW_MISSING` (new) |
| | … and the revision carries no `changes` | `CHANGES_REQUESTED` (new) |

**Refusals of git-forms beside the guard:**

| Refusal | When |
|---|---|
| the access check's DENIED | the actor lacks the act's right; checked before the write (library PLAN-15) |
| the access check's UNAVAILABLE | the access check cannot tell; the act was offered as `unknown` |
| `STALE_STATE` | the document state at the tip is not the one the request names (WFD-X7). git-forms checks it and hands the core the resting state, so the core's own `STALE_STATE` (03C §3.3) cannot occur for a unit of the profile |
| `CHANGED_SINCE_REVIEW` | the revision at the tip is not the one the request names (library PLAN-16, re-based on the digest) |
| `DOCUMENT_FROZEN` | a content write to a ONCE document after its finalize (library PLAN-16 deliverable 1; §7) |
| `REJECTED` | the last attempt of the save was rejected by the remote (`save.max-attempts`) |

The core's remaining refusals (03C §3.3) reach the caller as they are: `UNKNOWN_ACT`, `PARAMETERS` and `NO_MIGRATION`
(§9). `GUARD_NOT_HELD` arrives as the atom's refusal of the table above.

"Cannot tell" has one source for documents: the access check answering UNAVAILABLE. The act is offered as `unknown`
and is refused if picked.

**The offered act on the wire** extends today's `DocumentTransition` (`types.ts:1053-1059`) by two fields:

```json
{ "id": "incident.release", "to": "released", "right": "approve", "stepUp": true, "release": true,
  "granted": "no", "reason": "workflow.reason.review-missing" }
```

- **`id`** is composed by Audit Notary: today's prefix, a dot, and the act id. The library's `finalize` is `release` on
  the wire (02D, Vocabulary). The existing ids (`samm.submit`, `isms.release`) keep their names.
- **`to`** is the document state after the act: the target of the act's one success route, so `in-review` for a
  verdict. An act of the profile has one.
- **`right`**, **`stepUp`** and **`release`** come from the act's attributes.
- **`granted`** is `yes`, `no` or `unknown`: the guard's grant, joined with the access check.
- **`reason`** is the message key of the guard's refusal in the table above (`workflow.reason.<refusal in kebab
  case>`), or the key of a denied right. It is empty for `yes` and for `unknown`. A refused request answers with the
  same refusal.

## 5. Review semantics

```
 save ─► revision r1 ─► A approves r1 ✔ ─► save ─► revision r2: A's approval no longer counts
                                                 ─► B approves r2 ✔ ─► finalize r2 (approvals=1: ok)
```

- **Revision:** a digest computed over the blob ids of the document's content paths: every path except the instance
  directory (§7) and generated output such as `report.adoc`. Git has no tree id for such a subset. An act that changes
  only instance files leaves the revision as it is (WFD-I4). Everything in the content paths counts, with no exempt
  field: a changed title or a changed tag is a new revision, voids the approvals and makes the person an editor
  (owner, 2026-12-22; 06 R8). What is released under a version is exactly what was approved.
- **Editor:** a person whose save changed a content path since the last finalize. An agent's save counts as its
  user's. The step cannot read commits, so the status carries the list: the action `doc.save` adds the actor, and the
  first save after a finalize starts the list anew. The list stays checkable from the repository alone (WFD-R4): the
  check that library PLAN-16 runs in CI beside `VerifySignatures` compares it with the `Actor` trailers of the
  version's commits.
- **Review record** (`gdr/reviews/<ulid>.yaml`, §7): `{ by, at, verdict: approve | changes, note, revision }`. A verdict
  answering a review task names it in the parameter `task` and closes it in the same commit (WFD-T8; owner,
  2026-12-22). A verdict without the parameter is an unasked review and closes no task. Whether the actor may
  answer the named task is checked before the write, as for every task (§6); the step checks that it is an open
  review task of this document. The records of a MANY type stay in the
  directory across its versions; how those of an earlier version are told apart is not designed (README, Left open).
- **Counted:** the `approve` records of the current revision, one per person.
- **Who may review:** a holder of `approve` who is no editor. An editor is refused the verdict (`SAME_PERSON`), so every
  recorded verdict is independent, an asked-for one included (WFD-R2). A review task assigned to someone only narrows
  who may answer it (WFD-T2).
- **Rights.** RESULT-INV-03 recommends that a finalize needs `approve` and every other transition `edit`. A verdict
  needs `approve` as well. This extends that recommendation and changes AUN-AUTH-2, whose table gives `approve` to
  releases only. Rights are per repository today; rights per content element are Audit Notary ADR-0008 and
  RESULT-INV-03's proposal, both unbuilt.
- **Evidence (WFD-R6).** Who submitted and who finalized are the `Actor` and act trailers of the version's commits; who
  reviewed is in the review records. All of them name a pseudonym. After an erasure it no longer resolves, and the
  version then shows that a person reviewed, when and with which verdict, without the name (WFD-T7). That is a known
  limit, not a defect (owner, 2026-12-22; 06 R12): an installation that must keep a signer's name readable does not
  erase the signer before the record's retention ends.

## 6. Tasks

```yaml
# gdr/tasks/<task-ulid>.yaml (§7)
type: verification                    # review | verification | action | finalize-request
subject:                              # empty: the whole document
  stage: response                     # optional
  pointer: /actions/2                 # optional: a JSON Pointer into the document, or into the stage's part
title: …
assignee: { team: security, role: dpo }   # or { person: p-19c2 }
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

| Type | Created by | Done | `outcome` | Right to do it |
|---|---|---|---|---|
| review | a person asking for one, or an agent in its user's name (`request_review`, Q10) | by a verdict act (§5) | `approve`, `changes` | `approve` |
| verification | the completion of a stage that declares `verify`, or a person | by its assignee | `confirmed`, `rejected` | `approve` |
| action | a person with `edit`: for a row of `response` or `review`, a stage, a follow-up | marked done | — | `edit` |
| finalize-request (Audit Notary: release request) | an agent (`request_release`); the assignee is the agent's user (AUN-MCP-6) | by the finalize, or cancelled | — | — |

- **Creating a task needs `edit`**; doing one needs the right in the table. An agent creates a task in its user's
  name, as it saves in its user's name (§5): `created.by` is the user, who can therefore cancel it (owner,
  2026-12-22). That holds for a release request as for a review request.
- **Task writes are not acts of the unit.** Creating, doing and cancelling a task are writes of git-forms, each one
  commit that touches instance files only. The three states are fixed in code. Two task types are closed by an act
  instead: a review task by its verdict, a finalize request by the finalize.
- **A review task waits for the review.** It can be created in any state. It can be answered only while the document
  is in review, because the verdict acts exist only there. What happens to one that is still open when the document
  is finalized is not designed (README, Left open).
- **The record belongs to the library (Q4).** git-forms owns it, so that `doc.stages-complete` can read verifications.
  Audit Notary gives each type its meaning, its catalogue texts and its UI.
- **A role alone names no one.** A membership is a team and a role, so an assignee is a person or that pair. The
  holders are found through the directory: `PersonDirectory.holders(team, role)` today, `find(PersonQuery)` after
  library PLAN-19.
- **A person assignee** is checked like a person field: a current member (GDR-FORMS-13).
- **Free text** (`title`, `note`) never reaches logs, details or commit messages. That extends the rule of git-forms
  that a detail never names a data value (the class documentation of `DocumentTransitions`); GDR-NFR-3 covers secrets
  and person data only. Audit Notary marks both fields as free text (AUN-DP-5).

## 7. The instance in Git

The instance files sit in one reserved directory of the document. Its name is set together with the library's staged
PLAN-11, which already reserves `gdr` for the library's own data and turns a numbered entry into a directory; the
working name here is `gdr/`.

```
 <collection>/<id>/                            a numbered entry, after library PLAN-11 deliverable 4:
   document.yaml          content, with the     <collection>/<number>/   with the same layout
                          library's reserved key gdr (no state in it)
   parts/<property>.yaml  content (split parts, library PLAN-11 deliverable 2)
   narrative/*.adoc       content
   gdr/status.yaml        instance
   gdr/stages.yaml        instance: who completed which stage, and when (§8)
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
editors: [p-7f3a]
```

- **The document state** is the caller state of the outermost frame, or `state` when the stack is empty: here
  `in-review`. It is what the index carries (GDR-FORMS-11) and what the wire shows.
- **Same access, same retention.** The instance files are read and deleted with the document (WFD-I3).
- **Finalized as evidence.** A finalize merges the whole tree of the branch into `main`, so the instance files as they
  stand at the finalize are part of the version.
- **The next version number is derived** from the existing versions (WFD-I5).
- **Frozen types and what comes after (Q7).** After a ONCE finalize the unit has ended and offers no act. A
  verification or an action after it is a task write: a save on the document's branch that touches the instance
  directory only. As the store works, that has four consequences:
  - Library PLAN-16 deliverable 1 refuses every save of a frozen document. It has to exempt the instance directory;
    that is an amendment of the plan.
  - For a ONCE type the write never reaches `main` or a version. A reader of `main` does not see it; the index lists
    `main` and the branch as separate sources, and the task panel and the Due list read the branch.
  - For a MANY type the next finalize merges the write into version n+1.
  - The write moves the branch past the version. The rule that tells a complete finalize (§4) must ignore commits that
    touch instance files only; otherwise a frozen document looks "saved, not finalized" and could be given a second
    version.

  Such writes are not finalized as a further version (Q7).

```
 ONCE type, after the finalize               C = a content commit, i = an instance-only commit (a task write)

   main    ────────────────●  v1                         a reader of main sees v1 and nothing after it
                           ▲ merge
   branch  ── C ── C ── C ─┴── i ── i ── i               content writes: refused (DOCUMENT_FROZEN)
                                                         the completeness rule skips every i: v1 stays complete

 MANY type: the same branch, and the first content save after v1 reopens it;
            the next finalize merges C and i alike into v2
```

## 8. Stages and deadlines (Q3)

- **They stay library concepts beside the state machine.** Stages run side by side and apply by condition, and the
  core has a call stack, not parallel regions. Completing and reopening a stage are writes of git-forms, not acts of
  the unit. They keep the `right` and the `verify-identity` that the stage operations `complete` and `reopen` declare
  (GDR-FORMS-7, library PLAN-15).
- **Today they are the keys `stages` and `deadlines` of the workflow file** (`Workflow.java:99`; `staged-documents.adoc:85`;
  AUN-IR-2). The unit replaces that file's `states` and `transitions`. The two keys move to one new YAML file
  that `kinds.yaml` references, unchanged but for the stage's `verify` below. The state names a stage gate or a deadline uses are checked against the unit, as
  they are checked inside one file today. GDR-FORMS-5 and GDR-FORMS-6 change with it.
- **The completion marker moves to the instance directory.** Today completing a stage writes the key `completion` into
  the stage's part (`Stages.java:55`), which is a content file. Left there, completing or reopening a stage would
  change the revision, void every approval and make the person an editor, against WFD-I4. It moves to `gdr/stages.yaml`
  (§7); `Stages`, `StageChecks`, GDR-FORMS-5 and library PLAN-11 deliverable 3 change with it.
- **Stage verification (WFD-V1):** a stage may declare `verify: { team: <id>, role: <id> }`. Completing the stage
  creates a verification task. The completion counts once that task is done with `confirmed` by someone other than
  the person who completed the stage. `rejected` leaves the stage completed and unverified; the way on is to reopen
  the stage and complete it again, which creates a new task. Reopening a stage cancels its open verification task.
  Which stage is verified, and by whom, is Q17.

  ```
   a stage that declares verify

     open ──complete──► completed, not verified ──task done: confirmed──► completed and verified
       ▲                 │  ▲                     (by another person)      = counts for doc.stages-complete
       │                 │  └── task done: rejected (the stage stays as it is; reopen is the way on)
       └─────reopen──────┘      (cancels the open verification task; the next complete creates a new one)
  ```
- **Deadlines** stay computed. The statuses OPEN, MET and MISSED are library PLAN-16 deliverable 5. "Since the state
  was entered" reads the history of the status file, as it reads the history of the document file today; that read
  happens outside the step.

## 9. Changing a definition

```
 edit (the form) ─► core rules + git-forms rules + the document profile ─► migration check over every open document
   (its state, and the states of the called units on its stack, exist in the new unit or are the old side of a migrate)
   ─► activate (step-up) ─► a document's status still says unit@old; every read and every act applies the
      new unit's migrations to it; the next act writes the result
```

- **The activation is refused** while an open document's state has no target. Those documents are listed (WFC-D5,
  WFD-D8).
- **No old version of a unit is ever loaded.** A unit keeps its `migrate` declarations for as long as an instance may
  still stand in the old state. pm's Rule 5 checks exactly that against a baseline of state names, for its default
  units only. For Audit Notary the baseline is the set of states the open documents stand in.
- **A change that no map of state names can express gets a second unit** (owner, 2026-12-22; 06 R4). It is
  published under a new unit id beside the old one. New documents start on the new unit; an open document finishes
  on the unit its status names, and the old unit is removed once no document stands in it. The rule above holds
  unchanged: of each unit there is still only one version. For a module's document type the builder produces both
  graphs for that time.
- **Literal arguments are re-read from the call site.** A frame's `args` in the status are evidence. A changed variant
  therefore holds at once for the documents already in review, and a module setting needs no unit version.
- **A unit that changes without an activation** meets the same rule: a new version of `document.review` in a library
  release, or of the builder in an Audit Notary release, keeps its `migrate` declarations. An instance whose state has
  no target is refused with `NO_MIGRATION` (03C §3.3) and offers no act. Audit Notary checks for this at start
  (owner, 2026-12-22; 06 R5): it runs `normalise` over every open document and reports each one without a target
  in the log and in the administration view. `GET /api/v1/status` carries none of it, because it is answered
  without a login (`rest-api.adoc:32`). It starts regardless, so that the other documents stay
  reachable. A release that cannot map a state ships the old unit beside the new one (the second-unit rule above),
  so the report is normally empty.
- **What is new in the core:** applying a migration at run time, and the unit and version in the status. pm has the
  syntax and the static rule only: no engine class reads a migration, and `WorkflowValidator.java:3202-3207` is the
  only place that evaluates one.
