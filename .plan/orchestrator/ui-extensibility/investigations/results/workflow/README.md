# Workflow: one core, three clients

2026-12-22. Replaces `RESULT-INV-02.md` and `RESULT-INV-02-hr.md`. A planning set: nothing in any repository is
changed by it. Every statement about a repository was checked against its source at the commits 01 names.

## The decision

```
 Workflows run on ONE workflow core, built from pm-workflow's code.
 Three clients use it: pm-workflow, git-document-repository (git-forms) and Audit Notary.
 The core runs generic state machines. Document types use them in a constrained way, the document profile:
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
| The constrained document workflow survives only as a profile on the generic core | owner |
| A reviewer who saves becomes an editor of the version and can no longer approve it. No way out is built: the variant is the rule, and changing it holds at once for the documents in review (03D §3, §9) | owner, 2026-12-22 |
| The editors of a version are a list in the status, which a CI check compares with the commits. The store's per-attempt step stays a view of files (03D §5) | owner, 2026-12-22 |
| A stage's completion is an instance file, not content: completing a stage changes no revision and makes no editor (03D §8) | owner, 2026-12-22 |
| A unit file has the suffix `.cwf` (cui workflow), in every client; pm's `.pmwf` goes (WFC-D7, WFP-2, WFD-D9) | owner, 2026-12-22 |
| Requirements and specification are kept per module: core, documents, pm | owner, 2026-12-22 |

**What the decision costs.** The generic half of pm-workflow is not separable as it stands:
plan types sit in its model, its validator is one class, and its engine evaluates no act guard and knows no unit
version (03C §9). The extraction is a redesign of pm's seams with pm's code as the donor. It starts at once, without a
proof beforehand: a problem is fixed where it shows, and a dead end is reverted (05C §4). It also publishes proprietary code as open source, which the owner has decided
(Q14).

## The picture

| Drawn | Where |
|---|---|
| the core, its clients and what each supplies | 03C §2 |
| one act, from the request to the commit | 03D §4 |
| the order in which the repositories move | 05C §4 |

## The documents

A directory is a kind of page, and a file in it is the module it speaks about. The other pages cite a page by its
number and a letter: `02C §7` is `02-requirements/core.md`, section 7.

```
 README.md                         this page: the decision, the owner's answers, what is left open
 01-current-state.md          01   the evidence for the engine: what exists today, built, mock, specified or staged
 02-requirements/                  what each module must do
   core.md                   02C   workflow-core, the new module and repository: WFC-*, B1 to B8
   documents.md              02D   git-forms and Audit Notary: WFD-*
   pm.md                     02P   pm-workflow: WFP-*
   ui-base.md                02B   the technical base of the user interface: UIB-*
   workflow-ui.md            02U   the shared viewer and editor: WFU-*
 03-specification/                 how the requirements are met
   core.md                   03C   what the core models and never models; the dialect
   documents.md              03D   units, the act, review, tasks, the instance in Git
   pm.md                     03P   what changes in pm-workflow, and in which steps
   ui-base.md                03B   what the base contains; the token contract; where each control comes from
   workflow-ui.md            03U   what the viewer and the editor show; where the host begins
 04-technical-design/              the types (all proposals)
   core.md                   04C   Java: the interfaces a client implements; how a name binds to code
   documents.md              04D   Java: git-forms and Audit Notary: the view, the act, the instance files
   ui-base.md                04B   Svelte: the package, the ports, the controls' interfaces
   workflow-ui.md            04U   Svelte: the contract types, the viewer, the editor and its host port
 05-rollout/                       where the work lands, repository by repository
   workflow-core.md          05C   home, dependencies, licence, the order of the repositories
   git-document-repository.md 05G  what changes in the library
   audit-notary.md           05A   what changes in Audit Notary
   ui.md                     05U   the two UI modules: order, what changes in the two web apps, publishing
 06-research-other-engines.md 06   other workflow engines and review systems, with sources; the candidates R1 to R12
 07-current-state-ui.md       07   the evidence for the user interface: pm's designer and the two web apps, measured
