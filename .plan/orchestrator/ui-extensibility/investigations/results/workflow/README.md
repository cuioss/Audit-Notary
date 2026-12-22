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
version (03C §9). The extraction is a redesign of pm's seams with pm's code as the donor, proven inside pm-mcp-core
before anything else moves (04 §4). It also publishes proprietary code as open source, which the owner has decided
(Q14).

## The picture

| Drawn | Where |
|---|---|
| the core, its clients and what each supplies | 03C §2 |
| one act, from the request to the commit | 03D §4 |
| the order in which the repositories move | 04 §4 |

## The documents

The requirements and the specification exist once per module, so that each module can be read and built on its own:

| | Core (`workflow-core`, the new module and repository) | Documents (git-forms, Audit Notary) | pm (pm-workflow) |
|---|---|---|---|
| **Requirements** | [02C](02C-requirements-core.md): `WFC-*`, B1 to B8 | [02D](02D-requirements-documents.md): `WFD-*` | [02P](02P-requirements-pm.md): `WFP-*` |
| **Specification** | [03C](03C-specification-core.md): what the core models and never models; the dialect | [03D](03D-specification-documents.md): units, the act, review, tasks, the instance in Git | [03P](03P-specification-pm.md): what changes in pm-workflow, the proof of cut |
| **Home and changes** | [04](04-module-structure.md): repository, dependencies, licence, the order of the repositories | [06](06-client-git-document-repository.md): the library; [07](07-client-audit-notary.md): Audit Notary | in 03P |

[01](01-current-state.md) is the evidence all of them cite: what exists today, built, mock, specified or staged.

Read a column from top to bottom. The core comes first: 02D and 02P name the core requirement each of theirs rests
on, and 02C §11 maps the identifiers of the earlier undivided list.

## The owner's decisions on the questions

Decided on 2026-12-22. The pages cite a decision by its number.

| # | Question | Decision | Where |
|---|---|---|---|
| Q1 | One text format: the core's line DSL, YAML, or one tree read from both? | the DSL. Its vocabulary is pm's and closed today; the dialect opens it | 03D §2, 03C §4 |
| Q2 | Home of the core: git-document-repository, or a repository of its own? | a repository of its own | 04 §2 |
| Q3 | Stages: a library concept that a guard reads, or parallel regions in the core? | a library concept read by a guard | 03D §8 |
| Q4 | Who owns the task record: the library or Audit Notary? | the library (git-forms); Audit Notary gives each type its meaning and the UI | 03D §6 |
| Q5 | Is a document category held to the document profile? Is a module held to it too? | both are held. The category editor needs a form and no text field for units | 03D §3 |
| Q6 | Tasks and the ticket system | a task is an accountability record with an optional issue id; nothing is synchronised; it is not for live coordination | 03D §6, 07 §5 |
| Q7 | Verification after the release of a frozen type: where is it recorded? | as task writes on the document's branch, exempt from the frozen rule (an amendment of library PLAN-16). They reach neither `main` nor a version; there is no further "evidence version" | 03D §7 |
| Q8 | The "changes requested" verdict: back to draft, or stay in review? | stay in review | 03D §3 |
| Q9 | Do review variants apply to configuration and category changes? | not now | 02D §8 |
| Q10 | Agents: may they ask for a review as well as a release? | yes: `request_review` beside `request_release`, under a fourth agent scope. An agent never gives a verdict and never completes a verification | 02D §6, 03D §6, 07 §3 |
| Q11 | Who ships the review unit and the guard atoms? | the library, so that independence and the count hold for every writer; its unit names the rights as tokens it never interprets. Audit Notary ships the document profile and builds the units | 03D §3 |
| Q12 | The review variant of a module's document type: code, or a module setting? | a module setting under `settings:`, written in full (Audit Notary ADR-0007) | 07 §2 |
| Q13 | The library decisions this set supersedes or amends: ADR-0014 D13, D15, D16 and its rejected alternative "stored tasks"; GDR-INBOX-6; GDR-STORE-3, -13; GDR-FORMS-2, -3, -5, -6, -7, -9, -11; PLAN-09, -10, -11, -14, -15, -16, -19, -20, -24 re-scoped | confirmed. Nothing is recorded in the library yet: its orchestrator records them when the library's work starts | 06 §4, §5 |
| Q14 | Licence and artifact flow: the donor code is proprietary and its repository "never released" | the core is published as Apache-2.0 on Maven Central | 04 §3 |
| Q15 | The SAMM scope has no workflow by its concept, while AUN-GEN-1 gives every document type one | it stays without workflow and without variant; WFD-R1 covers the types that have a workflow | 07 §2 |
| Q16 | Variants beyond the three: a releaser who is neither editor nor reviewer; approvals by named roles | deferred: no document type needs them | 02D §8 |
| Q17 | Stage verification: which stage, and by which team and role? | a module setting; no role is shipped as a default | 03D §8, 07 §2 |
| Q18 | If the proof of cut fails | the decision "one core" returns to the owner; the library and Audit Notary start nothing before the proof | 04 §4, 03C §11 |
| Q19 | The architecture decisions A1 to A3 of 03C §11 | all three accepted | 03C §11 |

