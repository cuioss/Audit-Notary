# 04C Technical design: the Java types of `workflow-core`

How the specification of 03C becomes Java: the types of each package, the interfaces a client implements, and how a
name in a unit text is bound to a client's code. 02C states what the core must do; 03C what it models.

**Status: a proposal.** Nothing here is built. The parts that only pm's move onto the core settles (03P §3) are marked, and §9
lists the decisions, taken and open. Where this page and 03C disagree, 03C holds.

**Conventions**, from 02C (B4 to B7, WFC-Q4):
- Data is a `record`; a closed choice is a `sealed interface` of records.
- An expected refusal is a value. No method declares a checked exception, and none throws for a bad unit or a bad
  act.
- No reflection: nothing is derived from a record's components or from an annotation at run time.
- Every package is `@NullMarked`.

## 1. From text to a running act

```
 unit text (.cwf) ──parse──► Unit ──verify──► VerifiedUnits ──► Runtime ──advance / offer──► Step, Offer
        ▲                      │                    ▲              ▲
        └──────print───────────┘                    │              │
                                                    │              │
                              Dialect<S, E>: words, clauses, step kinds, atoms, actions, rule sets
                              one value, built by the client and handed to every stage
```

| Stage | Entry point | Returns |
|---|---|---|
| parse | `UnitParser.parse(String resource, String text, Dialect<?, ?> dialect)` | `Parsed`: a `Unit`, or findings |
| print | `UnitPrinter.print(Unit unit, Dialect<?, ?> dialect)` | the text; `print(parse(text)) = text` (WFC-D6) |
| verify | `Verifier.verify(Collection<Unit> units, Dialect<?, ?> dialect)` | `Verification`: `VerifiedUnits`, or findings |
| run | `Runtime.of(VerifiedUnits units, Dialect<S, E> dialect)` | a `Runtime<S, E>` with `start`, `advance`, `offer`, `normalise` (03C §3.3) |
| draw | `Diagrams.mermaid(Unit unit, Dialect<?, ?> dialect, @Nullable String activeState)` | the diagram text |

`VerifiedUnits` has no public constructor: only the verifier makes one, so an unverified unit cannot reach the
runtime (WFC-X6). A finding is `Finding(String rule, Severity severity, String resource, int line, int column,
String message)` (WFC-D4). The rule id is its stable code; `Severity` is `ERROR` or `WARNING`, and only an error
refuses a unit. The wording of `message` is no contract: a caller matches on the rule id.

## 2. The two type parameters

| Parameter | Is | git-forms | pm-workflow |
|---|---|---|---|
| `S` | the subject: the client's read view of one instance. The core passes it through and never reads it (WFC-X2) | the document at the tip, with the actor | the plan's facts and status |
| `E` | the effect: what an action asks the client to do. The core collects effects and returns them | a file to write, or a new editors list (04D §2.2) | `Void`: pm's primitives act themselves |

Parser, printer, verifier and diagram need neither, so they take `Dialect<?, ?>`.

## 3. `model`: the definition and the instance

Records only; the package depends on nothing.

