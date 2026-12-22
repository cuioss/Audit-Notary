# 09 Review findings

The adversarial review of 2026-12-22 and what became of each finding.

**Method.** Two passes.
- **Pass 1** checked the set for correctness, completeness, consistency, duplication and ambiguity. Every statement
  about a repository was checked against its source: pm-mcp-core `c7ae01734`, git-document-repository `fd2eb9e`,
  Audit Notary `7990800e`. The set was also read against itself, against INV-00 and against the INV-02 brief.
- **Pass 2** wrote the architecture of the core (08) from what pass 1 found.

**Result.** About 120 findings. The pages 01 to 07 and the README are rewritten; 08 is new. Six recommendations
changed (§6); they are the owner's to confirm.

## 1. Correctness: statements that were false

| # | The set said | The source says | Fixed in |
|---|---|---|---|
| C1 | stages and deadlines are declared in `stages.yaml` and `deadlines.yaml`, "with today's keys" | they are the keys `stages` and `deadlines` of the one workflow file (`Workflow.java:99`, `staged-documents.adoc:85`, AUN-IR-2); neither file exists | 03 §8, 06 §2 |
| C2 | a numbered kind keeps `.status.yaml`, `.reviews/` and `.tasks/` beside the entry, "all in the entry's finalize path set" | `<number>.reviews/x` and `<number>.tasks/x` belong to no document (`DocumentPaths.java:62-88`) | 03 §7 |
| C3 | a verdict is "signed in the reviewer's name" | every commit is signed by the application's key; the person is the Git author and the `Actor` trailer (GDR-STORE-8, -12, -13) | 02 WF-R5 |
| C4 | an act is recorded "in the trailers" | no trailer carries a transition today; it is library PLAN-15 deliverable 4, a store change | 02 WF-I2, 06 §3 |
| C5 | the store allows "a `main` write of `tasks/` alone" for a frozen document | the store has no freeze and no save of a per-document key onto `main`; readers read the working branch | 03 §7, 06 §3 |
| C6 | the store compares "the content tree, excluding instance paths" | Git has no tree id for a subset; "the store must not know the forms" (`module-structure.adoc:20`) | 03 §4, §5 |
| C7 | the per-attempt step must learn to "write several paths in one commit" | `SaveStep.Edits` does that already; what is missing is a step without a draft change | 06 §3 |
| C8 | the per-attempt step is GDR-STORE-4 | it is GDR-STORE-3; -4 is conflict handling | 02 WF-X1 |
| C9 | the library's lifecycle is `draft → in-review → released` and its default workflow becomes a profile unit "unchanged" | that lifecycle is Audit Notary's; the library's default has four states and six transitions | 01 §2, 06 §2 |
| C10 | the library's vocabulary rule comes from PLAN-15/16 | it is GDR-GEN-6 and ADR-0011 | 02, 06 |
| C11 | ADR-0014 D13 is "superseded (owner, 2026-12-21)" | nothing is recorded in the library; the README's Q13 said the opposite | 06 §4 |
| C12 | `assignee: { role: role:dpo }` | a membership is a team and a role; a role alone names no one. `role:<id>` "(ADR-0013)" cited a library ADR about tags | 03 §6 |
| C13 | guard atoms `doc.may-edit`, `doc.may-approve` registered by the library | the library never interprets a right (ADR-0009, PLAN-15), and a callback inside the step breaks the step's contract | 03 §4 |
| C14 | deadlines are computed as OPEN / MET / MISSED | staged (PLAN-16 deliverable 5); built are due dates only | 01, 03 §8 |
| C15 | a stage is open or completed | three statuses: not applicable, open, completed | 01 W6 |
| C16 | "Who acts: anyone with the right" (library) | the library has no rights | 01 §6 |
| C17 | pm keeps "omitting acts and raising `GUARD_INDETERMINATE` in its own hypermedia" | nothing at HEAD evaluates a link guard at run time; `hypermedia` holds two answer types | 05 §1, 08 §9 |
| C18 | the rule split: "Rules 1–3, 5–7, 9, 11–14 generic" | 13 and 14 are plan rules outside `verify`; 9 is plan except its outcome classes; 1, 2, 3, 6, 11, 12 mix both, in one 3,248-line class | 08 §3.4, 05 §1 |
| C19 | the `incident.pmwf` sketch | not grammar: no frontmatter, no `end` keyword, no `scope document`, no fitting unit type, no `stepped_out` route, no `draft` state | 03 §3 |
| C20 | link ids "have no dot (`01-grammar.adoc:180`)" | the rule is at `:188, 237-238`; an id may hold a colon | removed; the wire id is Audit Notary's (03 §4) |
| C21 | the instance status maps to `WorkflowStatus`: unit, version, state, stack | `WorkflowStatus` has no unit id and no unit version; its frame records the caller, the inverse of the sketch | 03 §7, 08 §3.2 |
| C22 | "pm today keeps a running instance on its version" | for plan scopes only; no migration is ever applied at run time | 03 §9 |
| C23 | "25 files import pm-core's store, 18 its SPI, 6 `workflow.plan`" | those are types, not files: 12, 8 and 1 files | 05 §3 |
| C24 | pm-provider-git has 5 primitives | 4 | 05 |
| C25 | the default units and drift tests of `plan-marshall-mcp` "stay green" | neither exists yet; the measure is pm-workflow's fixtures | 05 §2 |
| C26 | `module-structure.adoc` is pm-mcp-core's | it is in `plan-marshall-documentation`, a third repository | 05 §1 |
| C27 | the core depends on "JDK, jspecify" and "ships the reachability metadata for its own records" | the donor packages use Jackson in three classes; `CuiLogger` needs cui-java-tools; the reflection reads the clients' records | 04 §1, 08 B7 |
| C28 | size: "≈ 26,300" | 26,031; the larger figure counted `hypermedia` | 01 §6 |
| C29 | `config/Action.java`: EDIT, APPROVE | READ, EDIT, APPROVE, ADMINISTER_CATALOGS | 01 §1 |
| C30 | the release is a transition request carrying `CHANGED_SINCE_REVIEW` | it is its own request, `POST /api/v1/releases/{repository}/{id}` | 01 §2, 07 §3 |
| C31 | "SAMM mock: release only" | true of the category file only; the mock's routes and data submit first | 01 |
| C32 | the SAMM scope's lifecycle is "as `category-samm.adoc` states it" | the concept gives it no workflow | 07 §2, Q15 |
| C33 | a new request `GET /api/v1/categories/{category}/workflow` | administration lives under `/api/v1/admin/categories/…`, which already returns the files | 07 §3 |
| C34 | `modules/incidents.yaml` with a top-level `review:` | the module is `incident-reports`; top-level keys are closed; settings sit under `settings:` | 07 §2 |
| C35 | the units and the profile live in the `categories` module | that module is resources only and does not exist yet; a rule set is code | 07 §1 |
| C36 | "PLAN-41 moves `StageActBar`" | PLAN-41 names neither component; the move is RESULT-INV-01's F2, not staged | 07 §4, §6 |
| C37 | WF-T2's source is INV-03; WF-D8's is UC-KND-4; WF-T6's is AUN-MCP-6 | AUN-AUTH-2; new (UC-KND-4 checks schemas only); AUN-MCP-4 fixes three scopes | 02 |
| C38 | "rights keep INV-03's vocabulary … on the element" | that form is an undecided recommendation; rights are per repository today | 03 §5, 07 §3 |
| C39 | W8 to W14 are MOCK only; W7's final report is chained from awareness | all are specified too; the final report is due a month after the notification was sent | 01 §3 |
| C40 | the default variants are "migration defaults" | no installation exists; they are a change of behaviour | 07 §2 |

