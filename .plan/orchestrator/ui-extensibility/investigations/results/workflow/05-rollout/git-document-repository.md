# 05G Rollout: git-document-repository

**Goal:**
- `git-forms` runs every document workflow on the core and ships the unit `document.review` with its guard atoms (Q11).
- The instance files (status, stage completions, review records, tasks) sit in a reserved directory of the document
  (03D §7).
- `git-core` and `git-store` do not depend on the core (B2). The library does not host the core (Q2).

Everything git-forms ships carries the library's words (02D, Vocabulary): the exit `finalized`, the act attribute
`finalize`, the task type `finalize-request`.

## 1. Modules

```
 git-document-repository
 ├── git-core
 ├── git-testing
 ├── git-store       ──► git-core                     two changes (§3)
 ├── git-forms       ──► git-store, workflow-core     the client
 ├── git-timestamp   ──► git-store
 ├── git-directory   ──► git-forms                    receives workflow-core transitively
 └── planned: git-messaging ──► git-store;  git-messaging-inbox ──► git-messaging, git-forms
```

## 2. What changes in `git-forms`

A row with `—` under *Today* is new. The four tables follow the reading order of 03D: §2 and §3, §4, §5 to §8.

**The definition: what a workflow is written in.**

| Today | Afterwards |
|---|---|
| `Workflow.java` (698): a YAML parser for the keys `states`, `transitions`, `stages`, `deadlines`; a built-in default workflow | the core reads the unit, which replaces `states` and `transitions`. `stages` and `deadlines` move to a file of their own (03D §8) |
| the built-in default workflow: `draft`, `review`, `approved`, `superseded` with six transitions | a shipped unit with the same states and transitions. It does not call `document.review` and is not a unit of Audit Notary's document profile |
| `Mechanism` (`intermediate-save`, `save`, `finalize`) | pure actions (`doc.save`, `doc.submit`, `doc.finalize`, `doc.withdraw`, `review.approve`, `review.changes`); finalize is the act attribute `finalize`, applied by the writer after the save |
| `verify-identity` per transition (a `finalize` transition requires it by default) and per stage operation `complete` and `reopen` | for a transition, the act attribute `step-up`; for a stage operation unchanged, in the stages file. `IdentityVerifier` runs before the write, as today |
| no rights: the library "never interprets a right" (library PLAN-15, following ADR-0009) | the act attribute `right`, a token the library hands to the application's access check before the write and never interprets (PLAN-15 proposes `AccessCheck` with GRANTED, DENIED, UNAVAILABLE). PLAN-15 also stages a `right` on the stage operations, which stays, and a state-level `right` for saves, which the act `save` replaces |
| — | the unit `document.review` and the atoms `doc.*`, `review.*` (03D §3, §4) |

**The act: how a transition runs.**

| Today | Afterwards |
|---|---|
| `DocumentTransitions` (870) and the machinery behind it: `TransitionRunner`, `TransitionContext`, `TransitionCall`, `TransitionSave`, `TransitionOutcomes`, `TransitionStep` (692), `StateMerge` | one act = one `advance` inside the per-attempt step (03D §4). What `TransitionStep` does besides the state change stays: validation, links, person fields, stage checks, generated output, the running number |
| — | the offer: for each act `{id, to, right, stepUp, finalize, granted, reason}` (library PLAN-15 deliverable 3, extended by `reason`) |
| the resume of an incomplete finalize: the transition performed again, found by name; completeness by ancestry (per-document key) or by `Source-Commit` (numbered key) | stays an operation outside the unit, for the act `finalize`; the completeness rule ignores commits that touch instance files only (03D §4, §7) |
| `DOCUMENT_FROZEN`, reopen on save, the reviewed revision with `CHANGED_SINCE_REVIEW`, `distinct-from` / `editors`, `SAME_PERSON` (all staged, PLAN-16); the finalize pin (built) | frozen is a unit that has ended: git-forms then refuses every write except to the instance directory (03D §7); reopen is the act `save` of a MANY type; the reviewed revision is the content digest, not a commit id (03D §4); `distinct-from` and `editors` are the atom `review.independent`; the pin is used as it is. PLAN-16's check in CI beside `VerifySignatures` stays, reading the review records and the editors |

**The instance: where the state lives.**

