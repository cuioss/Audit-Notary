# 05 Client: pm-workflow (pm-mcp-core)

**Goal:** pm-workflow keeps its behaviour and its units unchanged, and runs on `workflow-core`.

## 1. What changes

```
 before                                  after
 pm-workflow ──► pm-core                 pm-workflow ──► workflow-core ◄── pm-core (status record, SPI types)
 pm-provider-* ──► pm-core (SPI)         pm-workflow ──► pm-core           ◄── pm-provider-* (primitives)
                                         pm keeps: plan step kinds, plan rules, plan status extension, plan domain
```

| Area | Change |
|---|---|
| `ast`, `dsl` | move to the core. pm registers its step kinds and reserved words through `StepKind` |
| `verify` | the generic rules move. pm keeps, as its `RuleSet`: leaf tasks, gate producers, the abort terminals, operator vs model links (Rule 10) and the compiled invariants (INV-GEN, INV-INIT, INV-AXIS) |
| `engine` | the interpreter, call stack and guards move. pm keeps: `LoopBackBudget`, `Remediation*`, `ModelWait`, `WaitSelection`, the plan composition types, and its use of `InputValidator` and `ProgressAwakeClock` |
| guards | `in_worktree`, `has_open_findings` and `all_tasks_completed` are grammar keywords today (`01-grammar.adoc:213-216`). They become pm's registered `GuardAtom`s; `predicate:` stays the core's |
| `hypermedia` | stays. On top of the core's `offer`, it keeps omitting acts whose guard does not hold and raising `GUARD_INDETERMINATE` (PM-WF-3) |
| `WorkflowStatus` | splits into the core status and pm's `StatusExtension` (loop-backs, policy counters, waivers, CI waits, commit caps, …). `status.json` is unchanged on disk |
| `diagram` | unit forms move. The plan-instance form stays in pm, on the core renderer |
| pm-core `spi`, `id` | these move to the core: `Primitive`, `OutcomeClass`, `AwaitedEvent`, `WorkflowClock`, `PrimitiveRegistry`, `CommandSettlement`, `WorkflowExecutionContext`, `CommandId`, `CorrelationId`. pm-core's store (`WorkflowStatusCodec`, `PendingEntryRecord`) and the 5 primitives of pm-provider-git then depend on the core |
| `module-structure.adoc` | two statements are rewritten (lines 667-668): "pm-workflow on pm-core only" and "providers contribute primitives through the SPI in pm-core" |

## 2. What must not change

- **Every default unit** in `plan-marshall-mcp` parses, verifies and runs the same. The state-catalogue and diagram
  drift tests stay green with byte-identical output.
- **`status.json`** keeps its format. A running plan resumes across the upgrade.
- **pm-workflow still depends on none of these:** Quarkus, CDI, MCP libraries, JGit, a provider module. The core adds
  no such dependency.

## 3. Steps

```
 1 cut inside pm-mcp-core: move the generic code into packages with no pm-core import
   (a refactor with all tests green, no new module)
 2 extract those packages into workflow-core (git-document-repository, 04 §4); first release
 3 pm-workflow, pm-core and the providers depend on the release; the moved code is deleted
 4 module-structure.adoc and the developer guides are updated
```

**Step 1 is where the work is.** In the engine, 25 files import pm-core's store, 18 its SPI and 6 `workflow.plan`.
Some also import `InternalFaultException` and `ProgressAwakeClock`. Step 1 proves the cut on its own.

## 4. Risks

| Risk | Handling |
|---|---|
| `StepKind` cannot carry pm's states: `StateBehavior` is closed and switched on in `advance` | prove it in step 1 with every pm unit before extracting |
| pm's needs move a core that others depend on | the core changes only through its releases; pm pins the version |
| the library's rules: results instead of exceptions, CuiLogger | the engine's throwing paths become refusals in step 1 |
| the native image of `pm-mcpd` | the core ships its reachability metadata (04 §3); pm's native e2e covers it |
