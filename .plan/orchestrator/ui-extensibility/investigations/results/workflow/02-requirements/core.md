# 02C Requirements: `workflow-core`

What the new module must do and must never do, whoever uses it. "Must" throughout. This page says *what*; the
contracts and packages are in 03C, the Java types in 04C, and the home, licence and release order in 05C.

The core has two adapting clients, and each has its own requirements page: documents (02D: git-forms and Audit
Notary) and pm-workflow (02P). A requirement is here only when it holds for both.

**Sources:**
- **owner**: the owner's decisions of 2026-12-21 and 2026-12-22 (README).
- **pm**: pm-workflow as built, the donor of the code (03C §9).
- **GDR-…**: a rule of the library that the core has to satisfy to be used by git-forms.
- **new**: introduced here.

**Needed by** names the client whose requirement rests on the row: **D** (02D), **P** (02P), or both.

```
                 02C  workflow-core
                 definition · instance · runtime · verification · extension · boundary
                    ▲                                   ▲
        uses, and adds its dialect            uses, and adds its dialect
                    │                                   │
     02D  documents (git-forms, Audit Notary)   02P  pm-workflow
     review, tasks, the instance in Git         every unit and status.json unchanged
```

## 1. Definition

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFC-D1 | Every workflow is defined in one text format, read by one parser and checked by the generic rules plus the client's rule sets. | owner | D, P |
| WFC-D2 | A definition is a unit: states, acts, guards, actions. It may call other units through declared entries and exits. | owner, pm | D, P |
| WFC-D3 | A called unit takes written-out arguments. An undeclared argument, a wrong type and a missing required argument are refused at load. | pm Rule 6 | D, P |
| WFC-D4 | A refused definition names the rule, the resource, the line and the column. | pm `dsl`, `verify` | D, P |
| WFC-D5 | A definition carries a version. A changed definition declares how instances in removed states move (`migrate <old> -> <new>`), and the runtime applies it. | pm (syntax and static check); the runtime part is new | D |
| WFC-D6 | The printer writes a unit as text, and `print(parse(text)) = text`. | pm (the printer round trip) | D (the category editor, WFD-L2), P |
| WFC-D7 | A unit file has the suffix `.cwf` (cui workflow), for every client. pm's suffix `.pmwf` goes. | owner, 2026-12-22 | D, P |

## 2. Instance

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFC-I1 | An instance is the outermost unit with its version, the current state and the stack of call frames with their bound arguments. It holds nothing else: no time, no id, no client data. | new (pm's status holds no unit id of its own and no unit version) | D, P |
| WFC-I2 | The core persists nothing and has no status format and no codec. A client embeds the instance in its own status record. | owner | D, P |

## 3. Runtime

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFC-X1 | `start`, `advance`, `offer` and `normalise` are functions of their arguments. They call nothing but what the dialect registered. With pure actions, equal arguments give equal results. | owner; GDR-STORE-3 (the per-attempt step re-runs an act) | D |
| WFC-X2 | A guard and an action read the client's view of the instance (the subject), the called unit's arguments and the instance. The core never reads the subject. | new | D, P |
| WFC-X3 | Guards are three-valued: held, not held, undecided. Not held carries a reason key. An undecided guard changes nothing. | pm (three values); the reason is new | D |
| WFC-X4 | `offer` returns every act of the resting state with its grant, its reason and the act itself, clauses included. `advance` checks the guard again. | new (pm evaluates no link guard at run time) | D; P may adopt it |
| WFC-X5 | An act names the state it was offered in. An act offered in another state is refused. | pm (`OperatorAct.stateId`) | D, P |
| WFC-X6 | Only verified units run: the runtime is built from the verifier's result and a dialect. | pm (`UnverifiedUnitException`), as a type | D, P |
| WFC-X7 | An action that cannot produce an outcome leaves the instance unchanged and says so in one generic form. | pm (pending conditions), generalised | D, P |

## 4. Verification

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFC-V1 | The generic rules are the graph-only parts of pm's static rules. Each is one check with one rule id. | pm (one class of 3,248 lines today) | D, P |
| WFC-V2 | A client's rule set is a list of further checks, run in the same pass and reported in the same shape. | new | D (the document profile), P (plan rules, compiled invariants) |

## 5. Extension

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFC-E1 | There is one extension surface, the dialect: words, clauses, step kinds, guard atoms, actions, rule sets, an input resolver and options. A client hands the core one explicit dialect value. The core discovers nothing and holds no global state, so several dialects can exist in one JVM. How a client assembles its dialect (by hand, dependency injection, a service loader, generated code) is the client's business. | one surface: owner (A2); explicit and without global state: B4, and the dialects of 03C §4 that coexist | D, P |
| WFC-E2 | A clause is opaque to the core: parsed, checked by the dialect, kept in the model, printed back and never read. | owner (A2) | D (`right`, `step-up`, `finalize`), P (its plan clauses) |
| WFC-E3 | A dialect is composable: a client can add rule sets to another client's dialect. | new | D (Audit Notary adds the document profile to git-forms' dialect) |
| WFC-E4 | The core defines its own minimal contracts. A client's existing contract is adapted, never moved into the core. | owner (A1) | P |

## 6. Diagram and description

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFC-L1 | A diagram is generated from a unit, with the active state marked where one is given. | owner; pm (`renderMermaid(definition, activeState)`) | D, P |
| WFC-L2 | The core describes a verified unit as data a user interface draws without parsing the text: its states with kind and lines, its routes with their targets, its entries and exits. | owner (a shared viewer, 2026-12-22); pm (`WorkflowStructure`) | D, P |
| WFC-L3 | The core describes a dialect as a catalogue of building blocks: every keyword, clause, guard atom, action, relation and callable unit, with parameters, outcomes, where it may be used and the text that inserts it. A dialect adds blocks the core cannot derive. | owner (a shared editor); pm (`BuildingBlockCatalogue`) | D, P |
| WFC-L4 | The core validates a text in one call and reports the stages, the findings and, where the text parses, the description of WFC-L2. It writes no JSON: the three descriptions are records. | pm (the validate request); 05C §1 (the core has no Jackson) | D, P |