| Today | Afterwards |
|---|---|
| the field `state` of `document.yaml`, or of the entry file of a numbered kind | the status file in the reserved directory. The content files hold no state; `document.yaml` keeps the library's reserved key `gdr` for what is not state (`kind`, `files`: library PLAN-14, PLAN-11) |
| — | review records and tasks: the records, their writers and their finders (03D §5, §6). A finder is `find(<query record>)` of a `Finder<T, Q>` (ADR-0010) |
| — | the editors of a version in the status, written by `doc.save`, because the step sees no history (03D §5) |
| `Stages`, `StageChecks`, `Deadlines` | stay; the completion marker moves from the stage's part (`Stages.COMPLETION`) to the instance directory, and stage `verify` is added (03D §8); "since the state was entered" reads the history of the status file |
| the index (`Stages.contributor()`, `Deadlines.contributor()`; GDR-FORMS-11, to be built by PLAN-20) | the entry carries the document state (03D §7), not the state of a called unit; open tasks with assignee and due date join it. GDR-NFR-1 bounds the index: 500 documents with 90 fields each in less than 16 MB of heap |

**The public API.**

| Today | Afterwards |
|---|---|
| public API: `Workflow`, `Transition`, `Mechanism`, `DocumentTransitions.Definition.of(kind, schema, workflow, template)`, `FormsOutcome` | changes or goes. `git-directory` uses none of it; Audit Notary uses nothing of git-forms yet |

## 3. What changes in `git-store`

The store keeps knowing nothing about forms: it compares no content tree and takes no `main` write for a frozen
document (03D §4, §7).

| Change | Why |
|---|---|
| a save whose edits come from the per-attempt step alone, without a draft change, and that leaves the actor's draft untouched | today a draft without changes calls no step (`SaveStep.java:43-44`), and a save applies the actor's whole draft. A verdict or a task write changes instance files only. Changes GDR-STORE-3 |
| the trailer `Transition: <id>` (and `Stage: <stage> complete\|reopen`), reserved like `Actor` | library PLAN-15 deliverable 4; WFD-I2, WFD-R6. Changes GDR-STORE-13, which reserves `Actor`, `Identity-Verification` and `Source-Commit` |

**What needs no change:** writing several paths in one commit (`SaveStep.Edits`), the finalize pin (built; it
stays a commit id: the commit the act's save made), the entry's path set (one directory).

**To respect:** a signing key restricted with `paths` (GDR-STORE-26) must cover the reserved directory.

## 4. Requirements, decisions and plans in the library

The owner has confirmed every row (Q13) but the first: the new dependency of GDR-GEN-1 still needs the owner's
approval (05C §4). None is recorded in the library yet: ADR-0014 is `Accepted`, and its latest owner record is the
confirmation of D17 to D24 on 2026-12-16. The library's orchestrator records them before the work starts (§5,
step 0).

