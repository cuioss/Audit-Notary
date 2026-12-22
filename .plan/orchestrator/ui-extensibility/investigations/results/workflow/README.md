# Workflow: one core, three clients

2026-12-22. Replaces `RESULT-INV-02.md`, `RESULT-INV-02-hr.md` and `WORKFLOW-VARIANTS.md`. A planning set: nothing in
any repository is changed by it. It has been reviewed adversarially against the three repositories at the commits 01
names; the findings and what became of each are in [09](09-review-findings.md).

## The decision

```
 Workflows run on ONE workflow core, built from pm-workflow's code.
 Three clients use it: pm-workflow, git-document-repository (git-forms) and Audit Notary.
 The core runs generic state machines (G). Document types use them in a constrained way (the document profile, "C"):
 draft → in-review → released, where in-review calls the shipped unit document.review with a written-out argument.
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

**What the decision costs, as the review found it.** The generic half of pm-workflow is not separable as it stands:
plan types sit in its model, its validator is one class, and its engine evaluates no act guard and knows no unit
version (08 §9). The extraction is a redesign of pm's seams with pm's code as the donor, proven inside pm-mcp-core
before anything else moves (04 §4). It also publishes proprietary code as open source (Q14).

## The picture

```
                    ┌──────────────────────────────────────────────────────┐
                    │ workflow-core              (home: Q2)                 │
                    │ model · dsl · verify · runtime (advance, offer) ·     │
                    │ diagram;  one extension surface: the dialect          │
                    └───────▲───────────────────────────▲────────────▲─────┘
                            │                           │            │ printer, diagram,
            ┌───────────────┴──────────┐   ┌────────────┴──────────┐ │ the document profile
            │ pm-workflow (pm-mcp-core)│   │ git-forms             │ │
            │ the plan dialect; an     │   │ the document dialect; │ │
            │ adapter to pm-core, which│   │ document.review;      │ │
            │ does not change          │   │ status, reviews, tasks│ │
            └──────────────────────────┘   └────────────▲──────────┘ │
                                                        │            │
                                           ┌────────────┴────────────┴─────────┐
                                           │ Audit Notary                       │
                                           │ builds each document type's unit;  │
                                           │ review as a module setting; rights,│
                                           │ REST, MCP, web app                 │
                                           └────────────────────────────────────┘
