# 05A Rollout: Audit Notary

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
                 because Audit Notary builds those units (03D §3)
```

The document profile is code, so it cannot live in `categories` ("resources only",
`architecture-and-modules.adoc:58-62`), and only `service` may depend on a library package (`:221`).

## 2. The document types

**The review variant of a module's document type is a module setting** (WFD-D6; Audit Notary ADR-0007: no hidden
default). It is written in full under `settings:`, the only place a module file admits it (the top-level keys are
listed at `configuration.adoc:382-427`, and an unknown key is refused, `:505`):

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

- **The initial variants are proposals, not decided, and a change of behaviour.** Today every type is `alone`. No
  release and no installation exists, so nothing migrates.
- **Stage verification** is declared per stage with a team and a role (03D §8). Roles are content of the installation:
  the mock's role catalog has no `dpo`, so no role is shipped as a default. Which stage is verified is a module setting
  as well (Q17); its shape is not designed here. The stages file of a module's type is a resource without `verify`:
  Audit Notary adds the `verify` entries from the setting when it hands the definition to git-forms, as it builds
  the unit. `staged-documents.adoc:266-267` holds a related open question, a right of its own for completing a
  stage, which this does not answer.

## 3. REST API and MCP

Every new request gets its row in `rest-api.adoc`, marked `SPECIFIED` or `PROVISIONAL`, before the mock or a screen
uses it.

| Request | Change |
|---|---|
| document read, `transitions[]` | each act gains `granted` (`yes` / `no` / `unknown`) and `reason`; the verdict acts appear as acts (`<prefix>.approve`, `<prefix>.changes`), and so does `<prefix>.withdraw`. The ids keep today's prefixes (03D §4) |
| `POST /api/v1/documents/{repository}/{id}/transitions/{act}` | carries the document state the act was offered in and `params` (the note, and for a verdict the review task it answers); a verdict also carries the revision shown (03D §4). New refusals: `SAME_PERSON`, `REVIEW_MISSING`, `CHANGES_REQUESTED`, `CHANGED_SINCE_REVIEW` and `STALE_STATE` |
| `POST /api/v1/releases/{repository}/{id}` | **stays the release request.** It performs the act `finalize` of the review unit and gains `REVIEW_MISSING` and `CHANGES_REQUESTED`. New: its body carries the revision the releaser saw; the document state it was offered in is always `in-review`. Today it names none and the mock answers `CHANGED_SINCE_REVIEW` by its state (`rest-api.adoc:656`, Decided Lifecycle 14); this is the field the scenario `change-reviewed-revision` waits for. Repeated after a failed finalize, it resumes it (03D §4) |
| `GET …/{document}/reviews` | new: the review records of the current version |
| `GET …/{document}/tasks`, `POST …/{document}/tasks` | new: list; create a review, verification or action task. An agent creates a review task only. A release request is created by an agent only (AUN-GEN-2, Decided Lifecycle 13: "a release request is no web request") |
| `POST …/{document}/tasks/{task}/done`, `…/cancel` | new; a review task is done through its verdict act, not here |
| `POST …/stages/{stage}/complete`, `…/reopen` | where the stage declares `verify`: complete creates the verification task, reopen cancels the open one (03D §8) |
| `GET /api/v1/due` | gains the kind `task`: own tasks and role tasks, overdue first. `DueItem.lens` is a closed set and grows with it. The kind `review` keeps its two meanings today (in review; periodic review due) |
| release requests (UC-DOC-8) | stored as tasks, assigned to the agent's user (AUN-MCP-6). This answers open question 4 of `mcp-server.adoc`, and AUN-GEN-3's "pending release requests: from the index" |
| `GET /api/v1/admin/categories/{category}` | already returns the definition files; the workflow text becomes the unit text, and the generated diagram joins it |
| `GET /api/v1/admin/categories/{category}/compatibility` | gains the migration report of a draft (03D §9) |
| the administration view (a new request under `/api/v1/admin`) | the report of the start-up check: the open documents whose state has no target in the unit of the running release (03D §9). The check blocks nothing. `GET /api/v1/status` stays as it is: it needs no login |
| history and events | `HistoryLine.kind` is a closed set (`create`, `save`, `submit`, `release`, `complete`, `reopen`) and gains the verdicts, withdraw and task writes; the event `document-transitioned` covers a submit and a release today (`types.ts:470`) and is widened |
| equivalence (WFD-X5) | every new request has its MCP tool or a stated reason why not, with an AUN-GEN-2 equivalence test |
| MCP | `list_tasks`; `request_review`, which creates a review task for a person or a role under a fourth agent scope (Q10; AUN-MCP-4 fixes three today). No tool gives a verdict or completes a verification (WFD-T6) |

**Rights.** Built today: per repository, `read`, `edit`, `approve` and `administer-catalogs`. Per content element is
Audit Notary ADR-0008, unbuilt; the form `audit-notary:<element>:<action>` is RESULT-INV-03's recommendation, with
its owner decisions open. This set uses the three actions and no more:
- **Acts:** the right of each act is 03D §3, and the reasoning 03D §5. The verdict's `approve` changes AUN-AUTH-2 and
  the Javadoc of `config/Action.java`.
- **Creating a task** needs `edit`; an agent needs its scope and its user's `edit`. Doing one: 03D §6.
- **Step-up** stays Token Sheriff's (Audit Notary ADR-0004, `AGENTS.md`): the act attribute says *whether* an act
  needs it; nothing here gives the session store, the login service or the request gate a new capability.

## 4. Web app (through `/audit-notary-design`)

| Piece | Change |
|---|---|
| states | `type WorkflowState` (`types.ts:505`) unchanged: draft, in review, released |
| `TransitionBar` | renders every offered act: `granted: no` disabled with its reason, `unknown` as "cannot tell right now", verdict acts with a note dialog |
| `AssessmentSheet`; `lib/incidents/model.ts`, `lib/threats/model.ts`, `lib/isms/risks.ts` | `AssessmentSheet` sends an offered act instead of `samm.submit`; `IncidentSheet` takes its reason text from the offered act's `reason`; the three constants go |
| `StageTabs` / `StageActBar` | stage verification shown. Moving `StageActBar` into the generic view is RESULT-INV-01's proposed plan F2, which is not staged |
| document sheet | a task panel: open tasks, ask for a review, ask for a verification, add an action |
| release page (`ReleaseFlow`) | the review records of this revision, and how many are still missing |
| Due (`DueView`) | task items |
| category editor (`/categories/{category}/edit`) | a workflow form (ONCE or MANY, variant, stages to verify), the unit text read-only and a generated diagram; the activation shows the migration report. The workflow is a definition file, and definition files stay in that editor (`configurable-content.adoc:920-923`) |
| module settings | the review variant per document type; the stages to verify, with team and role |
| texts | the act texts keep the key `category.<category>.transition.<id>`: in a document category's `messages_*.properties`, and for the modules in the web app's catalogue, where they are today. SAMM has no such key yet (it uses `samm.submit`) and gains them. The refusal reasons get one shared catalogue |

## 5. Documentation

Loads the documentation skills first (`AGENTS.md`). PLAN-22's rule binds every page: no change-history prose.

| Page | Change |
|---|---|
| a new ADR | workflows run on the shared workflow core; the document profile; review as a module setting |
| `doc/concepts/workflows-and-tasks.adoc` | new: units, acts, review variants, review records, tasks, the instance in Git |
| `doc/concepts/staged-documents.adoc` | where stages and deadlines are declared; stage verification |
| `doc/concepts/category-incident-reports.adoc` | the boundary "the live communication does not belong in Git": an action task is an accountability record for follow-ups, not live coordination (Q6) |
| links to the library | 48 links in 13 pages point to the library's `doc/specification/`; PLAN-40 deliverable 1 fixes one; the remaining 47 are fixed here, the dead anchor of `configuration.adoc:333` included (01 §5) |
| `doc/specification/architecture-and-modules.adoc` | AUN-GEN-1: the category files (unit, the stages-and-deadlines file), and that a document type may have no workflow (Q15); the new dependencies |
| `doc/specification/configuration.adoc`, `doc/concepts/configurable-content.adoc` | the module setting `review`; the contract rows for a document category's workflow files |
| `doc/specification/rest-api.adoc` | the requests of §3; Decided Lifecycle 6, 13 and 14 |
| `doc/specification/authentication.adoc` | AUN-AUTH-2 (a verdict needs `approve`); AUN-AUTH-4 (step-up comes from the act attribute) |
| `doc/specification/mcp-server.adoc` and its concept; `doc/use-cases/08-agents.adoc` | release requests are tasks; `list_tasks`; `request_review` and the fourth scope (AUN-MCP-4, AUN-MCP-2) |
| `category-*.adoc` (specification and concept) | the lifecycle and the variant per type; the state leaves `document.yaml` (AUN-SAMM-4, `category-threat-models.adoc:28`); AUN-ISMS-2 ("one file per entry") against the entry directory of library PLAN-11 |
| `doc/use-cases/02-documents.adoc` | UC-DOC-6/7/8/9 revised; new: ask for a review, give a verdict, work on a task |
| `doc/use-cases/06-incidents.adoc`, `09-categories.adoc` | verify a stage or a claim; follow-ups after the release; UC-KND-4 with the migration check |
| `doc/specification/data-protection.adoc`, `testing.adoc`, `web-app.adoc` | pseudonyms in tasks and review records (AUN-DP-3), with the known limit that a finalized version loses a reviewer's name with the erasure (03D §5); the free-text hint on `title` and `note` (AUN-DP-5); the new tests; the new views |
| `doc/concepts/terms.adoc`, `doc/README.adoc` | unit, act, verdict, review record, task, task type; the index |

## 6. Plans (Audit Notary side)

```
 AN-WF-1 documentation (§5)             docs only
 AN-WF-2 mock, then web app (§3, §4)    after AN-WF-1; two pull requests
 AN-WF-3 server (§3)                    after the library's steps 1–6 (05G §5), on its snapshots;
                                        Audit Notary's release waits for the library's (05C §4, steps 3 and 4)