## 2. Completeness: what was missing

| # | Missing | Fixed in |
|---|---|---|
| M1 | The finalize guard did not re-check mandatory fields and stages, although saves and stage reopens are allowed during review | 03 §3 |
| M2 | Saves were not acts anywhere, although "one act is one runtime step" | 03 §3 |
| M3 | How a guard atom reads review records, tasks and the actor: the guard context held none of them | 08 §3.3 (the subject) |
| M4 | How a pure action returns "files to write": pm's primitive contract has no such thing | 08 §3.3 (effects) |
| M5 | How a module setting reaches "written-out arguments" in a unit that is code | 03 §3 (the unit builder), §9 |
| M6 | A changed variant and the documents already in review | 03 §9 (literal arguments are re-read) |
| M7 | Determinism: pm's engine draws ids and timestamps on every advance, so a re-run differs | 08 B5, 03 §4 |
| M8 | The stale-act check: pm's act names its state; the sketch dropped it | 02 WF-X7 |
| M9 | pm's pending condition blocks every advance, against WF-X3 | 08 §3.3 |
| M10 | The grammar's closed vocabularies: unit types, relations, frontmatter keys, `stepped_out`, the implicit `step_out` | 08 §4 |
| M11 | pm's plan clauses and header lines, and plain `job`, beside the four step kinds named | 08 §4, 05 §1 |
| M12 | A save and a finalize are not atomic; an act without a content change needs a draft today | 03 §4, 06 §3 |
| M13 | The revision the releaser saw (`CHANGED_SINCE_REVIEW`) had no place in the new flow | 03 §4 |
| M14 | Library plans not named: PLAN-10, -11, -14, -19, -20, -24; documents not named: `messaging.adoc`, GDR-FORMS-2, ADR-0004, GDR-GEN-1/-2/-5 | 06 §4, 04 §2 |
| M15 | ADR-0014's rejected alternative "stored tasks" and its reason | 02 WF-T8, 06 §4 |
| M16 | The library rules a new module meets (module name, enforcer pattern, `git-testing`, scope statement, release together) | 04 §2 |
| M17 | Licence and artifact flow: proprietary code, "never released", to Apache-2.0 on Maven Central | 04 §3, Q14 |
| M18 | Three more hard-coded submit ids; the inconsistent id prefix | 01 §5, 07 §4 |
| M19 | AUN-AUTH-2 changes with verdicts; the Token Sheriff caveat for step-up; the rest-api row rule | 07 §3 |
| M20 | Pages, wire shapes and tests not listed: `mcp-server.adoc`, `configurable-content.adoc`, `data-protection.adoc`, `HistoryLine.kind`, `DueItem.lens`, `document-transitioned`, the e2e specs | 07 §3, §5, §6 |
| M21 | What AN-WF-3 depends on besides the library; PLAN-22 is defined as the epic's last plan | 07 §6 |
| M22 | W10, W12, W13 are task-shaped and stay unmodelled; a task belongs to a document | 02 §8 |
| M23 | Stage verification after `rejected`; who creates the task and when | 03 §8 |
| M24 | The INV-02 brief's unanswered parts | README |