```

| | Core | Documents | pm | UI base | Workflow UI |
|---|---|---|---|---|---|
| **Requirements** | [02C](02-requirements/core.md) | [02D](02-requirements/documents.md) | [02P](02-requirements/pm.md) | [02B](02-requirements/ui-base.md) | [02U](02-requirements/workflow-ui.md) |
| **Specification** | [03C](03-specification/core.md) | [03D](03-specification/documents.md) | [03P](03-specification/pm.md) | [03B](03-specification/ui-base.md) | [03U](03-specification/workflow-ui.md) |
| **Technical design** | [04C](04-technical-design/core.md) | [04D](04-technical-design/documents.md) | — | [04B](04-technical-design/ui-base.md) | [04U](04-technical-design/workflow-ui.md) |
| **Rollout** | [05C](05-rollout/workflow-core.md) | [05G](05-rollout/git-document-repository.md), [05A](05-rollout/audit-notary.md) | in 03P | [05U](05-rollout/ui.md) | [05U](05-rollout/ui.md) |

Read a column from top to bottom. The core comes first: 02D and 02P name the core requirement each of theirs rests
on, and 02C §11 maps the identifiers of the earlier undivided list. The two UI columns rest on
[07](07-current-state-ui.md) as the engine's rest on [01](01-current-state.md);
[06](06-research-other-engines.md) stands beside them.

## The owner's decisions on the questions

Decided on 2026-12-22. The pages cite a decision by its number.

| # | Question | Decision | Where |
|---|---|---|---|
| Q1 | One text format: the core's line DSL, YAML, or one tree read from both? | the DSL. Its vocabulary is pm's and closed today; the dialect opens it | 03D §2, 03C §4 |
| Q2 | Home of the core: git-document-repository, or a repository of its own? | a repository of its own | 05C §2 |
| Q3 | Stages: a library concept that a guard reads, or parallel regions in the core? | a library concept read by a guard | 03D §8 |
| Q4 | Who owns the task record: the library or Audit Notary? | the library (git-forms); Audit Notary gives each type its meaning and the UI | 03D §6 |
| Q5 | Is a document category held to the document profile? Is a module held to it too? | both are held. The category editor needs a form and no text field for units | 03D §3 |
| Q6 | Tasks and the ticket system | a task is an accountability record with an optional issue id; nothing is synchronised; it is not for live coordination | 03D §6, 05A §5 |
| Q7 | Verification after the release of a frozen type: where is it recorded? | as task writes on the document's branch, exempt from the frozen rule (an amendment of library PLAN-16). They reach neither `main` nor a version; there is no further "evidence version" | 03D §7 |
| Q8 | The "changes requested" verdict: back to draft, or stay in review? | stay in review | 03D §3 |
| Q9 | Do review variants apply to configuration and category changes? | not now | 02D §8 |
| Q10 | Agents: may they ask for a review as well as a release? | yes: `request_review` beside `request_release`, under a fourth agent scope. An agent never gives a verdict and never completes a verification | 02D §6, 03D §6, 05A §3 |
| Q11 | Who ships the review unit and the guard atoms? | the library, so that independence and the count hold for every writer; its unit names the rights as tokens it never interprets. Audit Notary ships the document profile and builds the units | 03D §3 |
| Q12 | The review variant of a module's document type: code, or a module setting? | a module setting under `settings:`, written in full (Audit Notary ADR-0007) | 05A §2 |
| Q13 | The library decisions this set supersedes or amends: ADR-0014 D13, D15, D16 and its rejected alternative "stored tasks"; GDR-INBOX-6; GDR-STORE-3, -13; GDR-FORMS-2, -3, -5, -6, -7, -9, -11; PLAN-09, -10, -11, -14, -15, -16, -19, -20, -24 re-scoped | confirmed. Nothing is recorded in the library yet: its orchestrator records them when the library's work starts | 05G §4, §5 |
| Q14 | Licence and artifact flow: the donor code is proprietary and its repository "never released" | the core is published as Apache-2.0 on Maven Central | 05C §3 |
| Q15 | The SAMM scope has no workflow by its concept, while AUN-GEN-1 gives every document type one | it stays without workflow and without variant; WFD-R1 covers the types that have a workflow | 05A §2 |
| Q16 | Variants beyond the three: a releaser who is neither editor nor reviewer; approvals by named roles | deferred: no document type needs them | 02D §8 |
| Q17 | Stage verification: which stage, and by which team and role? | a module setting; no role is shipped as a default | 03D §8, 05A §2 |
| Q18 | Is the cut proven inside pm-mcp-core before anything else moves? | no (2026-12-22, replacing the earlier answer): the work starts at once, a problem is fixed where it shows, and a dead end is reverted | 05C §4, 03P §3 |
| Q19 | The architecture decisions A1 to A3 of 03C §11 | all three accepted | 03C §11 |

## Left open

- **Shown only by building:** P1 to P4 of 03C §11. No reading of the code can show them; pm's move onto the core
  does, and each has its way out there.
- **Not decided:**
  - the initial review variant of each document type, which 05A §2 proposes;
  - the name of the core's repository (05C §2);
  - the name of the reserved instance directory, set together with library PLAN-11 (03D §7; working name `gdr/`);
  - the owner's approval of the new dependency edges, `workflow-core` in git-forms included. Q13 does not cover it
    (05C §4, 05G §4).
- **The user interface** (owner, 2026-12-22): a shared viewer and editor for workflows, and under them the technical
  base of the user interface as a module of its own, built to move out later. The REST API between them and a server
  is a Jakarta REST interface with typed records, the module `workflow-api` (04U §6). Open there: B1 to B7 (04B §7),
  U1 to U8 (04U §7), and how the packages are published (05U §4). Not decided with it: a freely edited unit in Audit
  Notary, which turns the document profile from an exact shape into a minimum rule set (Q5; 02U §5).
- **Not designed:**
  - the shape of the module setting for stage verification (05A §2);
  - the name of the fourth agent scope and the wording of AUN-MCP-4 with it (05A §3);
  - where the result guard on a call's routes lives (03C §3.1, P1);
  - what happens to an open review task when the document is finalized without its verdict (03D §6);
  - how the review records of an earlier version of a MANY type are told from those of the current one (03D §5,
    05A §3);
  - whether a MANY type may be saved, and so reopened, while its finalize is incomplete (03D §4).
- **Raised by the research and the technical design:** R1 to R3, R6 and R7 (06 §6) and T1, T2, T6 and T7 (04C §9)
  are decided by the orchestrator under the handle-open rule. R4 is decided by the owner (a second unit id, 03D §9). R9 is declined by the owner (the setup decides, 03D §3). R10 is decided by the owner (unchanged, 03D §3). R11 is decided by the owner (no step-up on a verdict, 03D §3). R8 is decided by the owner (no exempt field, 03D §5). R5 is decided by the owner (a start-up check that reports, 03D §9). R12 is decided by the owner (a known limit, 03D §5). No candidate is open for the owner. Settled while pm
  moves onto the core: T3 to T5. In the technical design for documents (04D §11), D2 to D7 are
  decided by the orchestrator; D1 is decided by the owner (the parameter `task`), and D8 waits for library PLAN-11.
- **Not verified at a remote tip:** the line references into `plan-marshall-documentation` and `plan-marshall-mcp` were
  read at the local checkouts (`0914074`, `87d378c`).

## What of the INV-02 brief this set does not answer

The owner's decision of 2026-12-21 superseded the brief. What it asked and this set leaves unanswered:

| Brief | State |
|---|---|
| Part A.2, the matrix per transition with DATA and CODE marks, side effects and UI; A.4, the reuse verdict in numbers and the lines that differ per module | partly: 01 §2 and §3 list the workflows and their status, and the numbers are 14 workflow texts in the mock in 2 shapes. There is no per-cell matrix and no count of differing lines |
| Part C.3, one UI contract with pm-web-app (`ActionBar`, `ActMenu`, `ConfirmDialog`) | not answered. The core's `offer` is the shared server-side shape; pm renders no operator links from it yet |
| Question 5, which staged plans change, and PLAN-21 | no running or staged plan of Audit Notary changes (05A §6); the library's plans are 05G §4; PLAN-21 introduced no workflow or state |
| INV-00 §7 and §8: an impact table per plan and sized follow-up plans | 05A §6 names the plans and their overlaps without sizes; the library's and pm's plans are for their own orchestrators |
| Part B, the three options (leave as is, named presets, a richer model), with INV-00's rule that one option is always "leave as is" with its real cost | not answered: the owner's decision chose before the comparison. The only options this set weighs are the core's homes (05C §2) |
| Part C.2, the smallest honest form of "common" (vocabulary, description shape, UI contract, library), each with cost and risk | not answered: the decision chose the library form |
| Question 2, whether the population justifies a preset layer | the numbers are in 01 (2 shapes, 14 texts); no verdict, because the decision replaced presets by the profile |
| Question 3, the minimal workflow description a component carries, and Question 4, the first step worth taking now | replaced by the decision: the description is the unit (03D §3), the first step the core's repository (05C §4) |
| INV-00's form: one result document of about 450 lines, lettered decisions, notes for the other two investigations | not kept: nine pages, numbered questions Q1 to Q19, no notes for INV-01 and INV-03 beyond 05A §6 |
