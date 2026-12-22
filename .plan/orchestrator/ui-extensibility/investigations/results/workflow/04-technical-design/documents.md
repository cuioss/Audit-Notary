# 04D Technical design: the Java types for documents

How the specification of 03D becomes Java in the two document clients: `git-forms`, which runs every document
workflow on the core, and Audit Notary, which builds the units and maps the result to its wire. 02D states what
documents must do; 04C is the core's own types, which this page uses and does not repeat.

**Status: a proposal.** Nothing here is built. §11 lists the decisions, taken and open. Where this page and 03D
disagree, 03D holds. The types of the library named as existing were read at its commit `782a800`.

**Conventions**, those of the library (`architecture-and-modules.adoc`, AGENTS.md of both repositories):
- Data is a `record`; a closed choice is a `sealed interface` of records; every package is `@NullMarked`.
- An expected refusal is a result value (`FormsResult`, `StoreResult`), never an exception.
- A search is `find(<query record>)` of a `Finder<T, Q>` (library ADR-0010).
- No reflection, and nothing that a native image needs a reflect entry for, beyond the wire records of Audit Notary.

## 1. Who owns what

```
 Audit Notary (package service)           git-forms                           workflow-core
 ──────────────────────────────           ─────────                           ─────────────
 DocumentUnitBuilder, DocumentProfile ─►  DocumentDialect.FORMS ───────────►  Dialect<DocumentView, DocumentEffect>
 UnitSource (modules, categories) ─────►  DocumentDefinition (units, stages)  UnitParser, Verifier, VerifiedUnits
 AuditAccessCheck, step-up verifier ───►  AccessCheck, IdentityVerifier
 REST, MCP: DocumentTransition (wire) ◄─  DocumentActs: offer, perform ────►  Runtime.offer, Runtime.advance
                                          ActStep (inside SaveStep)
                                          ReviewRecords, Tasks, StageCompletions
                                                  │
                                                  ▼
                                          git-store: StoreWriter.save, finalizeVersion   (knows no workflow, B2)
```

| Module | New package | Depends on the core |
|---|---|---|
| `git-forms` | `de.cuioss.git.document.forms.workflow` (the dialect, the act, the instance files); `…forms.task` (tasks and review records) | yes: `requires transitive de.cuioss.workflow`, because the dialect and `Unit` are part of its API |
| `git-store`, `git-core` | — | no (B2) |
| Audit Notary `service` | `de.cuioss.notary.audit.service.workflow` | through git-forms; it names `Unit`, `Check` and `Finding` itself |

## 2. The two type arguments

The document dialect is `Dialect<DocumentView, DocumentEffect>`.

### 2.1 `DocumentView`: what an atom and an action read

One immutable snapshot of one document at one tree, built once per attempt and once per offer.

```java
public record DocumentView(
        DocumentKey key,
        String actor,                          // pseudonym of the person; for an agent, of its user
        DocumentStatus status,                 // unit, state, frames, editors (§3)
        String revision,                       // the content digest (§4)
        List<ReviewRecord> reviews,            // every record in gdr/reviews
        List<Task> tasks,                      // every record in gdr/tasks
        Map<String, StageState> stages,        // from the stages file and gdr/stages.yaml
        List<String> missingMandatory,         // pointers; empty when complete
        boolean contentChanged,                // this attempt's tree differs from the tip in a content path
        ActIds ids) {                          // the ids fixed before the first attempt (§5.3)

    public long approvalsOfRevision() { … }    // approve records of `revision`, one per person
    public boolean changesOnRevision() { … }
    public boolean hasVerdictOnRevisionBy(String person) { … }
}
```

- **It holds everything an atom needs**, so no atom reads a file, the directory or the clock. That is what makes
  every atom able to tell (03D §4) and every action pure.
- **It is built from a tree, not from the store.** The internal `TreeView` has two implementations: one over
  `SaveStep.Attempt` (inside the step) and one over the branch tip of the bare clone (for the offer). Both give
  content by path and blob ids by directory, which is all the builder uses.
- **Parsing is reused by blob id.** `Attempt.blobIds(directory)` reads no blob, so a re-run on a new tip parses only
  the instance files whose id changed (the reuse `SaveStep.Attempt` documents).

