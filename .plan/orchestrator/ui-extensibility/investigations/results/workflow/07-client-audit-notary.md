# 07 Client: Audit Notary

**Goal:**
- Every document type that has a workflow runs on git-forms and `document.review`.
- Review variants, verification and tasks reach the REST API, the MCP server and the web app.

## 1. What changes, by layer

```
 doc/            a new ADR, a concept, specs, use cases, terms          ◄── first: no code needed
 web-mock/       unit texts replace the workflow.yaml texts; acts with granted/reason; review and task fixtures
 web-app/        offered acts with their grants; tasks; review evidence; the workflow form of a document category
 audit-notary/   package service: the unit builder and the document profile (code); offer, acts, tasks;
                 the access-check callback. New dependencies: git-forms, workflow-core (owner approval)
 categories/     the planned resources-only module (AUN-GEN-1): no unit file of a module's type is needed,
                 because Audit Notary builds those units (03 §3)
```

The document profile is code, so it cannot live in `categories` ("resources, not code",
`architecture-and-modules.adoc:57-62`), and only `service` may depend on a library package (`:221`).

## 2. The document types

**The review variant of a module's document type is a module setting** (WF-D6; Audit Notary ADR-0007: no hidden
default). It is written in full under `settings:`, the only place a module file admits it (the top-level keys are
closed, `configuration.adoc:382-427`):

```yaml
# modules/incident-reports.yaml
settings:
  review:
    incident: four-eyes               # alone | four-eyes | six-eyes
```

It is the first setting of `threat-models`, `incident-reports` and `isms`, which declare none today. ONCE or MANY is
code. A document category writes both into its unit through the form.

| Document type | Lifecycle | Proposed initial variant |
|---|---|---|
| SAMM assessment | ONCE | `alone` |
| SAMM scope | **no workflow**: saved like a document, never frozen (`concepts/category-samm.adoc:294-296`, provisional). No unit, no variant (Q15) | — |
| incident | ONCE | `four-eyes` |
| threat model | MANY | `alone` |
| policy, ISMS scope, audit report | MANY | `four-eyes` |
| management review | MANY | `alone` |
| risk (a numbered document type) | MANY | `four-eyes` |
| mock document categories (`test-note`, `meeting-minutes`, `supplier-assessment`, `access-review`) | as configured | the form's default is `alone` |

- **The initial variants are proposals, and a change of behaviour.** Today every type is `alone`. No release and no
  installation exists, so nothing migrates.
- **Stage verification** is declared per stage with a team and a role (03 §8). Roles are content of the installation:
  the mock's role catalog has no `dpo`, so no role is shipped as a default. Which stage is verified is a module setting
  as well (Q17). `staged-documents.adoc:266-267` holds a related open question, a right of its own for completing a
  stage, which this does not answer.

## 3. REST API and MCP

Every new request gets its row in `rest-api.adoc`, marked `SPECIFIED` or `PROVISIONAL`, before the mock or a screen
uses it.

