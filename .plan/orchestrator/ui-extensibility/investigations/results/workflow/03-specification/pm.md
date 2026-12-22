# 03P Specification: pm-workflow on the core (pm-mcp-core)

How the requirements of 02P are met. **Goal:** pm-workflow keeps its behaviour and the content of its units, and
runs on `workflow-core`. It is the only module of pm that changes (B2 and B3).

## 1. What changes

```
 before                                  after
 pm-workflow ──► pm-core                 pm-workflow ──► workflow-core
 pm-provider-* ──► pm-core (SPI)         pm-workflow ──► pm-core            (unchanged)
 pm-runtime    ──► pm-core               pm-provider-*, pm-runtime ──► pm-core   (unchanged; they never see the core)
```

| Area | Change |
|---|---|
| `ast`, `dsl` | the graph model, the lexer, the parser and the printer come from the core. pm keeps, as the **plan dialect**, its words and its clauses (both listed in 03C §4), and with them `UnitFrontmatterReader`'s key checks, `InstanceHeaderReader` and `UnitLimits` |
| state kinds | the three plan state bodies (`JobStep`, `ModelJob`, `QuestionWait`) become step kinds under their four keywords `job`, `job llm` (with `consult` as its clause), `composite_job` and `question`; their events are in 03C §4 |
| guards | `in_worktree`, `has_open_findings` and `all_tasks_completed` are grammar keywords today (`01-grammar.adoc:213-216`). They become pm's guard atoms with a keyword alias, so no unit changes; `predicate:` stays the core's |
| `verify` | the generic checks come from the core (03C §3.4). pm keeps, as its rule set: Rules 4, 8, 10, 13 and 14, the step-completion part of Rule 9, the plan checks inside Rules 1, 2, 3, 6, 11 and 12, and the compiled invariants (`InvariantId`: INV-GEN, -INIT, -REFINE, -OUTLINE, -PLAN, -EXEC, -FIN, -ADJ, -REPLAN, -AXIS, -GIT, -REM) |
| `engine` | the interpreter, the call stack and the guard evaluation come from the core. pm keeps: `LoopBackBudget`, `Remediation*`, `ModelWait`, `WaitSelection`, `WaitSlices`, the merge section, pause and phase derivation, the plan composition, the entity addressing, the pending condition, its ids and its clock |
| primitives | each registered pm `Primitive` is wrapped as a core action by an adapter in pm-workflow. `Primitive`, `PrimitiveRegistry` and the other SPI types stay in pm-core, with their reflection |
| `WorkflowStatus` | stays in pm-core, unchanged. An adapter in pm-workflow maps it to the core's `Instance` and back, and keeps the per-frame data the core does not hold (`commandId`, `correlationId`, `pushedAt`, `argSources`). `status.json` is unchanged on disk |
| `diagram` | the Mermaid and terminal renderers and the layout graph come from the core. pm keeps the plan-instance forms, the grouping by phase, the AsciiDoc tables of the State Catalogue and the layout as JSON |
| `hypermedia` | stays (`AnswerFact`, `Answers`). Link omission (PM-WF-3) is specified and not built. `guard_indeterminate` is built in `GuardEvaluator` and wired to nothing: no link guard is evaluated at run time. When pm builds them, it builds them on the core's `offer` |
| `unit`, `input` | stay: the loaders become pm's unit source |
| unit files | renamed from `.pmwf` to `.cwf` (WFC-D7, WFP-2), content unchanged: the default units, the fixtures and every path that names them in loaders, tests and the specification |
| `plan-marshall-documentation/doc/specification/module-structure.adoc` | a third repository. To rewrite: line 164 (the pm-workflow row), 667 ("pm-workflow on pm-core only"), 789 (why pm-workflow is separate), 798 ("the hypermedia state engine … cannot be separated from the interpreter"), and the Artifact Flow section (Q14). Lines 292, 665, 668 and 669 stay true under B3 |
| pm-mcp-core | `CLAUDE.md:152-178` (dependency rules), the enforcer messages of the root `pom.xml:259-303` with their fixtures under `src/guard-controls`, `BuildGuardsIT`; the specification `doc/specification/workflow-dsl/` and the developer guides split along the core's boundary |

## 2. What must not change

The requirements are 02P §1 and §2. This section gives their measure.