### 2.2 `DocumentEffect`: what an action asks for

```java
public sealed interface DocumentEffect {
    record Write(GitTreeEdit edit)        implements DocumentEffect { }   // a review record, a task, the stages file
    record Editors(List<String> persons)  implements DocumentEffect { }   // the editors list of the status, replaced
}
```

`Editors` exists because the editors live in the status file, and the status file has one writer: the step, after
`advance`. An action that wrote `gdr/status.yaml` itself would race with it. 04C §2 and §5 call the effect
`FileEdit`; that name is replaced by this type.

## 3. The instance files

Everything below `gdr/` (the working name, 03D §7). The core has no codec (WFC-I2), so git-forms owns each.

```java
public record DocumentStatus(Instance instance, List<String> editors) {
    public String documentState() { … }        // caller state of the outermost frame, or the state itself
}

public record ReviewRecord(String id, String by, Instant at, Verdict verdict, @Nullable String note,
                           String revision) { }
public enum Verdict { APPROVE, CHANGES }

public record Task(String id, TaskType type, TaskSubject subject, String title, Assignee assignee,
                   @Nullable LocalDate due, @Nullable String issue, TaskState state,
                   Stamp created, @Nullable Done done) { }
public enum TaskType { REVIEW, VERIFICATION, ACTION, FINALIZE_REQUEST }
public enum TaskState { OPEN, DONE, CANCELLED }
public record TaskSubject(@Nullable String stage, @Nullable String pointer) { }
public sealed interface Assignee {
    record Person(String pseudonym)       implements Assignee { }
    record Role(String team, String role) implements Assignee { }
}
public record Stamp(String by, Instant at) { }
public record Done(String by, Instant at, @Nullable String outcome, @Nullable String note) { }

public record StageCompletion(String stage, String by, Instant at) { }
```

| File | Codec | Written by |
|---|---|---|
| `gdr/status.yaml` | `StatusCodec` | the step, after `advance` |
| `gdr/reviews/<ulid>.yaml` | `ReviewCodec` | the actions `review.approve`, `review.changes` |
| `gdr/tasks/<ulid>.yaml` | `TaskCodec` | `Tasks` (§7), and the two actions that close a task |
| `gdr/stages.yaml` | `StageCodec` | the stage operations `complete` and `reopen` |

- **The codecs use the library's `YamlReader` and `YamlWriter`**, which exist; no new dependency.
- **A file that does not parse** ends the act as the store's `MALFORMED`, passed on, as an unreadable data file does
  today. The view is never built from half of the files.
- **`InstancePaths`** is the one place that knows the directory name: it answers whether a path is an instance path,
  and gives the path of each file. The revision (§4), the frozen rule and the completeness rule (§6) ask it.

## 4. The revision

```java
public final class Revision {
    public static String of(Map<String, String> blobIdsByPath) { … }
}
```

