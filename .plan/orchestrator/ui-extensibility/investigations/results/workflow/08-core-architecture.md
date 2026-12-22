# 08 Architecture of `workflow-core`

What the new module models, what it never models, and where its boundary to each client runs. Where it lives and how
it is released is 04. What each client changes is 05 to 07.

## 1. The one rule

> **The core interprets a graph. It gives meaning to nothing else.**
>
> It knows units, states, acts, guards, calls, outcomes and migrations. Everything a client means by them (a plan
> phase, a job, a document, a right, a review, a file to write) passes through the core as a value the core carries
> and never reads.

Three tests decide whether something belongs in the core:

| Test | Belongs in the core when |
|---|---|
| **Two clients** | pm and git-forms both need it, with the same meaning |
| **Graph only** | it can be stated in terms of states, routes and calls, without a client noun |
| **No world** | it needs no clock of its own, no id source, no storage, no network, no logging of client data |

What fails a test is a client's, and reaches the core through the dialect (§4) or not at all.

## 2. Context

```
                         ┌────────────────────────────────────────────────────────────┐
                         │ workflow-core                                               │
                         │ model · dsl · verify · runtime · diagram · spi (the dialect)│
                         │ depends on: JDK, jspecify, cui-java-tools (CuiLogger)       │
                         └──────▲─────────────────────────▲───────────────────▲───────┘
                                │                         │                   │ printer, diagram,
                 ┌──────────────┴───────────┐   ┌─────────┴──────────────┐    │ a rule set
                 │ pm-workflow              │   │ git-forms              │    │
                 │ the plan dialect; an     │   │ the document dialect;  │    │
                 │ adapter to pm-core's SPI │   │ document.review; status│    │
                 │ and to WorkflowStatus    │   │ reviews, tasks in Git  │    │
                 └──────────────▲───────────┘   └─────────▲──────────────┘    │
                                │                         │                   │
                 pm-core, pm-runtime, pm-provider-*       │   ┌───────────────┴──────────────┐
                 do NOT depend on the core                └───┤ Audit Notary (service package)│
                 git-core, git-store do NOT either            │ the document profile, units, │
                                                              │ rights, REST, MCP, web app   │
                                                              └──────────────────────────────┘
```

**Boundary rules.** Each is checkable by a build rule (§10).