| Request | Change |
|---|---|
| document read, `transitions[]` | each act gains `granted` (`yes` / `no` / `unknown`) and `reason`; the verdict acts appear as acts (`<prefix>.approve`, `<prefix>.changes`), and so does `<prefix>.withdraw`. The ids keep today's prefixes (03 §4) |
| `POST /api/v1/documents/{repository}/{id}/transitions/{act}` | carries the state the act was offered in and `params` (the note); new refusals `SAME_PERSON`, `REVIEW_MISSING`, `CHANGES_REQUESTED`, and a stale-state refusal |
| `POST /api/v1/releases/{repository}/{id}` | **stays the release request.** It performs the act `finalize` of the review unit, carries the revision the releaser saw and keeps `CHANGED_SINCE_REVIEW`; it gains `REVIEW_MISSING` and `CHANGES_REQUESTED` |
| `GET …/{document}/reviews` | new: the review records of the current version |
| `GET …/{document}/tasks`, `POST …/{document}/tasks` | new: list; create a review, verification or action task. A release request is created by an agent only (AUN-GEN-2, Decided Lifecycle 13: "a release request is no web request") |
| `POST …/{document}/tasks/{task}/done`, `…/cancel` | new; a review task is done through its verdict act, not here |
| `POST …/stages/{stage}/complete` | creates the verification task where the stage declares `verify` |
| `GET /api/v1/due` | gains the kind `task`: own tasks and role tasks, overdue first. `DueItem.lens` is a closed set and grows with it. The kind `review` keeps its two meanings today (in review; periodic review due) |
| release requests (UC-DOC-8) | stored as tasks, assigned to the agent's user (AUN-MCP-6). This answers open question 4 of `mcp-server.adoc`, and AUN-GEN-3's "pending release requests: from the index" |
| `GET /api/v1/admin/categories/{category}` | already returns the definition files; the workflow text becomes the unit text, and the generated diagram joins it |
| `GET /api/v1/admin/categories/{category}/compatibility` | gains the migration report of a draft (03 §9) |
| history and events | `HistoryLine.kind` is a closed set (`create`, `save`, `submit`, `release`, `complete`, `reopen`) and gains the verdicts, withdraw and task writes; the event `document-transitioned` covers "a submit and a release" today and is widened |
| equivalence (WF-X5) | every new request has its MCP tool or a stated reason why not, with an AUN-GEN-2 equivalence test |
| MCP | `list_tasks`; no tool completes a review or a verification (WF-T6). No `request_review`: it would need a fourth agent scope (Q10) |

**Rights.** Built today: per repository, `read`, `edit`, `approve` and the administer rights. Per content element is
Audit Notary ADR-0008, unbuilt; the form `audit-notary:<content element>:<action>` is RESULT-INV-03's recommendation,
with its owner decisions open. This set uses the three actions and no more:
- **Acts:** an act needs `edit`; a finalize and a verdict need `approve`. Adding the verdict changes AUN-AUTH-2 and
  the Javadoc of `config/Action.java` (03 §5).
- **Creating a task** needs `edit`.
- **Doing a task** needs `read` plus the type's right (03 §6), and being its assignee or holding its role.
- **Step-up** stays Token Sheriff's (Audit Notary ADR-0004, `AGENTS.md`): the act attribute says *whether* an act
  needs it; nothing here gives the session store, the login service or the request gate a new capability.

## 4. Web app (through `/audit-notary-design`)

| Piece | Change |
|---|---|
| states | `type WorkflowState` (`types.ts:505`) unchanged: draft, in review, released |
| `TransitionBar` | renders every offered act: `granted: no` disabled with its reason, `unknown` as "cannot tell right now", verdict acts with a note dialog |
| `AssessmentSheet`, `incidents/model.ts`, `threats/model.ts`, `isms/risks.ts` | drop their hard-coded submit ids and render the offered acts |
| `StageTabs` / `StageActBar` | stage verification shown. Moving `StageActBar` into the generic view is RESULT-INV-01's proposed plan F2, which is not staged |
| document sheet | a task panel: open tasks, ask for a review, ask for a verification, add an action |
| release page (`ReleaseFlow`) | the review records of this revision, and how many are still missing |
| Due (`DueView`) | task items |
| document category view | a workflow form (ONCE or MANY, variant, stages to verify), the unit text read-only and a generated diagram; the activation shows the migration report |
| module settings | the review variant per document type |
| texts | the act texts stay in each category's `messages_*.properties` (`category.<category>.transition.<id>`); the refusal reasons get one shared catalogue |

## 5. Documentation

Loads the documentation skills first (`AGENTS.md`). PLAN-22's rule binds every page: no change-history prose.