```

- **AN-WF-1 and AN-WF-2 wait for nothing.** They use no artifact of the core or of the library. No proof precedes the
  work (Q18), so a finding made while the core is built may change a page that is already written.
- **Where they sit in the epic is the orchestrator's decision.** PLAN-22 is by its own definition the last plan of the
  epic `ui-extensibility`, so AN-WF-1 to -3 either run before it or belong to a successor epic. AN-WF-1 overlaps
  PLAN-08 (running), PLAN-40 and PLAN-22 (staged) on `doc/`.
- **AN-WF-2** overlaps RESULT-INV-01's F1 and F2 (the generic view, `StageActBar`) and PLAN-41 deliverable 1. F1 to
  F4 and RESULT-INV-03's PLAN-R1 to PLAN-R4 are held by a paused orchestrator session and are not staged. The same
  session holds a W1, the follow-up plan of the replaced RESULT-INV-02: AN-WF-1 to -3 replace it.
- **AN-WF-3 depends on more than the library.** The server has no document service, no MCP package, no configuration
  area, no rights per content element and no `categories` module today. Those come first, through their own plans.
- **Also touched by AN-WF-2 and -3:** the e2e specs (`documents`, `documents-release`, `incidents`,
  `incidents-release`, `samm`, `samm-completion`, `isms`, `isms-risks`, `threat-models`, `categories`, the sweeps),
  the scenario profiles of the mock, the log records (AUN-GEN-5, AUN-MCP-7), the native reflect configuration.
- **No running plan changes.** PLAN-08 is running. PLAN-22, PLAN-40 and PLAN-41 are staged and keep their scope.
- **Emission:** AN-WF-1 to -3 go through the orchestrator's surface check.