## 7. Boundary

These are requirements, and each is checked by a build rule (03C §10). The other pages cite them by number.

| # | Rule | Why |
|---|---|---|
| B1 | The core depends on no client and on no Git, YAML, JSON, CDI or Quarkus library | owner; pm's enforcer bans JGit for pm-workflow, so the core must not carry it transitively |
| B2 | **One module per repository uses the core.** `pm-workflow` and `git-forms` adapt it with a dialect. Audit Notary's `audit-notary` (package `service`) uses its printer, its diagram and its check contract, and git-forms' dialect. No foundation module of a client depends on it | pm: "dependencies flow toward `pm-core`", "no provider module depends on `pm-workflow`", `pm-runtime` never (`plan-marshall-documentation/doc/specification/module-structure.adoc:665-669`). Library: "the store must not know the forms" (the library's `doc/concepts/module-structure.adoc:20`) |
| B3 | The core defines its own minimal contracts. A client's existing contract is adapted, not moved (WFC-E4) | pm's `Primitive` carries plan concepts in its signature (`producedArtifacts`, `waivableGates`, `enqueuesJob`, `cycleMeasure`); moving it would move them |
| B4 | The core holds no state between calls and performs no effect. It returns values | WFC-X1: an act is re-run on every attempt |
| B5 | The core draws no time and no id. What it needs comes in with the call | the same |
| B6 | An expected refusal is a value with a closed outcome and a detail, never an exception | library GDR-GEN-3 and the rules of 2026-12-07; pm's engine throws today (`WorkflowEngine.java:617-620`, `:1115-1128`, `:643`) |
| B7 | The core uses no reflection | the clients' native images; nothing to register |
| B8 | No client noun occurs in the core's code or in its public names | the library's `DomainTermAbsenceTest` pattern, extended (03C §10) |

## 8. Build, quality and release

| ID | Requirement | Source | Needed by |
|---|---|---|---|
| WFC-Q1 | The core is released where every client can depend on it: to Maven Central, under Apache-2.0. | Audit Notary `AGENTS.md` (it releases to Maven Central); owner (Q14) | D |
| WFC-Q2 | The core is one artifact in a repository of its own. | owner (Q2) | D, P |
| WFC-Q3 | Its dependencies are a closed list: the JDK (Java 25), jspecify, cui-java-tools; lombok provided. | B1; GDR-GEN-4 (`CuiLogger`) | D, P |
| WFC-Q4 | The rules of the cuioss libraries apply: results, no raw `RuntimeException`, `CuiLogger` with a `LogRecord` holder, `@NullMarked` per package, Javadoc on every public type, JUnit 5. The core logs faults only, and never a subject, an argument or a parameter value. | the library's conventions; GDR-NFR-3 | D |
| WFC-Q5 | The core has a neutral test dialect that uses every extension point, and publishes a conformance kit with which a client runs its own units through parser, printer, verifier and runtime. | new | D, P |
| WFC-Q6 | Before 1.0 the core may break its API. The clients pin a version. | owner, 2026-12-08 (as for the library) | D, P |

## 9. Out of scope

What the core deliberately does not model, whose it is and what would change that, is 03C §6. In short: persistence,
timers, actors and rights, reviews and tasks, jobs and models, the wire.

## 10. Where each requirement is met

| Requirements | Met in |
|---|---|
| WFC-D1, -D4, -D6 | 03C §3.5 |
| WFC-D2, -D3 | 03C §3.1, §3.4 |
| WFC-D5 | 03C §3.1 (Migration), §3.3 (`normalise`) |
| WFC-D7 | 03P §1 (pm renames its unit files); 03D §3 (the unit of a document category) |
| WFC-I1, -I2 | 03C §3.2 |
| WFC-X1 to -X7 | 03C §3.3 |
| WFC-V1, -V2 | 03C §3.4 |
| WFC-E1 to -E3 | 03C §4; 04C §4, §5 |
| WFC-E4 | 03C §2 (what stays in pm-core), §11 (A1) |
| WFC-L1 | 03C §3.5 |
| WFC-L2 to -L4 | 03C §7 (the package `describe`); 04C §7; 04U §2 (the same as TypeScript types) |
| B1 to B8 | 03C §10 (the checks), §8 (the fit per client) |
| WFC-Q1, -Q2 | 05C §2, §3, §4 |
| WFC-Q3 | 05C §1 |
| WFC-Q4 | 05C §2 (the module); 03C §8 |
| WFC-Q5 | 03C §10 |
| WFC-Q6 | 05C §4 |

## 11. Earlier identifiers

The requirements were one list (`WF-*`) before the split. The identifiers of that list map as follows:

| Earlier | Now |
|---|---|
| WF-D1 to WF-D5, WF-X2 | WFC-D1 to WFC-D5, WFC-X2 |
| WF-X1, WF-X3, WF-X4, WF-L1 | split: the core's half is WFC-X1, WFC-X3, WFC-X4, WFC-L1; the documents' half keeps the number as WFD-X1, WFD-X3, WFD-X4, WFD-L1 |
| WF-X7 | split: WFC-X5 and WFD-X7 |
| WF-L3 | WFC-Q1 |
| WF-L4 | B1 |
| every other `WF-<n>` | `WFD-<n>`, unchanged in number (02D) |