```java
record UnitRef(String id, int version) { }

record Unit(UnitRef ref, int format, String scope, String type, List<Clause> header,
            List<InputDeclaration> inputs, Map<String, String> entries,      // entry name -> state id
            String start, List<State> states, List<Migration> migrations, Location location) { }

record State(String id, StateBody body, List<Clause> clauses, Location location) { }

sealed interface StateBody {
    record Terminal(String outcome, OutcomeClass outcomeClass)                        implements StateBody { }
    record Auto(ActionCall action, List<Route> routes)                                implements StateBody { }
    record Call(String unit, String entry, Map<String, ArgValue> args, List<Route> routes) implements StateBody { }
    record Wait(List<Act> acts)                                                       implements StateBody { }
    record Step(String kind, List<Token> tokens, List<Route> routes)                  implements StateBody { }
}

record Act(String relation, Form form, String id, List<ParameterDeclaration> parameters,
           @Nullable Guard guard, ActionCall action, List<Route> routes, List<Clause> clauses, Location location) { }

sealed interface Guard {
    record And(List<Guard> terms)                      implements Guard { }
    record Or(List<Guard> terms)                       implements Guard { }
    record Not(Guard term)                             implements Guard { }
    record Atom(String id, Map<String, ArgValue> args) implements Guard { }
}

record ActionCall(String id, Map<String, ArgValue> args) { }
record Route(String outcome, String target, List<Clause> clauses) { }       // target: a state id, or an exit
record Migration(String from, String to) { }
record Clause(String keyword, List<Token> tokens, Location location) { }    // opaque to the core (WFC-E2)
record Location(String resource, int line, int column) { }

enum OutcomeClass { SUCCESS, SKIP, FAILURE, INDETERMINATE, UNSETTLED }
enum Form { SUBMIT, NOOP }

sealed interface ArgValue {                       // the three literal types of 03C §3.1
    record EnumValue(String value)       implements ArgValue { }
    record IntValue(int value)           implements ArgValue { }
    record EnumList(List<String> values) implements ArgValue { }
}

record Instance(UnitRef unit, String state, List<Frame> frames) { }
record Frame(UnitRef unit, String entry, String callerState, Map<String, ArgValue> args) { }
```

- **`Step`** is the body of a dialect's step kind. The core keeps its tokens and asks the step kind what they mean
  (§4.4). git-forms has none.
- **`scope` and `type`** are strings, because the words are the dialect's (03C §3.1). The dialect maps a scope word
  to the two traits the core reads.
- **A guarded route** (pm's `guard result.<f>` on a call's routes) has no field here yet: it is P1 (03C §11).

## 4. `spi`: what a client implements

An implementation of any interface below holds no state of its own: it is one instance per dialect, called from
several threads, and everything it works on comes in with the call.

### 4.1 A guard atom

```java
public interface GuardAtom<S> {
    String id();                                    // "review.independent"
    List<ParameterDeclaration> parameters();        // what the unit text may pass; empty for most
    Set<String> reasonKeys();                       // every reason it may refuse with
    Grant evaluate(S subject, Arguments args, Instance instance);
}

public sealed interface Grant {
    record Held()                   implements Grant { }
    record NotHeld(String reason)   implements Grant { }      // one of reasonKeys()
    record Undecided(String detail) implements Grant { }      // no client data in the detail
}
```

### 4.2 An action

```java
public interface Action<S, E> {
    String id();                                    // "review.approve"
    List<ParameterDeclaration> parameters();        // must equal the parameters of every act that uses it
    Map<String, OutcomeClass> outcomes();           // every outcome it can return; each must be routed
    ActionResult<E> run(S subject, Arguments args, Parameters params, Instance instance);
}

public sealed interface ActionResult<E> {
    record Outcome<E>(String name, List<E> effects) implements ActionResult<E> { }
    record Unsettled<E>(String detail)              implements ActionResult<E> { }
}
```

`Arguments` are the values the unit text writes out (of the frame for a called unit, of the call for an action or
atom). `Parameters` are what the actor sent with the act. Both are read by name with a typed accessor
(`intValue("approvals")`, `text("note")`): the verifier has already checked name and type, so a wrong access is a
programming error in the client, not a refusal.

### 4.3 A clause and a check

```java
public interface ClauseSpec {
    String keyword();                               // "with"
    Set<Place> places();                            // HEADER, STATE, ACT, ROUTE, GUARD
    List<Finding> check(Clause clause);             // the dialect checks what the core never reads
}

public interface Check {                            // one rule of a rule set (WFC-V2)
    String rule();                                  // the rule id reported in a finding
    List<Finding> check(Unit unit, UnitLookup units);
}
```

The core's own generic rules are `Check` implementations too (WFC-V1), so a client's rule runs exactly as a generic
one does.

### 4.4 A step kind (pm only; settled by P1)