| # | Rule | Why |
|---|---|---|
| B1 | The core depends on no client and on no Git, YAML, JSON, CDI or Quarkus library | WF-L4; pm's enforcer bans JGit for pm-workflow, so the core must not carry it transitively |
| B2 | **One module per repository uses the core.** `pm-workflow` and `git-forms` adapt it with a dialect. Audit Notary's `audit-notary` (package `service`) uses its printer, its diagram and its check contract, and git-forms' dialect. No foundation module of a client depends on it | pm: "dependencies flow toward `pm-core`", "no provider module depends on `pm-workflow`", `pm-runtime` never (`plan-marshall-documentation/doc/specification/module-structure.adoc:665-669`). Library: "the store must not know the forms" (the library's `doc/concepts/module-structure.adoc:20`) |
| B3 | The core defines its own minimal contracts. A client's existing contract is adapted, not moved | pm's `Primitive` carries plan concepts in its signature (`producedArtifacts`, `waivableGates`, `enqueuesJob`, `cycleMeasure`); moving it would move them |
| B4 | The core holds no state between calls and performs no effect. It returns values | WF-X1: an act is re-run on every attempt |
| B5 | The core draws no time and no id. What it needs comes in with the call | the same |
| B6 | An expected refusal is a value with a closed outcome and a detail, never an exception | library GDR-GEN-3 and the rules of 2026-12-07; pm's engine throws today (`WorkflowEngine.java:617-620`, `:1115-1128`, `:643`) |
| B7 | The core uses no reflection | the clients' native images; nothing to register |
| B8 | No client noun occurs in the core's code or in its public names | the library's `DomainTermAbsenceTest` pattern, extended (§10) |

Under B3, `Primitive`, `OutcomeClass`, `AwaitedEvent`, `PrimitiveRegistry`, `CommandSettlement`,
`WorkflowExecutionContext`, `CommandId` and `CorrelationId` **stay in pm-core**. pm-core, the providers' four
primitives and `status.json` are untouched by the extraction, and the only module of pm that changes is pm-workflow.

## 3. What the core models

### 3.1 The definition

| Concept | The core models | The core does not model |
|---|---|---|
| **Unit** | id, version, format version; entries and exits; declared inputs of the three literal types (enum, int, enum list) and whether required; start state; states; migrations | what a unit is *for*: pm's six unit types, the origin (default, machine, project), the author, the icon; pm's four slot-bound input types (`text`, `commit_message`, `path`, `list<path>`) and its `slot` declarations, which are dialect words read by the input resolver |
| **Scope** | two traits of a unit: whether it must, may or must not have a terminal, and whether it is callable | the words `plan`, `epic`, `workspace`, `machine`, `entity`, `subworkflow`, `document`: each is a dialect word mapped to the two traits |
| **State** | an id and exactly one body: terminal (outcome, outcome class), auto (action, routes), call (unit, entry, arguments, routes), wait (acts), or a step of a dialect's step kind (§4) | jobs, model calls, questions |
| **Act** | relation, form (`submit` or `noop`), id, typed parameters (text, int, enum, list; optional or required), guard, action, routes | step-up, right, finalize: clauses a dialect adds (§4); pm's parameter type `schema[…]` and its entity placeholder `id:<entity>`: dialect words |
| **Guard** | a tree of `and`, `or`, `not` over atoms; the result held, not held (reason key), undecided (detail). Under `and`, the first not-held atom gives the reason | any atom; `in_worktree`, `has_open_findings`, `all_tasks_completed` become pm's atoms |
| **Route** | outcome → state; every outcome of an action is routed exactly once | step completion (`completes … as …`). **Not allocated yet:** pm's call sites may route one outcome twice, under `guard result.<f>` and `guard not result.<f>` (`01-grammar.adoc:220-225`). That guard changes routing, so it cannot be a clause the core never reads (P1) |
| **Outcome class** | success, skip, failure, indeterminate, unsettled | `stepped_out` and the implicit operator act `step_out`: a dialect option |
| **Call** | callee, entry, written-out arguments; a stack of frames; a terminal pops one frame and routes by the callee's exit | how an unbound input is found (pm: slot, configuration key, default): an input resolver of the dialect |
| **Migration** | `migrate <old> -> <new>`; the static check against a baseline of state names (pm Rule 5, which pm applies to its default units only); **applying it to a status** | where the baseline comes from: an argument |

### 3.2 The instance

```
 Instance
   unit     UnitRef(id, version)        the outermost unit            ← new: pm's status has no unit id of its own
                                                                        and only the plan's instanceVersion
   state    the current state: of the innermost called unit, or of the outermost unit when no frame is open
   frames   [ Frame(unit: UnitRef, entry, callerState, args) … ]      innermost last, at most the dialect's depth
```

- **That is all of it.** No timestamps, no ids, no slots, no pending condition, no phase. A client embeds the
  `Instance` in its own status record and writes it in its own format: pm in `status.json` through its codec,
  git-forms in a YAML file. The core has no codec and no extension point for the status.
- **What a client records per frame beyond this** (pm: `commandId`, `correlationId`, `pushedAt`, `argSources`) it
  keeps beside the frames, aligned by depth. If the proof of cut (05 §3) shows this to be awkward, `Frame` gains one
  opaque client value; it gains nothing typed.
- **The outermost unit's state** is a function of the instance: the caller state of the first frame, else `state`.

### 3.3 The runtime

```java
// S: the client's read view of one instance (pm: the plan's facts; git-forms: the document at the tip, with the actor)
// E: the client's effect value (pm: none, its primitives act themselves; git-forms: files to write)

Step<E>  start    (UnitRef unit, String entry, Map<String, ArgValue> args, Invocation<S> invocation);
Step<E>  advance  (Instance instance, Event event,                         Invocation<S> invocation);
Offered  offer    (Instance instance,                                      Invocation<S> invocation);
Migrated normalise(Instance instance);

// Offered: an Offer, or the refusal NO_MIGRATION.  Migrated: an Instance, or the refusal NO_MIGRATION.

record Invocation<S>(S subject, Instant now) { }

sealed interface Step<E> {
    record Resting<E>(Instance instance, List<E> effects)                 implements Step<E> { }
    record Ended<E>  (Instance instance, String outcome, List<E> effects) implements Step<E> { }
    record Refused<E>(Refusal refusal)                                    implements Step<E> { }  // nothing changed
    record Unsettled<E>(String detail)                                    implements Step<E> { }  // nothing changed
}
```

```
 advance(instance, event, invocation)

   normalise ──► event fits the ──► guard held? ──► run the action ──► route the outcome
      │          resting state?        │                 │                    │
      │ no target      │ no            │ no, cannot tell │ no outcome         ▼
      ▼                ▼               ▼                 ▼             chain through auto, call and
   Refused          Refused         Refused           Unsettled        terminal-return states
   NO_MIGRATION     STALE_STATE     GUARD_NOT_HELD    (nothing            │               │
                    UNKNOWN_ACT     GUARD_UNDECIDED    changed)           ▼               ▼
                    PARAMETERS                                         Resting         Ended
                                                                       (awaits an      (a terminal with
                                                                        event)          no frame left)
```

| Function | Does |
|---|---|
| `start` | binds the arguments, enters the entry state, chains to the first resting state |
| `advance` | normalises; checks that the event fits the resting state (WF-X7); for an act re-evaluates the guard; runs the action; routes the outcome; chains through auto, call and terminal-return states to the next resting state or the end, within the dialect's chain limit |
| `offer` | normalises; evaluates the guard of every act of the resting state and returns each with its grant, its reason and the act itself, clauses included. It changes nothing, and its only refusal is `NO_MIGRATION` |
| `normalise` | applies the migrations of the current units to `state` and to every frame, and re-reads literal arguments from their call sites (03 §9). A state without a target is the refusal `NO_MIGRATION`. Pure; `advance` and `offer` call it first |

- **Events.** The core defines one: `Act(state, act, params)`. Every other event belongs to a step kind (§4).
- **Refusals** are a closed list: `STALE_STATE`, `UNKNOWN_ACT`, `PARAMETERS`, `GUARD_NOT_HELD` (with the reason key),
  `GUARD_UNDECIDED`, `NO_MIGRATION`, each with a detail that holds no client data.
- **`Unsettled`** is the one generic form of "the action could not produce an outcome". pm maps it to its pending
  conditions; git-forms maps it to an unavailable result. The core has no condition overlay: pm's `pendingCondition`,
  which blocks every advance until cleared, stays pm's and is checked by pm before it calls the core.
- **Purity is possible, not imposed.** The core calls nothing but the dialect's actions, atoms and step kinds. Whether
  an action acts on the world is the client's choice: pm's do, git-forms' do not, and return effects instead.
- **Determinism.** With pure actions, `advance` is a function of its three arguments. The clock value is in the
  invocation; ids are a client's business.
- **Only verified units run.** The runtime is built from the result of the verifier, a set of verified units, and
  from a dialect. An unverified unit cannot be handed to it.

### 3.4 Verification

One verifier, a list of checks, each a small class with one rule id; pm's is one class behind one entry point today
(05 §3). The generic checks are the graph-only parts of pm's rules:

| pm rule | Generic part: in the core | Plan part: pm's rule set |
|---|---|---|
| 1 binding | action and atom ids resolve; an act's parameters equal the action's declared ones; inputs are declared | entity kinds, role names, question classes, configuration keys, fact kinds, job-starting outcomes |
| 2 outcomes | every outcome routed exactly once | model-job and question outcomes, the default `lost` route |
| 3 graph | unique ids, targets exist, reachability, an exit path where the scope's terminal trait demands one, entries and exits reached | abort terminals, reserved targets, the machine resting state, the `scope workspace` path back to the start state, reachability under every `depends_on_config` combination |
| 5 migration | all of it | — |
| 6 calls | entry exists, arguments fit the inputs, exit contract routed | phase fallbacks, remediation, landing variants, the unit-type table |
| 7 call graph | acyclic, depth within the limit | — |
| 9 | every outcome and terminal declares an outcome class | step completion, the admission of cycle measures |
| 11 cycles | a cycle of chained states is bounded; a cycle through resting states awaits an event | the measures and events of jobs and tasks |
| 12 relation and form | a parameterised act has the submit form | `escalate`, `consult`, `abort` |
| 4, 8, 10, 13, 14, the compiled invariants | — | all of it |

A client's **rule set** is a list of further checks with their own rule ids, run in the same pass and reported in the
same shape (rule, resource, line, column, message).

### 3.5 Text and diagram

| | The core has | Stays with the client |
|---|---|---|
| `dsl` | lexer, parser, printer (a round trip), refusals with rule, resource, line, column | the frontmatter's keys and their checks; pm's instance header line; pm's `unit-limits.properties` |
| `diagram` | Mermaid and terminal renderings of a unit, with an optional active state; a neutral layout graph | pm's plan-instance forms (`PlanInstance`), the grouping by phase, the State Catalogue's AsciiDoc columns, the layout as JSON (Jackson) |

## 4. The dialect: the one extension surface

A client hands the core one object, its **dialect**. Parser, printer, verifier, runtime and diagram all take it. There
is no second way in: no static registry, no service loader, no annotation.

| Part of a dialect | Is | pm's | git-forms' |
|---|---|---|---|
| **Words** | the closed vocabularies of the grammar | scopes, six unit types, nine link relations, the frontmatter keys, reserved words, the slot-bound input types, `schema[…]`, `id:<entity>` | scope `document` (terminal optional, not callable) and a callable scope for `document.review`; type `document`; the relation `next` |
| **Clauses** | extra keywords at five places (header, state, act, route, guard). The core parses a clause into `Clause(keyword, tokens, location)`, lets the dialect check it, keeps it in the model, prints it back, and never reads it | `declare`, `decide`, `instance`, `result`, `derived_from`; `skill`, `facts`, `fills`; `completes … as`; `depends_on_config` | on an act: `with right=…`, `with step-up`, `with finalize` |
| **Step kinds** | a state body of the client's: its keyword, how it parses and prints, the events it awaits, what entering it does, how an event becomes an outcome, its outcome set for the verifier, its shape in a diagram | `job`, `job llm`, `composite_job`, `question` with the events job settled, tasks settled, question resolved, time elapsed | none |
| **Guard atoms** | id, an optional keyword alias, the reason keys it may give, `evaluate(subject, args, instance)` | `in_worktree`, `has_open_findings`, `all_tasks_completed`, its predicates | `doc.*`, `review.*` (03 §4) |
| **Actions** | id, the declared parameters, the outcomes with their classes, `run(subject, args, params, instance) → outcome, effects`, or unsettled | an adapter over each registered pm `Primitive` | `doc.save`, `doc.submit`, `doc.finalize`, `doc.withdraw`, `review.approve`, `review.changes` |
| **Rule sets** | further checks | plan rules and compiled invariants | its own; Audit Notary adds the document profile |
| **Input resolver** | finds an input no call binds | slot, configuration fallback, default | none: every argument is written out |
| **Options** | call depth, chain limit, size bounds, the implicit `step_out` | 5, 1,000, `unit-limits`, on | depth 1, a chain limit of a few states, its own size bounds, off |

**Why clauses and not typed attributes.** pm's grammar carries plan words at every level, and git-forms needs three
of its own on an act. One opaque mechanism serves both, keeps the round trip, and gives the core no noun to learn.
`offer` returns the act with its clauses, so git-forms reads `right`, `step-up` and `finalize` from what it wrote.

**A dialect is composable.** git-forms exposes its dialect with a way to add rule sets, and Audit Notary adds the
document profile to it. Audit Notary writes no dialect of its own.

## 5. What each client supplies

| | pm-workflow | git-forms | Audit Notary |
|---|---|---|---|
| Subject `S` | the plan's facts and status | the document at the tip: content revision, status (with the editors), review records, tasks, stage completions, the actor | — (uses git-forms) |
| Effect `E` | none | the files to write | — |
| Persistence | `status.json` through pm-core's codec; an adapter between `Instance` and `WorkflowStatus` | `gdr/status.yaml` through its YAML reader and writer | — |
| Clock and ids | `WorkflowClock`, its `RandomGenerator`, in the adapter | the act's instant, fixed before the first attempt | — |
| Unit source | its loaders (default, machine, project) | the document type's unit, handed in by the application; its own `document.review` | builds each type's unit (03 §3) |
| Around the core | budgets, remediation, model waits, the pending condition, pause, phase, history, metrics | access check, identity verification, the store's save and finalize, stages, deadlines, tasks | rights, REST, MCP, wire ids, catalogue texts |

## 6. What is deliberately not in the core

| Not modelled | Whose it is | The trigger that would change it |
|---|---|---|
| Persistence, a status format, a codec | each client | — (B1, B4) |
| Timers, deadlines, anything that fires by time | pm (a step kind's event); git-forms (computed) | two clients needing the same timed state |
| Actors, rights, step-up, identity | the application, through git-forms | — |
| Reviews, tasks, stages, parallel regions | git-forms | a second client with stages |
| Jobs, models, questions, phases, budgets, remediation | pm | — |
| Ids, correlation, settlements, history, metrics | pm | — |
| The wire: offered acts as JSON, hypermedia, message keys | each application | — |
| An `actor` field | part of the subject, because the core never reads it | a generic rule that needs the actor |
| A pending-condition overlay | pm | a second client that must block an instance |

## 7. Packages

```
 de.cuioss.workflow
   .model      the definition and the instance: records only          ◄── depends on nothing
   .spi        the dialect and its parts                              ◄── model
   .dsl        lexer, parser, printer, refusals                       ◄── model, spi
   .verify     checks, the verifier, verified units                   ◄── model, spi
   .runtime    start, advance, offer, normalise; Step, Offer, Refusal ◄── model, spi, verify
   .diagram    renderings                                             ◄── model, spi
```

- **The arrows are the only allowed ones**, and they are acyclic. pm has four package cycles today (05 §3).
- **`runtime` depends on `verify` in one direction**, for the verified-units type alone.
- **Exported:** every package above. **Internal** sub-packages hold the lexer, the checks and the renderers.
- **One artifact.** With B2 and B3 no provider and no foundation module sees the core, so a separate SPI artifact has
  no reader. The conformance kit (§10) is its test jar, not a second module.

## 8. Fit, client by client

| Client | Its own rule | How the core fits it |
|---|---|---|
| pm-mcp-core | pm-workflow depends on pm-core and on no JGit, Quarkus, CDI, MCP or provider module (root `pom.xml:228-306`) | the core brings JDK, jspecify and cui-java-tools only; cui-java-tools already arrives through pm-core |
| pm-mcp-core | providers never see engine internals (`plan-marshall-documentation`, `module-structure.adoc:668`) | B3: providers keep pm-core's SPI and never see the core |
| pm-mcp-core | every unit and `status.json` unchanged (05 §2) | the plan dialect reproduces today's grammar; the adapter reproduces today's status |
| git-document-repository | results, no raw exceptions, `CuiLogger`, `@NullMarked`, records, no domain term in a foundation module | B6, B8; the core logs faults only and never a subject, an argument or a parameter value (GDR-NFR-3) |
| git-document-repository | the store's step runs under locks, in memory, in milliseconds | B4, B5; with git-forms' pure actions an `advance` is a computation |
| git-document-repository | the library finalizes, it never releases (GDR-GEN-6) | B8: the core has neither word |
| Audit Notary | no class outside `service` depends on a library package (`architecture-and-modules.adoc:221`) | the document profile and the unit builder live in `service`; the `categories` module stays resources only |
| Audit Notary | a native image | B7: no reflection, so nothing to register for the core |

## 9. The donor: what comes from pm, what is new, what must be untangled

**"Extracted from pm-workflow" means: pm's code is the donor, and the cut is a redesign of its seams.** The five
packages hold 26,031 lines, but they are not generic as they stand:

| Finding in pm at `c7ae01734` | Consequence |
|---|---|
| `ast` holds plan types (`Phase`, `InstanceHeader`, `DecisionDeclaration`, `ValueDeclaration`, `StepCompletion`, `UnitType`, `UnitOrigin`, `WorkflowScope`, the three plan state bodies `JobStep`, `ModelJob` and `QuestionWait` of `StateBehavior`, three guard keywords) | they become dialect words, clauses and step kinds |
| `StateBehavior` is matched across the module (05 §3) | the step-kind seam has to cover parser, printer, verifier graph, runtime, diagram and loaders |
| seven of the validator's rules mix generic and plan checks (§3.4) | it is split into checks before anything moves |
| `WorkflowEngine` interleaves interpreter, pause, phase derivation, plan composition, metrics and slots | the interpreter is separated first |
| no link guard is evaluated at run time; an act carries no actor; `NotHeld` has no reason | `offer`, the re-check in `advance` and the reason are new for every client |
| the status has no unit id of its own and no unit version; no migration is applied at run time | new |
| each advance draws ids and timestamps | they move to pm's adapter (B5) |
| Jackson in `EngineStep`, `DiagramFormWriter`, `InstanceHeaderReader` | those three stay in pm or lose their JSON |
| `PrimitiveRegistry` reads record components by reflection, and so do the validator and the parser for the generic parts of Rules 1 and 2 (05 §3) | the registry stays in pm; the core's actions declare their parameters and outcomes (B7) |
| about 34,000 lines of tests on plan fixtures; pm-core's test generators | the core gets its own neutral test dialect and a conformance kit (§10); pm keeps its fixtures |
| the specification (`doc/specification/workflow-dsl/`, 2,528 lines), the developer guides and the package ADRs | they split along the same line |

**Comes over largely as it is:** the lexer and parser core, the printer, the graph (`UnitGraph`), the call stack, the
three-valued guard evaluation, the fuzzer, the Mermaid and terminal renderers, the layout graph.

## 10. How the boundary is kept

| Check | Where | Catches |
|---|---|---|
| The dependency list is closed: JDK, jspecify, cui-java-tools; lombok provided | the core's build (enforcer) | B1 |
| Package arrows of §7; no cycle | ArchUnit in the core | §7 |
| No `java.lang.reflect`, no `Instant.now()`, no `Random`, no `System` clock, no static mutable field | ArchUnit in the core | B4, B5, B7 |
| No client noun in a type, method or constant name: plan, phase, job, model, role, question, task, review, document, release, finalize, git, right, step-up. Package names are not checked, so `.model` (§7) stands | a term-absence test in the core | B8 |
| Round trip: `print(parse(text)) = text` for every fixture, with a neutral test dialect that uses every extension point | the core's tests | §4 |
| `advance` twice with equal arguments gives equal results; `offer` and `normalise` never change their input | property tests in the core | B4 |
| A **conformance kit**: a test jar with which a client runs its own units through parser, printer, verifier and runtime | published by the core; used by pm-workflow and git-forms | a core release that breaks a client's dialect |
| pm's 18 fixture units and golden diagrams: byte-identical through the plan dialect; `status.json` byte-identical through the adapter | pm-workflow | 05 §2 |
| Only `pm-workflow`, `git-forms` and `audit-notary` name the core in a POM | each repository's enforcer | B2 |

## 11. Proof obligations and decisions

The architecture rests on four things that only code can show. They are the content of the proof of cut (05 §3), which
runs inside pm-mcp-core before any module is created.

| # | To be shown | If it fails |
|---|---|---|
| P1 | pm's three plan state bodies and its plan clauses run as step kinds and clauses, with every fixture unit unchanged. This includes a home for the result guard on a call's routes (§3.1) | the step-kind contract grows, or the core models a guarded route; if it has to know jobs, the extraction is reconsidered (Q18) |
| P2 | the validator splits into checks without changing one verdict over the 113 refused and 9 passing fixtures | the mixed rules stay in pm and the core starts with fewer generic checks |
| P3 | the adapter keeps `status.json` byte-identical with per-frame data beside the frames | `Frame` gains one opaque client value (§3.2) |
| P4 | the interpreter runs with ids, clock, metrics and history outside it | the invocation grows; it never gains a port that acts |

| # | Decision | Decided (owner, 2026-12-22) |
|---|---|---|
| A1 | B3: pm-core keeps its SPI and status, and pm-workflow adapts. The alternative moves the SPI types and the status's core part into the core; pm-core, the providers and the status codec then depend on it | accepted: pm-workflow adapts. One changed module in pm instead of four, and no plan concept in the core |
| A2 | One extension surface with opaque clauses (§4), which generalises pm's grammar without changing one pm unit | accepted |
| A3 | The core gets `offer`, guard reasons, the re-check, unit and version in the status, and migration at run time: new behaviour that pm receives but need not use | accepted; pm's hypermedia may adopt `offer` when it starts rendering operator links |
| A4 | Home, licence and artifact flow: no decision of its own, listed for completeness | Q2 and Q14: a repository of its own, Apache-2.0 on Maven Central (04) |