| Item | Change |
|---|---|
| GDR-GEN-1 (its closing rule: a third-party dependency is declared in the module's design and approved by the owner; its list of six modules stays, 05C §2) | `git-forms` declares `de.cuioss:workflow-core`; `git-directory` receives it transitively. `git-core` and `git-store` stay without it |
| GDR-STORE-3 ("an explicit save must apply the draft's changes"), GDR-STORE-13 (the reserved trailers) | amended for the two store changes of §3 |
| GDR-FORMS-5 (workflow, stages), -6 (deadlines), -7 (`verify-identity`) | rewritten: the format is the core's; stages and deadlines have a file of their own; a stage's completion is no longer "derived from the data"; step-up is an act attribute |
| GDR-FORMS-11 (the index entry), GDR-FORMS-3 and -9 with ADR-0008 (the layout, the entry file) | amended: the entry's state is the document state and it gains tasks; the reserved directory |
| GDR-FORMS-2 (the gate "transition leaving the workflow's first state, and every finalize") | restated on acts |
| GDR-INBOX-6 (five rules: a task is computed and never stored; `notify: <team>/<role>` makes a task for every holder; leaving the state ends it; a deadline and a stage create none; the `notify:` holders are the recipients of a finalize request, and holders of a right must not be listed) | rewritten: an assigned task is stored; a stage with `verify` creates one; `notify:` is dropped. The requirement belongs to the planned module `git-messaging-inbox` |
| ADR-0014 D13 (tasks are computed) | superseded. The ADR also lists "Stored tasks" as a rejected alternative ("a stored task can disagree with the workflow"), the consequence "tasks and due notifications never disagree with the workflow" and the revisit trigger "when an application needs … assignment to a person": all rewritten. WFD-T8 answers the rejection |
| ADR-0014 D15 (an agent's finalize request is a message to the `notify:` holders) | superseded: it is a task of the type `finalize-request`; creating a task may send one inbox message (the planned `git-messaging`, library PLAN-09) |
| ADR-0014 D16 (assignment to a person deferred) | superseded: a task names a person, or a team and a role |
| `messaging.adoc` (Tasks from Workflows; Requests to Finalize), `schema-driven-documents.adoc`, `storage-engine.adoc:143-144` ("the library enforces no four-eyes rule") | rewritten |
| PLAN-11 (layout: `parts/`, the reserved key `gdr: {state, completion}`, a numbered entry as a directory) | re-scoped: the state leaves `document.yaml` for the reserved directory; deliverable 4 (the entry directory) is a precondition of 03D §7 |
| PLAN-15 (format with `notify:` parsing, `x-` keys and the reserved id prefix `gdr-`; `right` and `AccessCheck`; the query of transitions; the trailers; an ADR "Workflow features are defined by the application") | re-scoped onto the core: the format deliverable goes, and `notify:` with it; `right` is an act attribute, kept on stage operations and dropped at state level; the query is the offer; the trailers stay; the ADR is written against the core. Staged, position 5 |
| PLAN-16 (frozen, reopen on save, the reviewed revision, `distinct-from`, deadline `offset` and `met-by` with OPEN, MET, MISSED) | re-scoped as §2 says. Deliverable 1 gains the exemption of the instance directory; deliverable 3 compares the content digest; the deadline deliverable is unchanged. Staged, position 6 |
| PLAN-09 (`git-messaging`), PLAN-10 (deliverable 2: the inbox store; deliverable 3: workflow tasks computed in the inbox from `notify`), PLAN-20 (the index entry and `DocumentQuery`), PLAN-19 (`PersonQuery` for role holders), PLAN-14 (the inspection listing prints the state) | re-scoped or amended where they read the state, compute tasks or carry a task's message |
| PLAN-24 (logical aliases and path links) | amended in one point: its link grammar for "a thing inside a document" must know the reserved directory's name. Where the state lives does not touch it |
| `handover-audit-notary.md` (ledger of the library's epic) | its workflow rows are replaced by this set. Its other items stay: two repositories per installation, the `find` queries, tags and display attributes, deadline messages, the renames |

## 5. Steps

```
 0 the decisions of §4 are recorded: the requirements and ADR-0014 amended; PLAN-09, -10, -11, -14, -15, -16, -19,
   -20, -24 re-scoped (Q13). No code
 1 workflow-core is available as a snapshot (05C §4, after the proof of cut)
 2 PLAN-11 deliverable 4 and the reserved directory; git-store: the step-only save and the trailers
 3 git-forms: the document dialect, the status file and advance in the step, for the shipped default unit,
   behaviour unchanged
 4 the act attributes, the access check before the write, the offer
 5 review records, document.review, the revision digest, the editors in the status, the finalize and its resume
 6 tasks: records, writers, finders, the index; the stage completion file and stage verify; the frozen rule with
   its exemption
```

Each step rewrites the concept pages it changes (`messaging.adoc`, `schema-driven-documents.adoc`,
`storage-engine.adoc`). Step 0 waits for nothing but the proof of cut; steps 2 to 6 follow in order.

## 6. Risks

| Risk | Handling |
|---|---|
| stored documents carry their state in `document.yaml` | the library may break the stored format before 1.0 without migration (owner, 2026-12-08); Audit Notary has no production data |
| an action with side effects re-run on a new tip | actions are pure in the strict sense of 03D §4, and a test runs every act twice; only the writer acts |
| a guard that calls out inside the step, against the step's contract ("calling no remote service") | the access check and the identity verification run before the write; every atom reads the files of the step's view only, and the editors come from the status, not from the history (03D §4, §5) |
| a save and a finalize are not atomic; in a numbered collection a save of another entry in between makes the pin refuse | the status stands behind the act and the version is not complete: resumed like today's incomplete finalize (03D §4) |
| a task write after a finalize moves the branch past the version | the completeness rule ignores instance-only commits; for a ONCE type such a write reaches neither `main` nor a version (03D §7, Q7) |
| a reviewer who saves becomes an editor; a small team runs out of independent approvers | the document stays in review until the variant is changed (03D §3) |
| the first save of a numbered entry moves the file to its running number inside the step (GDR-FORMS-9) | the instance directory moves with it |
| the store "suits documents maintained by few people over days, not a stream of transactions" (`storage-engine.adoc`); every verdict and every task write is a fetch, a signed commit and a push; a numbered collection shares one branch | tasks stay few per document; action tasks record accountability, not live coordination (Q6) |
| assignee pseudonyms in stored tasks are content and are never rotated; erasure deletes the directory entry only | WFD-T7 holds in that sense only; the inbox was placed in `persons` for this reason (ADR-0014 D10) |
| `report.adoc` is regenerated on every save and is a path of the document | excluded from the revision (03D §5) |