```java
public interface StepKind<S, E> {
    String keyword();                                              // "job"
    List<Finding> check(StateBody.Step step);                      // its own syntax
    Set<String> outcomes(StateBody.Step step);                     // for the routing rules
    Set<String> awaitedEvents(StateBody.Step step);
    ActionResult<E> enter(StateBody.Step step, S subject, Instance instance);
    ActionResult<E> on(StateBody.Step step, Event event, S subject, Instance instance);
    DiagramShape shape(StateBody.Step step);
}
```

This is the least certain interface of the page. Whether pm's three plan state bodies fit it is what its
move onto the core shows.

### 4.5 The dialect

```java
public final class Dialect<S, E> {
    public static <S, E> Builder<S, E> builder() { … }
    public Builder<S, E> toBuilder() { … }          // composition: a client extends another client's dialect

    public static final class Builder<S, E> {
        Builder<S, E> words(Words words);
        Builder<S, E> clause(ClauseSpec spec);
        Builder<S, E> atom(GuardAtom<? super S> atom);
        Builder<S, E> action(Action<? super S, ? extends E> action);
        Builder<S, E> stepKind(StepKind<? super S, ? extends E> kind);
        Builder<S, E> ruleSet(List<Check> checks);
        Builder<S, E> inputResolver(InputResolver<? super S> resolver);
        Builder<S, E> options(Options options);
        Builder<S, E> replaceAtom(GuardAtom<? super S> atom);                    // by id; for tests
        Builder<S, E> replaceAction(Action<? super S, ? extends E> action);      // by id; for tests
        Built<S, E> build();                        // a Dialect, or findings: a duplicate id, a clash of keywords
    }
}
```

- **The dialect is a value.** It is immutable, holds no static state, and several can exist in one JVM: git-forms'
  dialect, the same one with Audit Notary's rule set added, and the core's neutral test dialect.
- **The core discovers nothing** (WFC-E1). How a client collects the parts it passes to the builder is its own
  business: by hand, through its dependency injection, through a service loader, or from generated code.
- **`Words`** holds the closed vocabularies: scope words with their two traits, unit types, relations, reserved
  words. **`Options`** holds call depth, chain limit, size bounds and the implicit `step_out`.

## 5. Binding: how a name in the text reaches a class

A client models a new concept, for example review, in three steps. No type of the core is extended, and no Java type
is named in the text.

**1. The unit text names ids.** git-forms ships `document.review.cwf` (03D §3, abridged):

```
state asked
    link next approve (note: text?)
        guard predicate:review.independent
      + with right=approve
        do review.approve
        recorded -> asked
```

**2. The client implements each id.**

```java
final class ReviewIndependent implements GuardAtom<DocumentView> {
    public String id() { return "review.independent"; }
    public List<ParameterDeclaration> parameters() { return List.of(); }
    public Set<String> reasonKeys() { return Set.of("SAME_PERSON"); }

    public Grant evaluate(DocumentView document, Arguments args, Instance instance) {
        return document.editors().contains(document.actor()) || document.hasVerdictOnRevisionBy(document.actor())
                ? new Grant.NotHeld("SAME_PERSON")
                : new Grant.Held();
    }
}

final class ReviewApprove implements Action<DocumentView, DocumentEffect> {
    public String id() { return "review.approve"; }
    public List<ParameterDeclaration> parameters() { return List.of(ParameterDeclaration.optionalText("note")); }
    public Map<String, OutcomeClass> outcomes() { return Map.of("recorded", OutcomeClass.SUCCESS); }

    public ActionResult<DocumentEffect> run(DocumentView document, Arguments args, Parameters params, Instance instance) {
        return new ActionResult.Outcome<>("recorded", List.of(ReviewRecords.approve(document, params.text("note"))));
    }
}
```

**3. The client puts them into its dialect.**