- **Input:** the blob ids of the document's directory from `blobIds(directory)`, without the instance paths and
  without generated output (`InstancePaths`, and the template's output path).
- **Digest:** SHA-256 over the lines `<path> NUL <blob id> LF` in path order, written as lowercase hexadecimal. The
  JDK's `MessageDigest` computes it; nothing is added.
- **No blob is read**, so computing it on every attempt costs one tree walk.
- **On the wire** it is an opaque string. A caller sends back what it was shown and never computes one.

## 5. The dialect and its parts

`DocumentDialect.FORMS` is a constant: the value of 04C §5, step 3. It is public, because Audit Notary extends it
with `toBuilder()`.

### 5.1 The clause `with`

```java
final class WithClause implements ClauseSpec {              // keyword "with"; place ACT
    …                                                       // keys: right=<token>, step-up, finalize
}

public record ActAttributes(@Nullable String right, boolean stepUp, boolean finalizes) {
    public static ActAttributes of(Act act) { … }           // reads the act's `with` clauses
}
```

The core keeps the clause and never reads it (WFC-E2). `ActAttributes` is how git-forms reads it back, before the
write and for the offer.

### 5.2 The atoms and actions

| Id | Class | Reads from the view | Reasons or outcomes |
|---|---|---|---|
| `doc.mandatory-complete` | `MandatoryComplete` | `missingMandatory` | `MANDATORY_FIELDS_MISSING` |
| `doc.stages-complete` | `StagesComplete` | `stages` | `STAGES_OPEN` |
| `review.independent` | `ReviewIndependent` | `status.editors`, `reviews`, `actor` | `SAME_PERSON` |
| `review.enough` | `ReviewEnough` | `reviews`, `revision`, the argument `approvals` | `REVIEW_MISSING`, `CHANGES_REQUESTED` |
| `doc.save` | `DocSave` | `contentChanged`, `actor`, `status.editors` | `saved`; effect `Editors` when content changed |
| `doc.submit` | `DocSubmit` | — | `submitted` |
| `doc.withdraw` | `DocWithdraw` | — | `withdrawn` |
| `doc.finalize` | `DocFinalize` | `tasks` | `finalized`; closes the open finalize request, resets the editors |
| `review.approve` | `ReviewApprove` | `ids`, `actor`, `revision`, `tasks`, the parameters `note` and `task` | `recorded`; one review record, and the named review task closed |
| `review.changes` | `ReviewChanges` | the same | `recorded`; one review record |

- **A reason key is the name of a `FormsOutcome` value.** `MANDATORY_FIELDS_MISSING` and `STAGES_OPEN` exist; the
  enum gains `SAME_PERSON`, `REVIEW_MISSING`, `CHANGES_REQUESTED`, `STALE_STATE`, `CHANGED_SINCE_REVIEW`,
  `DOCUMENT_FROZEN` and `ACCESS_DENIED`. A test of git-forms compares the reason keys of every atom with the enum.
- **`DocSave` adds the actor to the editors only when content changed**, so a save that writes nothing new makes no
  one an editor. The first save after a finalize finds the list empty, because `DocFinalize` emptied it.
- **`DocFinalize` does not finalize.** It returns the outcome; the writer finalizes after the save, because the act
  carries the attribute (§6).

### 5.3 The ids of one act

```java
public final class ActIds {
    public static ActIds draw(Instant now, int count) { … }  // before the first attempt
    public String next() { … }                               // inside one attempt: the same sequence every time
}
```

A ULID is 48 bits of time and 80 random bits in Crockford base 32, so it needs no library. `draw` uses the act's
instant and `SecureRandom`; the view of each attempt gets a fresh cursor over the same drawn ids (03D §4).

## 6. One act, in types

```java
public final class DocumentActs {                       // replaces DocumentTransitions

    public DocumentActs(StoreWriter writer, Repository repository, DocumentDefinition definition,
                        LinkTargets links, PersonDirectory persons,
                        @Nullable AccessCheck access, @Nullable IdentityVerifier verifier) { … }

    public FormsResult<DocumentOffer> offer(Caller caller, Attestation attestation, DocumentKey key);

    public Result perform(Caller caller, Attestation attestation, DocumentKey key, ActRequest request, Change change);

    public Result complete(…);   public Result reopen(…);             // the stage operations, as today
}

public record ActRequest(String act, String documentState, Map<String, ParamValue> params,
                         @Nullable String revision) { }

public record DocumentOffer(String documentState, String revision, List<OfferedDocumentAct> acts) { }
public record OfferedDocumentAct(String act, String to, @Nullable String right, boolean stepUp, boolean finalizes,
                                 Granted granted, @Nullable FormsOutcome reason) { }
public enum Granted { YES, NO, UNKNOWN }

public interface AccessCheck {                          // shaped like IdentityVerifier (library PLAN-15)
    AccessResult check(AccessRequest request);
}
public record AccessRequest(Attestation attestation, String pseudonym, DocumentKey key, String right) { }
public enum AccessResult { GRANTED, DENIED, UNAVAILABLE }
```

`Result` keeps its shape (`Performed(commitId, key, version)`, the refusals with outcome and detail). `Change` is
unchanged; for a verdict it is empty.

**`perform`, step by step** (03D §4):

| # | Where | What | Type |
|---|---|---|---|
| 1 | before the write | find the act by document state and act id in the unit; read its attributes | `ActLookup.find(units, documentState, act)` → `Act`, `ActAttributes` |
| 2 | before the write | the access check with the right; DENIED ends as `ACCESS_DENIED`, UNAVAILABLE as the store's unavailable | `AccessCheck` |
| 3 | before the write | the identity verification, if `stepUp` | `IdentityVerifier` (as today) |
| 4 | before the write | fix the instant and draw the ids | `Instant`, `ActIds.draw` |
| 5 | the store | `StoreWriter.save(…, step)`; for an act without content, the step-only save (05G §3) | `ActStep implements SaveStep` |
| 6 | in the step | build the view; refuse another document state or another revision | `DocumentViews.of(TreeView, …)` → `STALE_STATE`, `CHANGED_SINCE_REVIEW` |
| 7 | in the step | what the step checks today: schema, links, person fields, generated output, the running number | the existing checks of `TransitionStep`, moved |
| 8 | in the step | `runtime.advance(status.instance(), new Event.Act(state, act, params), new Invocation<>(view, now))` | `Step<DocumentEffect>` |
| 9 | in the step | turn the result into edits: the effects, and the new status with the new editors | `SaveStep.Edits`, or `SaveStep.Refusal` |
| 10 | after the save | if `finalizes`: `finalizeVersion(…, expectedCommitId)` with the commit of step 5 | `StoreWriter` (built) |

- **A refusal inside the step is captured**, because `SaveStep.Refusal` carries a store outcome and no text. The step
  keeps the forms outcome and its findings for the caller and starts every attempt with a fresh capture, exactly as
  `TransitionStep` does today.
- **The core's `Refused` maps one to one:** `GUARD_NOT_HELD` with reason `r` becomes `FormsOutcome.valueOf(r)`;
  `UNKNOWN_ACT` and `PARAMETERS` become `TRANSITION_REFUSED` with a detail naming the code; `NO_MIGRATION` becomes a
  new outcome `NO_MIGRATION`. `Unsettled` ends the act as the store's `FAILED`, with the fault logged.
- **Creating a document** is the same path with `runtime.start` in step 8, when the tree holds no status file.
- **The frozen rule** sits in step 6: a view whose instance has ended and whose attempt changes a content path is
  refused with `DOCUMENT_FROZEN`. It needs no knowledge of ONCE or MANY: a MANY unit never ends.
- **The resume of an incomplete finalize** is decided in step 1: the act is not offered by the unit any more, the
  status stands in the state its route leads to, and the version is not complete. `perform` then runs steps 2 and 3
  and step 10 only. `VersionCompleteness.isComplete(…)` is today's rule, with one change: it skips commits whose
  paths are all instance paths (`InstancePaths`).

**`offer`:**

| # | What | Type |
|---|---|---|
| 1 | read the tip of the document's branch; build the view | `TreeView` over the clone; `DocumentViews.of` |
| 2 | `runtime.offer(instance, invocation)` | `Offered.Offer` with one `OfferedAct` per act, or `NoMigration` |
| 3 | per act: read the attributes, ask the access check for the right, join the two | `ActAttributes`, `AccessCheck`, `Granted` |
| 4 | per act: the document state after it | `DocumentStates.after(units, instance, act)` |

- **The join:** the guard's `NotHeld` or a DENIED gives `NO` with the reason; an UNAVAILABLE gives `UNKNOWN`;
  otherwise `YES`. A guard's `Undecided` cannot occur for documents (03D §4) and is mapped to `UNKNOWN` all the same.
- **`DocumentStates.after`** follows the act's one success route. When the route is an exit of a called unit, it
  follows the caller state's route for that exit: `finalize` inside `document.review` exits `finalized`, which the
  type's unit routes to `released`.
- **One access question per distinct right**, not per act: an offer asks for `edit` and `approve` once each.

## 7. Tasks, review records and stage completions

```java
public final class Tasks {                              // each write is one commit of instance files only
    public FormsResult<Task> create(Caller caller, Attestation attestation, DocumentKey key, NewTask task);
    public FormsResult<Task> done  (Caller caller, Attestation attestation, DocumentKey key, String task,
                                    @Nullable String outcome, @Nullable String note);
    public FormsResult<Task> cancel(Caller caller, Attestation attestation, DocumentKey key, String task);
}

public interface TaskFinder   extends Finder<Task, TaskQuery> { }
public interface ReviewFinder extends Finder<ReviewRecord, ReviewQuery> { }

public record TaskQuery(@Nullable DocumentKey document, @Nullable Assignee assignee, @Nullable TaskState state,
                        @Nullable LocalDate dueBefore) { }
public record ReviewQuery(DocumentKey document, @Nullable String revision) { }
```

- **A task write uses the step-only save** and its own small step, `TaskStep`: it re-reads the task at the tip on
  every attempt, checks the transition `open → done | cancelled`, and writes the one file. It never calls the core:
  the three states are fixed in code (03D §6).
- **Rights:** `create` asks the access check for `edit`; `done` for the right of the task's type. `cancel` is the
  creator's, compared by pseudonym.
- **Who may do a role task** is asked of the person directory before the write, not in the step:
  `PersonDirectory.holders(team, role)` today.
- **A verification by another person** is checked in `TaskStep` against `gdr/stages.yaml`: `done.by` must differ from
  the stage's `StageCompletion.by`.
- **The stage operations** keep their entry points. `complete` writes `StageCompletion` to `gdr/stages.yaml`
  instead of the key `completion` in the stage's part, and creates the verification task in the same commit when the
  stage declares `verify`. `reopen` removes the completion and cancels that task. `Stage` gains
  `@Nullable Assignee.Role verify`.
- **The index** gets two contributors beside the existing ones (`IndexContributor<E>`): the document state from the
  status file, and the open tasks as `(id, type, assignee, due)`. `TaskFinder` answers from the index and reads no
  task file per query.

## 8. The definition a client hands over

```java
public final class DocumentDefinition {                 // replaces DocumentTransitions.Definition
    public static FormsResult<DocumentDefinition> of(Kind kind, FormSchema schema, DocumentUnits units,
                                                     StageSet stages, @Nullable DocumentTemplate template);
}

public final class DocumentUnits {
    public static FormsResult<DocumentUnits> of(Collection<Unit> units, String startUnit,
                                                Dialect<DocumentView, DocumentEffect> dialect);
    public List<Finding> findings() { … }               // when the result is not OK
}
```

- **`DocumentUnits.of` verifies** and keeps the `VerifiedUnits` and the `Runtime`. A unit set with a finding gives no
  definition, so `DocumentActs` cannot be built on an unverified unit (WFC-X6).
- **Several root units per document type** are allowed, and one is the start unit: that is the second-unit rule of
  03D §9. A status names its unit, so an open document finds its own.
- **The shipped units** are resources of git-forms: `document.review.cwf` and the default unit. `ShippedUnits.all()`
  parses them once; a client adds them to its own units.
- **`StageSet`** is today's `stages` and `deadlines`, read from their own YAML file (03D §8). The check that every
  state a stage gate or a deadline names exists in the unit runs in `DocumentDefinition.of`.

## 9. Audit Notary

```java
public enum Lifecycle { ONCE, MANY }
public enum Variant {
    ALONE(0), FOUR_EYES(1), SIX_EYES(2);
    public int approvals() { … }
}

public final class DocumentUnitBuilder {                // the document profile as a builder
    public static final int VERSION = 1;                // changes when the profile's graph changes
    public static Unit build(String typeId, Lifecycle lifecycle, Variant variant) { … }
}

public final class DocumentProfile {                    // the document profile as a rule set
    public static final List<Check> CHECKS = …;
}

public interface UnitSource {                           // one per origin of a document type
    FormsResult<Unit> unit(String typeId);
}
```

- **The builder makes a `Unit` value directly** and never writes text. The text of a document category's unit is
  `UnitPrinter.print(DocumentUnitBuilder.build(…), dialect)`, written to the configuration area as a `.cwf` file.
- **The profile check is one comparison.** `DocumentProfile.CHECKS` reads the three values back from a unit (the type
  id, whether `released` is terminal, the argument `approvals`), builds the unit for them, and reports a finding
  when the two differ. So the builder is the only definition of the profile, and the rule set cannot drift from it.
- **Two unit sources.** `ModuleUnits` builds from code and the module setting `review` on every read.
  `CategoryUnits` parses the `.cwf` file of the configuration area and verifies it with `FORMS` plus the profile.
- **The dialect:** `DocumentDialect.FORMS.toBuilder().ruleSet(DocumentProfile.CHECKS).build()`, once at start.
- **`AuditAccessCheck implements AccessCheck`** answers from the rights the application already resolves per
  repository (`read`, `edit`, `approve`). It must answer from memory, as the person directory must: the offer asks
  it outside the locks, but a slow answer still delays every document read.
- **Definitions are swapped, never changed.** A `DocumentDefinition` is immutable. An activation or a changed module
  setting builds a new one and replaces the reference; an act in flight finishes on the definition it started with.
- **The wire mapping** is one function from `OfferedDocumentAct` to the record `DocumentTransition`: the id gets the
  type's prefix and `finalize` becomes `release`; `reason` becomes `workflow.reason.<outcome in kebab case>`.
- **The start-up check** (03D §9) is `OpenDocuments.withoutTarget()`: for every indexed document with a status,
  `runtime.normalise(instance)`, collecting each `NoMigration`.

## 10. Where each requirement lands

| Requirement (02D) | Type |
|---|---|
| WFD-D6, -D9 (units of a type; `.cwf` in the configuration area) | `DocumentUnitBuilder`, `CategoryUnits`, `UnitPrinter` |
| WFD-D8 (migration check before an activation) | `Runtime.normalise` over the open documents; `OpenDocuments` |
| WFD-I1 to -I5 (the instance in Git) | `DocumentStatus`, `StatusCodec`, `InstancePaths`, `Revision` |
| WFD-X5, -X7 (the same act for web and MCP; the state named by the request) | `DocumentActs.perform`, `ActRequest.documentState` |
| WFD-R1 to -R4 (variants, independence, the revision, checkable from the repository) | `Variant`, `ReviewIndependent`, `ReviewEnough`, `Revision`, `DocumentStatus.editors` |
| WFD-R6 (evidence) | `ReviewRecord`, `ReviewFinder`, the trailers of 05G §3 |
| WFD-T1 to -T8 (tasks) | `Task`, `Tasks`, `TaskStep`, `TaskFinder` |
| WFD-V1 (stage verification) | `Stage.verify`, `StageCompletion`, `StagesComplete` |

## 11. Decisions

Decided on 2026-12-22 by the orchestrator under the handle-open rule (threshold 70; the confidence is in brackets):
D2 to D7 as proposed, each after its claim was read again in the library at `782a800`. D1 is decided by the owner. D8 waits for library PLAN-11.

| # | Question | Proposal | State |
|---|---|---|---|
| D1 | How a verdict names the review task it answers (WFD-T8). The sketch of 03D §3 has the parameter `note` only | a second optional parameter `task` on `approve` and `changes`. The alternative, closing every open review task the actor may answer, needs the directory inside the step and makes the action depend on more than the tip | decided by the owner, 2026-12-22: the parameter `task` (03D §3, §5) |
| D2 | Whether a reason key is a `FormsOutcome` value, or a string beside the enum | an enum value: a result of git-forms already carries the enum (`FormsResult.Outcome`), and Audit Notary derives the message key from the name | decided (80) |
| D3 | Whether `DocumentActs` replaces `DocumentTransitions` in one step, or the old class stays as a facade for a time | replace: no other module of the library names the class, and no Java source of Audit Notary names a type of git-forms | decided (88) |
| D4 | The digest of the revision: SHA-256 over paths and blob ids, or the blob ids alone | with the paths: a rename of a content file is then a new revision | decided (85) |
| D5 | Where the ULID generator lives | in git-forms, package-private: the library's sources name ULIDs in comments only and hold no generator. It moves to `git-store` when a second module needs one | decided (78) |
| D6 | Whether the offer asks the access check at all, or leaves the right to the application to join | git-forms asks, as library PLAN-15 deliverable 3 already stages it ("`granted` from the callback"), so that the offer and `perform` cannot disagree; an installation without rights passes no `AccessCheck` and every act is granted | decided (85) |
| D7 | The profile check as "build and compare" | as proposed; the cost is that a finding can only say "is not a unit of the profile", with the first differing line | decided (75) |
| D8 | The name of the reserved directory (`gdr/`) | set with library PLAN-11 (03D §7); `InstancePaths` is the only type that changes | open until library PLAN-11 |