| Page | Change |
|---|---|
| a new ADR | workflows run on the shared workflow core; the document profile; review as a module setting |
| `doc/concepts/workflows-and-tasks.adoc` | new: units, acts, review variants, review records, tasks, the instance in Git |
| `doc/concepts/staged-documents.adoc` | where stages and deadlines are declared; stage verification |
| `doc/concepts/category-incident-reports.adoc` | the boundary "the live communication does not belong in Git": an action task is an accountability record for follow-ups, not live coordination (Q6) |
| links to the library | 48 links in 13 pages point to the library's `doc/specification/`; all targets are in `doc/requirements/`. PLAN-40 deliverable 1 fixes one; the remaining 47 are fixed here |
| `doc/specification/architecture-and-modules.adoc` | AUN-GEN-1: the category files (unit, the stages-and-deadlines file); the new dependencies |
| `doc/specification/configuration.adoc`, `doc/concepts/configurable-content.adoc` | the module setting `review`; the contract rows for a document category's workflow files |
| `doc/specification/rest-api.adoc` | the requests of §3; Decided Lifecycle 6 and 13 |
| `doc/specification/authentication.adoc` | AUN-AUTH-2 (a verdict needs `approve`); AUN-AUTH-4 (step-up comes from the act attribute) |
| `doc/specification/mcp-server.adoc` and its concept; `doc/use-cases/08-agents.adoc` | release requests are tasks; `list_tasks` |
| `category-*.adoc` (specification and concept) | the lifecycle and the variant per type; the state leaves `document.yaml` (AUN-SAMM-4, `category-threat-models.adoc:28`); AUN-ISMS-2 ("one file per entry") against the entry directory of library PLAN-11 |
| `doc/use-cases/02-documents.adoc` | UC-DOC-6/7/8/9 revised; new: ask for a review, give a verdict, work on a task |
| `doc/use-cases/06-incidents.adoc`, `09-categories.adoc` | verify a stage or a claim; follow-ups after the release; UC-KND-4 with the migration check |
| `doc/specification/data-protection.adoc`, `testing.adoc`, `web-app.adoc` | pseudonyms and free text in tasks and review records (AUN-DP-3, AUN-DP-5); the new tests; the new views |
| `doc/concepts/terms.adoc`, `doc/README.adoc` | unit, act, verdict, review record, task, task type; the index |

## 6. Plans (Audit Notary side)

```
 AN-WF-1 documentation (§5)             docs only
 AN-WF-2 mock + web app (§3 mock, §4)   after AN-WF-1
 AN-WF-3 server (§3)                    after the library's steps 1–6 (06 §5) and its release (04 §4)
```

- **Before AN-WF-1:** the owner's answers to the open questions of the README, and the proof of cut (04 §4, step 1).
  Documentation of a design whose core is unproven is written twice.
- **Where they sit in the epic is the orchestrator's decision.** PLAN-22 is by its own definition the last plan of the
  epic `ui-extensibility`, so AN-WF-1 to -3 either run before it or belong to a successor epic. AN-WF-1 overlaps
  PLAN-08 (running), PLAN-40 and PLAN-22 (staged) on `doc/`.
- **AN-WF-2** overlaps RESULT-INV-01's F1 and F2 (the generic view, `StageActBar`) and PLAN-41 deliverable 1. F1 to
  F4 and RESULT-INV-03's R1 to R4 are held by a paused orchestrator session and are not staged.
- **AN-WF-3 depends on more than the library.** The server has no document service, no MCP package, no configuration
  area, no rights per content element and no `categories` module today. Those come first, through their own plans.
- **Also touched by AN-WF-2 and -3:** the e2e specs (`documents-release`, `incidents`, `incidents-release`, `samm`,
  `isms`, `threat-models`, the sweeps), the scenario profiles of the mock, the audit records (AUN-GEN-5, AUN-MCP-7),
  the native reflect configuration.
- **No running plan changes.** PLAN-08 is running. PLAN-22, PLAN-40 and PLAN-41 are staged and keep their scope.
- **Emission:** AN-WF-1 to -3 go through the orchestrator's surface check.