```java
Dialect<DocumentView, DocumentEffect> forms = Dialect.<DocumentView, DocumentEffect>builder()   // the full design: 04D
        .words(DocumentWords.INSTANCE)
        .clause(new WithClause())                                    // right, step-up, finalize
        .atom(new ReviewIndependent()).atom(new ReviewEnough())
        .atom(new MandatoryComplete()).atom(new StagesComplete())
        .action(new ReviewApprove()).action(new ReviewChanges())
        .action(new DocSave()).action(new DocSubmit()).action(new DocFinalize()).action(new DocWithdraw())
        .ruleSet(DocumentRules.CHECKS)
        .options(DocumentOptions.INSTANCE)
        .build().orElseThrow();                                      // at start-up: a defect of the client's code

// Audit Notary adds the document profile and writes no dialect of its own (WFC-E3)
Dialect<DocumentView, DocumentEffect> audit = forms.toBuilder().ruleSet(DocumentProfile.CHECKS).build().orElseThrow();
```

**What is checked, and when:**

| When | Check | Result on failure |
|---|---|---|
| `build()` | no two atoms, actions, step kinds or clause keywords share an id | findings; no dialect |
| verify (the generic rule "binding") | every `predicate:<id>` and every `do <id>` of a unit resolves in the dialect | a finding with rule, resource, line, column |
| verify | the arguments an atom or action call writes out fit its `parameters()`; an act's parameters equal its action's | a finding |
| verify (the generic rule "outcomes") | every outcome of `outcomes()` is routed exactly once | a finding |
| `advance` | the parameters the actor sent fit the act's declaration | `Refused(PARAMETERS)` |
| `advance` | a reason returned by an atom is one of its `reasonKeys()`; an outcome returned by an action is one of its `outcomes()` | a fault of the client's code: logged, and the step is `Unsettled` |

So a unit that names an id the dialect lacks is refused when it is loaded, never when an act runs.

## 6. `runtime`: the results

```java
public interface Runtime<S, E> {
    Step<E>  start    (UnitRef unit, String entry, Map<String, ArgValue> args, Invocation<S> invocation);
    Step<E>  advance  (Instance instance, Event event, Invocation<S> invocation);
    Offered  offer    (Instance instance, Invocation<S> invocation);
    Migrated normalise(Instance instance);
}

record Invocation<S>(S subject, Instant now) { }

sealed interface Event permits Event.Act, Event.OfStepKind {
    record Act(String state, String act, Map<String, ParamValue> params) implements Event { }
    record OfStepKind(String kind, String name, Map<String, ParamValue> data) implements Event { }
}

sealed interface Offered {
    record Offer(Instance instance, List<OfferedAct> acts) implements Offered { }
    record NoMigration(Refusal refusal)                    implements Offered { }
}
record OfferedAct(Act act, Grant grant) { }          // the act with its clauses; the client reads its own clauses

record Refusal(Code code, @Nullable String reason, String detail) {
    enum Code { STALE_STATE, UNKNOWN_ACT, PARAMETERS, GUARD_NOT_HELD, GUARD_UNDECIDED, NO_MIGRATION }
}
```

`Step<E>` is as in 03C §3.3. `Migrated` mirrors `Offered`: an `Instance`, or `NoMigration`.

## 7. `dsl`, `verify`, `diagram`, `describe`

- **`dsl`** exports `UnitParser`, `UnitPrinter`, `Parsed` and `Token`. The lexer is internal.
- **`verify`** exports `Verifier`, `Verification`, `VerifiedUnits`, `Finding` and `UnitLookup`. The generic checks
  are internal classes, one per rule id.
- **`diagram`** exports `Diagrams` (Mermaid and terminal text) and the neutral layout graph. A step kind contributes
  its shape through `StepKind.shape`.
- **`describe`** exports three entry points and their records, for a user interface (WFC-L2 to -L4):