## 3. Consistency: where the set contradicted itself

| # | Contradiction | Resolved as |
|---|---|---|
| K1 | Q5 "modules: free" against WF-R1 and "review as a module setting" | both held to the profile (Q5) |
| K2 | `separate-releaser`: "neither author nor reviewer", but its atom checked the reviewer only | the variant is deferred (Q16); one argument remains |
| K3 | Q11: the library ships the review unit "so that review holds for every writer", but the profile that demands it is Audit Notary's | stated: the library guarantees independence and the count; the profile is the application's |
| K4 | the library "never says release", yet its unit had the exit `released`, the argument `releaser`, the task kind `release-request` and the offer field `release` | library names throughout; Audit Notary maps at its boundary |
| K5 | WF-L4 (no Git in the core) against "the core gains loading a unit at a configuration commit" | no old version is ever loaded (03 §9) |
| K6 | "StatusExtension: none for documents" against a `config:` field in the document status | both removed: the core has no extension, the status no `config` |
| K7 | 03 §2 "listed in 04 §2" and 04 §2 "listed in 03 §2" | 08 owns the core's contents |
| K8 | "the only event is the act" against task and stage writes | stated: three kinds of write (03 §4, §6, §8) |
| K9 | the reason key `workflow.reason.*` and the refusal codes named different things for one fact | one table (03 §4) |
| K10 | the wire id `incident.finalize` against "Audit Notary says release" and the existing `<x>.release` | ids keep their names (03 §4) |
| K11 | 06 step 2 needed what step 3 delivered | reordered (06 §5) |
| K12 | H3 "for no gain" against the library's ADR-0004 revisit trigger | 04 §2 |
| K13 | pm-core's SPI moves to the core, against pm's rule that providers never see engine internals | 08 B3 |