```

## The documents

| # | Document | Answers |
|---|---|---|
| 01 | [current-state.md](01-current-state.md) | What exists today: built, mock, specified, staged; every workflow found |
| 02 | [requirements.md](02-requirements.md) | What the workflow system must do (`WF-*`) |
| 03 | [specification.md](03-specification.md) | How, for documents: units, the act, review, tasks, the instance in Git |
| 08 | [core-architecture.md](08-core-architecture.md) | What the core models and what it never models; its boundary to each client |
| 04 | [module-structure.md](04-module-structure.md) | The core's home, dependencies, licence and the order of the repositories |
| 05 | [client-pm-workflow.md](05-client-pm-workflow.md) | What changes in pm-workflow |
| 06 | [client-git-document-repository.md](06-client-git-document-repository.md) | What changes in the library |
| 07 | [client-audit-notary.md](07-client-audit-notary.md) | What changes in Audit Notary |
| 09 | [review-findings.md](09-review-findings.md) | The adversarial review: findings and dispositions |

Read in order 02 → 03 → 08 → 04; the client documents stand alone.

## Open questions

All are the owner's. A recommendation marked **(changed)** differs from the one this set gave before the review; 09
says why.

| # | Question | Recommendation | Where |
|---|---|---|---|
| Q1 | One text format: the core's line DSL, YAML, or one tree read from both? | the DSL: parser, printer and refusals with line and column exist. Its vocabulary is pm's and closed today; the dialect opens it | 03 §2, 08 §4 |
| Q2 | Home of the core: git-document-repository, or a repository of its own? (pm-mcp-core is ruled out: a cycle between the repositories) | a repository of its own **(changed)**: hosting a Git-free engine in the library bends five of its rules and ties the engine's cadence to the library's | 04 §2 |
| Q3 | Stages: a library concept that a guard reads, or parallel regions in the core? | a library concept read by a guard | 03 §8 |
| Q4 | Who owns the task record: the library or Audit Notary? | the library (git-forms); Audit Notary gives each type its meaning and the UI | 03 §6 |
| Q5 | Is a document category held to the document profile, or may it declare any graph? Is a module held to it too? | both are held **(changed)**: every type in use has the one lifecycle, and WF-R1 needs the review unit. With it, the text editor for units is not needed | 03 §3 |
| Q6 | Tasks and the ticket system: an accountability record with an optional issue id, or tasks only for what is not a ticket? | an accountability record, an optional issue id, no synchronisation; not for live coordination, which the incident concept keeps out of Git | 03 §6, 07 §5 |
| Q7 | Verification after the release of a frozen type: where is it recorded? | as task writes on the document's working branch, exempt from the frozen rule; not part of the finalized version; no further "evidence version" now | 03 §7 |
| Q8 | The "changes requested" verdict: back to draft, or stay in review and block the release until the next save? | stay in review | 03 §3 |
| Q9 | Do review variants apply to configuration and category changes? | not now | 02 §8 |
| Q10 | Agents: may they ask for a review as well as a release, and assign tasks? | not now **(changed)**: `request_release` only. A `request_review` needs a fourth agent scope (AUN-MCP-4, AUN-MCP-2) and has no current case. Completing a review or a verification: never | 02 §6, §8 |
| Q11 | Who ships the review unit and the guard atoms: the library or Audit Notary? | the library, so that independence and the count hold for every writer; its unit names the rights as tokens it never interprets. Audit Notary ships the document profile and builds the units | 03 §3 |
| Q12 | The review variant of a module's document type: code, or a module setting? | a module setting under `settings:`, written in full (Audit Notary ADR-0007) | 07 §2 |
| Q13 | Library decisions to supersede: ADR-0014 D13, D15, D16 and its rejected alternative "stored tasks"; GDR-INBOX-6; GDR-FORMS-2, -5, -6, -7; PLAN-10, -11, -14, -15, -16, -19, -20 re-scoped | the owner confirms in the library; nothing is recorded there yet | 06 §4 |
| Q14 | Licence and artifact flow: the donor code is proprietary and "never released"; the core must be Apache-2.0 on Maven Central | the owner decides as the code's owner; a condition of the whole set | 04 §3 |
| Q15 | The SAMM scope has no workflow by its concept, while AUN-GEN-1 gives every document type one | it stays without workflow and without variant; WF-R1 covers the types that have a workflow | 07 §2 |
| Q16 | Variants beyond the owner's three: a releaser who is neither editor nor reviewer; approvals by named roles | deferred **(changed)**: no document type needs them | 02 §8 |
| Q17 | Stage verification: which stage, and by which team and role? | a module setting; no role is shipped as a default | 03 §8, 07 §2 |
| Q18 | If the proof of cut fails (a step kind cannot carry pm's states without the core knowing jobs): what then? | the decision "one core" returns to the owner; the library and Audit Notary start nothing before the proof | 04 §4, 08 §11 |
| Q19 | The architecture decisions A1 to A3: pm-core keeps its SPI and status and pm-workflow adapts; one extension surface with opaque clauses; the new runtime behaviour | accept all three | 08 §11 |

## What of the INV-02 brief this set does not answer

The owner's decision of 2026-12-21 superseded the brief. Left unanswered, on purpose or not:

| Brief | State |
|---|---|
| Part A.2, the matrix per transition with DATA and CODE marks; A.4, the reuse verdict in numbers | partly: 01 §2 and §3 list the workflows and their status; there is no per-cell matrix. In numbers: 14 workflow texts in the mock, 2 shapes |
| Part C.3, one UI contract with pm-web-app (`ActionBar`, `ActMenu`, `ConfirmDialog`) | not answered. The core's `offer` is the shared server-side shape; pm renders no operator links from it yet |
| Question 5, PLAN-21 | PLAN-21 introduced no workflow or state |
| INV-00 §7 and §8: an impact table per plan and sized follow-up plans | 07 §6 names the plans and their overlaps without sizes; the library's and pm's plans are for their own orchestrators |
