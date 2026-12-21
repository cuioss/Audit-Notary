# Workflow: one core, three clients

2026-12-21. Replaces `RESULT-INV-02.md`, `RESULT-INV-02-hr.md` and `WORKFLOW-VARIANTS.md`. A planning set: nothing in
any repository is changed by it. An adversarial review against the three repositories has been applied.

## The decision

```
 Workflows run on ONE workflow core, extracted from pm-workflow.
 Three clients use it: pm-workflow, git-document-repository (git-forms) and Audit Notary.
 The core runs generic state machines (G). Document types use them in a constrained way (the "C-profile"):
 draft → in-review → released, where in-review calls the shipped unit document.review with written-out arguments.
```

| Decided | By |
|---|---|
| A workflow has two halves, a **definition** (structure) and an **instance** (state), both persisted in Git | owner |
| Review is a workflow with variants (one person, four eyes, six eyes; required by process or asked for), for every document type | owner |
| A **task for someone** is built and persisted | owner |
| One core holding the format, parser, validation, runtime and diagram, extracted from pm-workflow | owner |
| git-document-repository builds on the core as well: no second workflow format | owner |
| The library's current format and decisions are input, not a constraint | owner |
| C survives only as a profile on G | owner |

## The picture

```
                    ┌──────────────────────────────────────────────────────┐
                    │ workflow-core            (git-document-repository)    │
                    │ format · parser/printer · rules · runtime · offer ·   │
                    │ diagram;  SPIs: step kinds, guard atoms, primitives,  │
                    │ unit source, rule sets, status extension              │
                    └───────▲───────────────────────────▲────────────▲─────┘
                            │                           │            │ C-profile rule set,
            ┌───────────────┴──────────┐   ┌────────────┴──────────┐ │ diagram
            │ pm-workflow (pm-mcp-core)│   │ git-forms             │ │
            │ plan step kinds, plan    │   │ document.review, atoms,│ │
            │ rules, status.json       │   │ status/reviews/tasks  │ │
            └──────────────────────────┘   └────────────▲──────────┘ │
                                                        │            │
                                           ┌────────────┴────────────┴─────────┐
                                           │ Audit Notary                       │
                                           │ document types' units, review as a │
                                           │ module setting, rights, REST, MCP, │
                                           │ web app, category editor           │
                                           └────────────────────────────────────┘
```

## The documents

| # | Document | Answers |
|---|---|---|
| 01 | [current-state.md](01-current-state.md) | What exists today: built, mock, specified; every workflow found |
| 02 | [requirements.md](02-requirements.md) | What the workflow system must do (`WF-*`) |
| 03 | [specification.md](03-specification.md) | How: definition, instance, runtime, review, tasks, offered acts |
| 04 | [module-structure.md](04-module-structure.md) | The core module: contents, SPIs, home, release chain |
| 05 | [client-pm-workflow.md](05-client-pm-workflow.md) | What changes in pm-workflow |
| 06 | [client-git-document-repository.md](06-client-git-document-repository.md) | What changes in the library |
| 07 | [client-audit-notary.md](07-client-audit-notary.md) | What changes in Audit Notary |

Read in order 02 → 03 → 04; the client documents stand alone.

## Open questions

| # | Question | Recommendation | Where |
|---|---|---|---|
| Q1 | One text format: the core's line DSL, YAML, or one tree read from both? | the DSL: parser, printer and refusals with line and column already exist | 03 §2 |
| Q2 | Home of the core: git-document-repository, or a repository of its own? (pm-mcp-core is ruled out: it would create a cycle between the repositories) | git-document-repository | 04 §4 |
| Q3 | Stages: a library concept that a guard reads, or parallel regions in the core? | a library concept read by a guard | 03 §8 |
| Q4 | Who owns the task record: the library or Audit Notary? | the library (git-forms); Audit Notary gives each kind its meaning and the UI | 03 §6 |
| Q5 | Is a document category held to the C-profile, or may it declare any graph? Is a module held to it too? | document categories: held; modules: free | 03 §3 |
| Q6 | Tasks and the ticket system: an accountability record with an optional issue id, or tasks only for what is not a ticket? | an accountability record, an optional issue id, no synchronisation | 03 §6 |
| Q7 | Verification after the release of a frozen type (incident): exempt `tasks/` from the freeze? | yes | 03 §7 |
| Q8 | The "changes requested" verdict: back to draft, or stay in review and block the release until the next save? | stay in review | 03 §3 |
| Q9 | Do review variants apply to configuration and category changes? | not now | 02 §8 |
| Q10 | Agents: may they create a review or release request and assign tasks? | create requests: yes; complete a review or verification: never | 02 §6 |
| Q11 | Who ships the review unit and the guard atoms: the library or Audit Notary? | the library (git-forms), so that review holds for every writer; Audit Notary ships the document types' units and the C-profile | 03 §3 |
| Q12 | The review policy of a module's document type: code, or a module setting? | a module setting, written in full (ADR-0007) | 07 §2 |
| Q13 | Library decisions superseded: ADR-0014 D13, D15, D16; GDR-INBOX-6; PLAN-15/16 re-scoped | the owner confirms in the library | 06 §4 |