## Left open

- **Unproven by design:** the proof obligations P1 to P4 of 03C §11. No reading of the code can show them; the proof of
  cut does (04 §4).
- **Not decided:**
  - the initial review variant of each document type, which 07 §2 proposes;
  - the name of the core's repository (04 §2);
  - the name of the reserved instance directory, set together with library PLAN-11 (03D §7; working name `gdr/`);
  - the owner's approval of the new dependency edges, `workflow-core` in git-forms included. Q13 does not cover it
    (04 §4, 06 §4).
- **Not designed:**
  - who checks the open documents before a library or an Audit Notary release that changes a shipped or built unit
    (03D §9);
  - the shape of the module setting for stage verification (07 §2);
  - the name of the fourth agent scope and the wording of AUN-MCP-4 with it (07 §3);
  - where the result guard on a call's routes lives (03C §3.1, P1);
  - what happens to an open review task when the document is finalized without its verdict (03D §6);
  - how the review records of an earlier version of a MANY type are told from those of the current one (03D §5,
    07 §3);
  - whether a MANY type may be saved, and so reopened, while its finalize is incomplete (03D §4).
- **Not verified at a remote tip:** the line references into `plan-marshall-documentation` and `plan-marshall-mcp` were
  read at the local checkouts (`0914074`, `87d378c`).

## What of the INV-02 brief this set does not answer

The owner's decision of 2026-12-21 superseded the brief. What it asked and this set leaves unanswered:

| Brief | State |
|---|---|
| Part A.2, the matrix per transition with DATA and CODE marks, side effects and UI; A.4, the reuse verdict in numbers and the lines that differ per module | partly: 01 §2 and §3 list the workflows and their status, and the numbers are 14 workflow texts in the mock in 2 shapes. There is no per-cell matrix and no count of differing lines |
| Part C.3, one UI contract with pm-web-app (`ActionBar`, `ActMenu`, `ConfirmDialog`) | not answered. The core's `offer` is the shared server-side shape; pm renders no operator links from it yet |
| Question 5, which staged plans change, and PLAN-21 | no running or staged plan of Audit Notary changes (07 §6); the library's plans are 06 §4; PLAN-21 introduced no workflow or state |
| INV-00 §7 and §8: an impact table per plan and sized follow-up plans | 07 §6 names the plans and their overlaps without sizes; the library's and pm's plans are for their own orchestrators |
| Part B, the three options (leave as is, named presets, a richer model), with INV-00's rule that one option is always "leave as is" with its real cost | not answered: the owner's decision chose before the comparison. The only options this set weighs are the core's homes (04 §2) |
| Part C.2, the smallest honest form of "common" (vocabulary, description shape, UI contract, library), each with cost and risk | not answered: the decision chose the library form |
| Question 2, whether the population justifies a preset layer | the numbers are in 01 (2 shapes, 14 texts); no verdict, because the decision replaced presets by the profile |
| Question 3, the minimal workflow description a component carries, and Question 4, the first step worth taking now | replaced by the decision: the description is the unit (03D §3), the first step the proof of cut (04 §4) |
| INV-00's form: one result document of about 450 lines, lettered decisions, notes for the other two investigations | not kept: nine pages, numbered questions Q1 to Q19, no notes for INV-01 and INV-03 beyond 07 §6 |