```java
public final class Structures  { public static Structure of(Unit unit, UnitLookup units) { … } }
public final class Catalogues  { public static Catalogue of(Dialect<?, ?> dialect, VerifiedUnits units,
                                                            String version) { … } }
public final class Validations { public static Validation of(String resource, String text, Dialect<?, ?> dialect,
                                                              UnitLookup units) { … } }

record Structure(UnitRef unit, String type, String scope, List<Entry> entries, List<String> exits,
                 List<StateView> states) { }
record StateView(String id, String kind, int line, int lastLine, List<ActView> acts, @Nullable String action,
                 @Nullable CallView call, List<RouteView> routes) { }
record RouteView(String outcome, @Nullable OutcomeClass outcomeClass, Target target, int line) { }
sealed interface Target {
    record ToState(String state) implements Target { }
    record ToExit(String exit)   implements Target { }
}

record Catalogue(String version, String digest, List<Group> groups, List<FrontmatterField> frontmatter) { }
record Block(String kind, String id, List<ParameterDeclaration> parameters, Map<String, OutcomeClass> outcomes,
             List<String> usedIn, String template, List<Variant> variants) { }

record Validation(boolean valid, List<Stage> stages, List<Finding> findings, @Nullable Structure structure,
                  String digest) { }
```

  - `Structures` is pm's `WorkflowStructure`, which already holds each state's first line and its transitions with a
    state or an exit as target.
  - `Catalogues` derives a block for every keyword of the grammar and for every clause, atom, action, relation and
    callable unit of the dialect, with the template that inserts it. What it cannot derive a dialect adds:
    `Dialect.Builder.blocks(BlockSource)` (pm: its roles and declarable parameters). A block has no text: its
    summary is a message key of the client.
  - `Validations` runs parse and verify and reports them as two stages. A client that checks more (pm: its
    invariants, the composition against a project) appends its own stages to the record.
  - No record is written as JSON here. Each client's server does that, and 04U §2 is the same contract as types of
    the browser.

## 8. Where each requirement lands

| Requirement (02C) | Type |
|---|---|
| WFC-D1 to -D4, -D6, -D7 | `UnitParser`, `UnitPrinter`, `Finding`, `Verifier` |
| WFC-D5 | `Migration`, `Runtime.normalise` |
| WFC-I1, -I2 | `Instance`, `Frame`; no codec type exists |
| WFC-X1, -X2 | `Runtime`, `Invocation` |
| WFC-X3, -X4 | `Grant`, `Offered`, `OfferedAct` |
| WFC-X5 | `Event.Act.state`, `Refusal.Code.STALE_STATE` |
| WFC-X6 | `VerifiedUnits` |
| WFC-X7 | `ActionResult.Unsettled`, `Step.Unsettled` |
| WFC-V1, -V2 | `Check` |
| WFC-E1 to -E3 | `Dialect`, `Dialect.Builder`, `ClauseSpec`, `Clause` |
| WFC-E4 | `GuardAtom`, `Action`: the core's own contracts, which pm adapts its `Primitive` to |
| WFC-L1 | `Diagrams` |
| WFC-L2 to -L4 | `Structures`, `Catalogues`, `Validations` and their records |

## 9. Decisions

Decided on 2026-12-22 by the orchestrator under the handle-open rule (threshold 70; the confidence is in brackets):
T1, T2, T6 and T7 as proposed. T3 to T5 are settled while pm-workflow moves onto the core.

| # | Question | Proposal | State |
|---|---|---|---|
| T1 | Typed arguments: by-name accessors on `Arguments` and `Parameters`, or a declared record per action | by-name accessors now. A record needs either reflection (B7) or generated code; an annotation processor can add it later without changing the interfaces | decided (82) |
| T2 | A duplicate id in a dialect: a finding from `build()`, or an exception | a finding (B6), although it is a defect of the client's code and not of a unit | decided (85) |
| T3 | The shape of `StepKind` | settled while pm moves onto the core (P1) | open |
| T4 | A guarded route on a call | settled while pm moves onto the core (P1); it needs a field on `Route` or a clause the core reads | open |
| T5 | One opaque client value on `Frame` | only if pm's adapter shows that data kept beside the frames is awkward (P3) | open |
| T6 | Namespacing of ids, so that two clients' parts cannot clash in a composed dialect | a dotted prefix by convention (`doc.`, `review.`); the duplicate check of `build()` enforces it | decided (90) |
| T7 | Whether a returned reason or outcome outside the declared set is `Unsettled` or a thrown fault | `Unsettled`, with the fault logged: the store's step must not fail on a client defect | decided (80) |