- **Every unit parses, verifies, prints and runs the same (WFP-1).** The file names change to `.cwf` and the content
  does not (WFP-2). The measure is what exists at HEAD: the 18 plan units
  under `pm-workflow/src/test/resources/unit-fixtures/defaults/`, the 113 refused and 9 passing verifier fixtures, the
  35 malformed and 7 valid DSL fixtures, and the golden files of `WorkflowDiagramGeneratorTest`, byte-identical. The
  default units and the drift tests of `plan-marshall-mcp` are specified and not present yet; once they exist, they
  join the measure.
- **`status.json`** keeps its format (WFP-3), compared byte for byte through the adapter.
- **pm-core, pm-runtime and the providers** change no line (WFP-5): the diff of the move touches pm-workflow, the
  root POM and the documentation only.
- **The banned dependencies** of pm-workflow stay banned by the enforcer rules of the root POM (WFP-7).

## 3. Steps

```
 1 workflow-core in its own repository (05C §2): the generic half of pm-workflow moves there along the seams of 03C
   (dialect, step kinds, clauses, checks, the interpreter), under the Apache-2.0 header, with a neutral test
   dialect and the conformance kit. Before it: pm's Artifact Flow specification is rewritten (Q14)
 2 pm-workflow depends on the core through its adapter; every test green; only then is the moved code deleted
 3 the remaining specifications and the developer guides are split along the core's boundary and updated
```

**No proof precedes this (owner, 2026-12-22; Q18).** A problem is fixed where it shows, in the core or in the
adapter. pm-workflow keeps its own code until step 2 is green, so a dead end is reverted by dropping the dependency,
and the decision "one core" then returns to the owner.

**Steps 1 and 2 are where the work is.** What they meet:

| Today | Size of the seam |
|---|---|
| `StateBehavior` is referenced in 33 main files of 8 packages outside `ast`, and pattern-matched in 31 of them (`case` arms: `WorkflowValidator` 36, `WorkflowEngine` 27, `StateTransitions` 21, `InstancePruner` 16, `UnitGraph` 11) | the step-kind contract is cut through all of them |
| `WorkflowValidator`: one class of 3,248 lines behind one `verify` entry point, with 48 `check…` methods | split into checks first |
| `WorkflowEngine`: 2,423 lines; it alone imports 6 types of `workflow.plan`, `InternalFaultException`, `ProgressAwakeClock` and `InputValidator` | the interpreter is separated first |
| the engine package imports 25 types of pm-core's store (12 of its 26 files) and 18 of its SPI (8 files; 15 top-level types) | they end behind the adapter |
| `ast` imports `CommandId`, `CorrelationId`, `OutcomeClass`; `dsl` imports `LimitProperties`, `EffectiveConfigKey`, `QuestionRecord`, `InputValidator`, Jackson | the model gets its own outcome class; the rest becomes dialect |
| four package cycles: `verify` ⇄ `engine`, `verify` ⇄ `plan`, `diagram` ⇄ `plan`, `engine` ⇄ `plan`; further edges out of the donor packages: `verify` → `finalize`, `verify` → `setup`, `dsl` → `input` | removed |
| reflection in the donor: the generic parts of Rules 1 and 2 read record components and enum constants (`WorkflowValidator.java:1056`, `:987`), and so does `WorkflowParser.java:936` | replaced by declared parameters and outcomes (B7) |
| throwing paths: `IllegalArgumentException`, `IllegalStateException`, `InternalFaultException`, `UnverifiedUnitException`, `UnsupportedOperationException` | expected refusals become values (B6) |

## 4. Risks

| Risk | Handling |
|---|---|
| a step kind cannot carry pm's states without the core learning what a job is | P1 (03C §11): the step-kind contract grows, or the core models a guarded route; if the core had to know jobs, the move is reverted (Q18) |
| the split of the validator changes a verdict | P2: the fixtures are the measure |
| the status adapter cannot keep `status.json` byte-identical | P3 |
| running epics of pm (`pm-mcp-core-architecture`, `pm-mcp-core-closure`) write into `pm-workflow` and `core/store` | step 2 is scheduled by pm's orchestrator, in slices that declare their surface per class (its standing rule R19) |
| pm's needs move a core that others depend on | the core changes only through its releases; the clients pin a version and run the conformance kit |
| the native image of `pm-mcpd` | the core has no reflection; pm keeps registering its own records |
| publishing the engine as open source reverses pm's artifact flow | decided (Q14); the Artifact Flow specification is rewritten before step 1 (§3) |