## 4. Ambiguity

| # | Ambiguous | Now |
|---|---|---|
| A1 | *verdict* for a guard's answer and for a reviewer's | grant; verdict |
| A2 | *author* (library: the Git author of any commit) | editor |
| A3 | task *kind*, a fourth use of the word | type |
| A4 | task `subject`: "a JSON Pointer, a stage id, or empty" in one string | `{ stage, pointer }` |
| A5 | "a module's unit is code" | lifecycle in code, variant as a setting, the unit built |
| A6 | `to` of an act inside the called unit | the document state |
| A7 | "tree id" of the content | a computed digest |
| A8 | W1 (a workflow), AN-W1 (a plan), the paused session's W1 | the plans are AN-WF-1 to -3 |
| A9 | terms of `terms.adoc`: configuration repository, element, numbered kind, category editor, tag for a version | configuration area, content element, numbered document type, document category view, version |
| A10 | ADR numbers without a repository (ADR-0007 exists in two) | each names its repository |

## 5. Duplication

| # | Duplicated | Now |
|---|---|---|
| D1 | the variants with their arguments in 02, 03 and 07 | meaning in 02; arguments in 03; initial values in 07 |
| D2 | the core's contents and SPIs in 03 §2, 04 §1–§2 and 05 | 08 |
| D3 | "narrows, never grants" five times; the rights rule three times | WF-T2; 03 §5, referenced from 07 |
| D4 | the release order in 04, 05 and 06 | 04 §4; the clients keep their own steps |
| D5 | the 48 broken links, and PLAN-40 already fixing one | 01 §5 states it; 07 §5 fixes 47 |
| D6 | a task state machine written by hand beside a generic one | kept on purpose and said so: three fixed states, no guard beyond a right (03 §6) |

## 6. Recommendations that changed

| Question | Before | Now | Why |
|---|---|---|---|
| Q2 home | git-document-repository | a repository of its own | M16, K12 |
| Q5 profile | categories held, modules free | both held | K1; no type needs another graph |
| Q10 agents | may create review and release requests | `request_release` only | a fourth scope with no current case |
| Q16 variants | four, one deferred | the owner's three | K2; INV-00: no element without a current case |
| pm-core's SPI and status | move into the core | stay; pm-workflow adapts | K13, C18, M3–M11 |
| instance layout | files beside the document | one reserved directory, with library PLAN-11 | C2; a `status` property collides |

## 7. Left open

- **Not verified by this review:** line references into `plan-marshall-mcp` and `plan-marshall-documentation` were read
  at the local checkouts (`9a167c2`, `0914074`), which may not be at their remote tips.
- **Unproven by design:** P1 to P4 of 08 §11. No reading of the code can show them; the proof of cut does.
- **Carried as questions:** Q7 (evidence after a frozen finalize), Q15 (the SAMM scope), Q17 (who verifies a stage),
  Q18 (a failed proof).
