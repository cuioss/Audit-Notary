# 07 Client: Audit Notary

**Goal:**
- Every document type runs on git-forms and `document.review`.
- Review variants, verification and tasks reach the REST API, the MCP server and the web app.

## 1. What changes, by layer

```
 doc/            a new ADR, a concept, specs, use cases, terms          ◄── first: no code needed
 web-mock/       unit files replace workflow.yaml; acts with granted/reason; reviews and tasks fixtures
 web-app/        offered acts with verdicts; tasks; review evidence; category workflow form
 categories/     the document types' units and the C-profile (the Maven module AUN-GEN-1 plans)
 audit-notary/   depends on git-forms and workflow-core (owner approval); offer, acts, tasks; rights callback
```

## 2. The document types

**The review policy of a module's document type is a module setting** (WF-D6, ADR-0007: no hidden default). It is
written in full in `modules/<id>.yaml`:

```yaml
# modules/incidents.yaml
review:
  incident: { variant: four-eyes }          # alone | four-eyes | two-reviewers | separate-releaser
```

The lifecycle (ONCE or MANY) is code. A document category writes both into its unit.

| Document type | Lifecycle | Proposed default variant |
|---|---|---|
| SAMM assessment | ONCE | `alone` |
| SAMM scope | as `category-samm.adoc` states it | `alone` |
| incident | ONCE; stage `privacy-assessment` with `verify: { by: role:dpo }` | `four-eyes` |
| threat model | MANY | `alone` |
| policy, ISMS scope, audit report | MANY | `four-eyes` |
| management review | MANY | `alone` |
| risk (numbered) | MANY | `four-eyes` |
| document categories (mock: supplier assessment, access review, meeting minutes, notes) | as configured | the editor's default is `alone` |

The defaults are proposals. They become the migration defaults: the values written into `modules/<id>.yaml` when the
setting first appears.

## 3. REST API and MCP

| Request | Change |
|---|---|
| document read, `transitions[]` | each act gains `granted` (`yes`/`no`/`unknown`) and `reason`; verdict acts appear as acts (`<prefix>.approve`, `<prefix>.changes`) |
| `POST …/transitions/{act}` | carries `params` (the note); refusals `SAME_PERSON`, `REVIEW_MISSING`, `CHANGES_REQUESTED`, `CHANGED_SINCE_REVIEW` |
| `GET …/{document}/reviews` | new: the review records of the current version |
| `GET …/{document}/tasks`, `POST …/{document}/tasks` | new: list and create (review, verification, action, release request) |
| `POST …/{document}/tasks/{task}/done`, `…/cancel` | new; a review task is done through its verdict act, not here |
| `GET /api/v1/due` | gains the kind `task`: own tasks and role tasks, overdue first |
| release requests (UC-DOC-8) | stored as tasks of kind `release-request`, assigned to the requester (AUN-MCP-6); approvers see the document through its review item |
| `GET /api/v1/categories/{category}/workflow` | new: the unit text, its diagram and the migration report of a draft |
| equivalence (WF-X5) | every new request has its MCP tool or a stated reason why not, with an AUN-GEN-2 equivalence test |
| MCP | `request_review` beside `request_release`, each under its own agent scope; `list_tasks` with an AUN-GEN-2 equivalence test; no tool completes a review or a verification (WF-T6) |

**Rights** keep INV-03's vocabulary (`audit-notary:<element>:<action>`, `read | edit | approve`):
- **Acts:** an act needs `edit`; a finalize and a verdict need `approve`. Adding the verdict is an amendment of
  INV-03's rule (03 §5).
- **Creating a task** needs `edit`.
- **Doing a task** needs `read` plus the kind's right (03 §6), and being its assignee or holding its role. The
  assignment narrows who may do it; it grants nothing.

## 4. Web app (through `/audit-notary-design`)

| Piece | Change |
|---|---|
| states | `type WorkflowState` (`types.ts:505`) unchanged: draft, in review, released |
| `TransitionBar` | renders every offered act: `granted: no` disabled with its reason, `unknown` as "cannot tell right now", verdict acts with a note dialog |
| `AssessmentSheet` (SAMM) | drops its hard-coded `samm.submit` and uses `TransitionBar` |
| `StageTabs` / `StageActBar` | stage verification shown; moved into the generic view (INV-01 F2) |
| document sheet | a task panel: open tasks, ask for a review, ask for a verification, add an action |
| release page (`ReleaseFlow`) | the review records of this revision, and how many are still missing |
| Due (`DueView`) | task items |
| category view | a workflow form (ONCE or MANY, variant, stages to verify), a text tab and a generated diagram; the activation shows the migration report |
| module settings | the review variant per document type |

## 5. Documentation

| Page | Change |
|---|---|
| a new ADR | workflows run on the shared workflow core; the C-profile for document types; review as a module setting |
| `doc/concepts/workflows-and-tasks.adoc` | new: units, acts, review variants, review records, tasks, the instance in Git |
| `doc/concepts/staged-documents.adoc` | stages declared in `stages.yaml`; stage verification |
| 48 links in 13 pages | point to the library's `doc/specification/`, which does not exist; fixed to `doc/requirements/` and `doc/concepts/` |
| `doc/specification/architecture-and-modules.adoc` | AUN-GEN-1: the category files (unit, `stages.yaml`, `deadlines.yaml`); the new dependencies |
| `doc/specification/configuration.adoc` | the module setting `review`; the contract rows for a category's workflow files |
| `doc/specification/rest-api.adoc` | the requests of §3; the decided lifecycle points the units now carry |
| `doc/specification/authentication.adoc` | AUN-AUTH-4: step-up comes from the act attribute |
| `category-*.adoc` (spec and concept) | the lifecycle and the default variant per type |
| `doc/use-cases/02-documents.adoc` | UC-DOC-6/7/8/9 revised; new: ask for a review, give a verdict, work on a task |
| `doc/use-cases/06-incidents.adoc` | new: verify a stage or a claim; follow-ups after the release |
| `doc/concepts/terms.adoc` | unit, act, verdict, review record, task |

## 6. Plans (Audit Notary side)

```
 AN-W1 documentation (§5)              docs only; after PLAN-08, PLAN-22, PLAN-40 (surface overlap on doc/)
 AN-W2 mock + web app (§3 mock, §4)    after AN-W1 and PLAN-41 (it moves StageActBar, INV-01 F1/F2)
 AN-W3 server (§3, categories/)        after the library's steps 1–5 (06 §5)
```

- **No running plan changes.** PLAN-08 is running. PLAN-22, PLAN-40 and PLAN-41 are staged and keep their scope.
- **Emission:** AN-W1 to AN-W3 go through the orchestrator's surface check.
