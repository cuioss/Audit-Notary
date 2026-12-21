# 04 Module structure: `workflow-core`

## 1. What the core is

`workflow-core` is the generic half of pm-workflow, plus the pm-core types that half needs. It holds no plan code, no
store, no Git and no documents.

```
 pm-workflow today (88.6k lines)                      workflow-core
 ───────────────────────────────                      ──────────────────────────────────────────
 ast        2.2k ─── generic ────────────────────────► ast       the tree
 dsl        3.7k ─── generic; plan words via SPI ────► dsl       lexer, parser, printer, refusals
 verify    11.0k ─── Rules 1–3, 5–7, 9, 11–14 ───────► verify    generic rules; client rule sets
                 ─── Rules 4, 8, 10, invariants ─► stay in pm
 engine     6.0k ─── interpreter, call stack, guards ► runtime   advance, offer, guards
                 ─── budgets, remediation, model waits, plan composition ─► stay in pm
 diagram    3.2k ─── unit forms ─────────────────────► diagram   Mermaid, AsciiDoc, terminal, instance
 hypermedia 0.3k ─── stays in pm (answer rows)
 pm-core spi, id ─── Primitive, OutcomeClass, AwaitedEvent, WorkflowClock, PrimitiveRegistry, … ─► spi
 pm-core store   ─── WorkflowStatus: core part ──────► status    unit@version, state, call stack, args
                 ─── plan part (loop-backs, waivers, CI waits, …) ─► stays in pm as an extension
```

The sizes are pm's package sizes. The extraction's first step (05 §3) measures how much of each package moves.

## 2. Packages and SPIs

| Package | Holds | SPI a client implements |
|---|---|---|
| `ast` | units, states, acts, guards, calls | — |
| `dsl` | parser, printer, refusal values | `StepKind`: a client's state kinds, from parsing through `advance` (pm: `job llm`, `composite_job`, `consult`, `question`) |
| `verify` | the generic rules | `RuleSet`: pm's plan rules; Audit Notary's C-profile |
| `runtime` | `advance`, `offer`, events, call stack, three-valued guards with reasons | `Primitive`, `PrimitiveRegistry`, `GuardAtom` (with `GuardContext`), `UnitSource` (resolves a call target), `WorkflowClock` |
| `status` | the core status record | `StatusExtension`: pm's plan fields; none for documents |
| `diagram` | unit and instance renderings | — |

The core changes beyond the move are listed in 03 §2 and 03 §9.

**`StepKind` is the hard SPI.** Today `StateBehavior` is a closed set, switched on exhaustively in `advance`
(`WorkflowEngine.java:557-565, 625-645`).

## 3. Dependencies

```
 workflow-core ──► JDK, jspecify            (lombok provided)
                   no Jackson, no YAML, no JGit, no Quarkus, no CDI
 persisting the status is the client's:  pm → status.json (Jackson);  git-forms → status.yaml (its YAML reader)
```

- **Reflection:** `PrimitiveRegistry` reads record components through reflection (`PrimitiveRegistry.java:12,130`).
  The core ships the reachability metadata for its own records.
- **Native tests:** each client's native test covers the core inside its binary (Audit Notary, `pm-mcpd`).

## 4. Home (Q2)

```
 today:  pm-mcp-core ──(pm-provider-git → git-core)──► git-document-repository
```

pm-mcp-core already depends on the library (`pm-providers/pm-provider-git/pom.xml`, `de.cuioss:git-core`).

| Home | Repository edges afterwards | Verdict |
|---|---|---|
| **H1 git-document-repository**, module `workflow-core` | pm-mcp-core → gdr (as today); Audit Notary → gdr (as today) | **recommended**: no new edge; Apache-2.0 |
| H2 pm-mcp-core | gdr → pm-mcp-core → gdr | **ruled out**: a cycle between repositories |
| H3 a repository of its own | pm-mcp-core → core; gdr → core | possible; a third release train for no gain |

**Under H1:**
- **Name:** the module is `workflow-core`. It knows no Git, so it takes no `git-` prefix.
- **Package:** `de.cuioss.workflow`, a proposal.
- **Licence:** the code moved out of pm-mcp-core (`LicenseRef-Proprietary`) is relicensed by its owner to Apache-2.0.
- **Library rules apply:** CuiLogger, results instead of exceptions, no raw `RuntimeException` (owner, 2026-12-07).
  pm's engine throws on a refused event (`WorkflowEngine.java:618-621`); the core returns a refusal instead.

## 5. Release chain

```
 1 git-document-repository: workflow-core          first release of the library to Maven Central
 2 pm-mcp-core: pm-workflow on workflow-core        consumes that release
 3 git-document-repository: git-forms on the core   same repository
 4 Audit Notary: server on git-forms                releases to Maven Central
```

- **The library has no release yet** (version `0.1.0-SNAPSHOT`, no tags). Step 1 is therefore its first.
- **Steps 2 and 3 are independent.**
- **Breaking changes:** before 1.0 the core may break its API, as the library may (owner, 2026-12-08). The clients pin
  a version.
- **Owner approval:** every new dependency edge needs the owner's approval (AGENTS.md): pm-workflow, pm-core and the pm
  providers → `workflow-core`; Audit Notary → `git-forms` and `workflow-core`.
