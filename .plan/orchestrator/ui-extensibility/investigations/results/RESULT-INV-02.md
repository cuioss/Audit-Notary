# RESULT INV-02: The small workflows — how they are modelled, and the minimal reusable structure

Investigation of the epic `ui-extensibility`, staged 2026-12-21. Research only; nothing was changed.

## 1. Question as understood

The operator names five "small workflows": Release, Review, Confirm, Act, and the incident "task for someone to do". He
asks four things: how they are modelled today (data or code); whether a minimal, reusable workflow description per
component is worth having (option a); whether anything should be shared with `pm-workflow` and `pm-web-app` (option b);
and which staged plans the answer would change.

Readings chosen:

- **"Workflow"** means a document type's lifecycle: its states, its transitions, and the guards and side effects of each
  transition. Stages and deadlines count as well, because the specification puts them in the same `workflow.yaml`. Acts
  that write a document without changing its state (Start the review, the confirmation of a directory entry, a release
  request) are inventoried, because the operator's names point at them. They are not treated as workflows.
- **"Component"** means a content element in the sense of `terms.adoc`: a module or a document category (ADR-0009).
- **Boundary.** Who may fire a transition is a right. This result says where the workflow names the right
  (`right: edit|approve`); the model of the right belongs to INV-03. Comparing the UI components in general belongs to
  INV-01; here only the workflow-facing ones are judged (the transition bar, the release flow, step-up, the ActionBar,
  the ActMenu and the ConfirmDialog).

## 2. Evidence base

- **Audit Notary**: `5d94cb17` (`git rev-parse --short HEAD`, 2026-12-21). Paths below are relative to its root.
- **Other repositories, read-only**:
  - `git-document-repository`: `9639744`
  - `pm-mcp-core`: `6ba08951c`
  - `pm-mcp-clients`: `acade92d`
- **Read in Audit Notary**:
  - Code: the server's `audit-notary/src/main/java`, all 55 files (a grep for transition, step-up, release and review),
    and `config/Action.java`.
  - Web app: `web-app/src/lib/api/types.ts`, `documents/controller.svelte.ts`,
    `views/documents/TransitionBar.svelte`, the release views, `samm/AssessmentSheet.svelte`,
    `incidents/IncidentSheet.svelte`, `threats/ThreatModelSheet.svelte` and `stepup/`.
  - Mock: every `web-mock/src/main/resources/scenarios/**/*.json`.
  - Specification: `rest-api.adoc` (_The Document Lifecycle_, _Release Requests_, _Events of the Lifecycle_, the request
    rows, and _Decided Lifecycle_ points 1-28), `architecture-and-modules.adoc` AUN-GEN-1, `authentication.adoc` (the
    step-up steps), `category-samm.adoc` AUN-SAMM-3/4, `category-incident-reports.adoc` AUN-IR-2.
  - Concepts: `staged-documents.adoc` (whole), `category-incident-reports.adoc` (the stages and the deadline clock),
    `authentication-and-identity.adoc` _Step-Up_, `category-threat-models.adoc` (the decided points),
    `category-isms.adoc` (the decided points), `choices-and-catalogs.adoc`, `configurable-content.adoc`.
  - Decisions: ADR-0007 _The Line Between Code and Structure_, ADR-0009, and the epic's decisions (h), (i) and (j)
    (`epic.md:146-200`).
  - Plans: PLAN-06, -07, -08, -21 and -22.
- **Read in the library**:
  - `git-forms/doc/design.adoc` (GDR-FORMS-5, the stages, GDR-FORMS-7).
  - `doc/requirements/git-forms.adoc` and `doc/requirements/git-messaging-inbox.adoc` GDR-INBOX-6.
  - `git-forms/src/main/java/de/cuioss/git/document/forms/Workflow.java` (the allowed keys at `:99-104`, the default
    workflow at `:110-122`, both verified directly) and `Kind.java`.
  - The library's staged plans PLAN-15 and PLAN-16 and its `handover-audit-notary.md`.
- **Read in pm-* and the documentation**:
  - `pm-workflow/README.adoc`, `doc/developer/workflow-{dsl,ast,engine,hypermedia,unit,verify,diagram}.adoc`, and
    `pm-mcp-core/doc/specification/hypermedia-format/01-*.adoc` (the operator links).
  - `pm-web-app/src/lib/actions/byState.ts`, `components/{ActionBar,ActMenu,ConfirmDialog}.svelte`,
    `vocabulary.test.ts`, `package.json`, the two `LICENSE.md`.
  - `plan-marshall-documentation/doc/specification/module-structure.adoc`.
  - Two read-only sub-agents gathered the library and pm-* facts. The decisive ones were then re-read directly: the
    library's keys and default workflow, its PLAN-15 and handover, GDR-INBOX-6, the pm licence, the shape of an
    operator link, and the header of `byState.ts`.
- **Counts and how they were taken**:
  - Workflow files and transition fixtures: a Python walk over every scenario JSON, collecting each `transitions` array
    and each `files[].content` whose `path` ends in `workflow.yaml`, grouped by content hash.
  - Workflow-specific lines per module: read by hand from the line ranges cited in section 3.
  - No build was run.

## 3. Findings

### 3.1 BUILT: there is no workflow anywhere in the server

- **No workflow files.** There is no `workflow.yaml` in the repository outside the mock's JSON (`find`). The Maven
  module `categories` that AUN-GEN-1 places them in (`architecture-and-modules.adoc:58-62`) does not exist yet.
- **The server cannot read one.** It depends on `git-core` and `git-store` only (`pom.xml:99-112`), not on
  `git-forms`, which parses and runs workflows. A grep of its 55 main files for transition, step-up and review finds only
  `config/Action.java:25-29`:
  - `EDIT` covers "drafts, saves and transitions that are no release".
  - `APPROVE` covers "releases, with step-up".
- **No requests.** `POST …/transitions/{t}`, `POST /api/v1/releases/…` and `…/stages/{stage}/complete|reopen` are
  specified (`rest-api.adoc:608-620, 1032-1054`) and not served.

### 3.2 BUILT: the web app reads the offered transitions; three modules still keep their own code

- **The contract.** `DocumentTransition {id, to, right, stepUp, release?}` (`web-app/src/lib/api/types.ts:997-1007`).
  - The read carries `transitions[]`. The web app checks `right` against the session's rights.
  - `WORKFLOW_STATES = ['draft','in-review','released']` (`types.ts:489-493`).
- **Shared code.** Every workflow-facing piece is shared:
  - `TransitionBar.svelte` (182 lines) renders the offered transitions as status acts:
    - The release is a link to the release page.
    - Any other transition is a button whose text is the catalogue key `category.<category>.transition.<id>`
      (`:67-72`).
    - A transition is disabled with a reason when the user lacks its right (`:75-79`).
  - `controller.transition()` (`documents/controller.svelte.ts:775-831`) asks for the password only where `stepUp` is
    declared (`:795-797`).
  - `ReleaseFlow.svelte` (632 lines) is the one release page.
  - `StepUpHandler` (`stepup/stepUp.ts`, 254 lines) and `StepUpDialog.svelte` (130 lines) do the step-up.
- **Who uses the transition bar.** `DocumentSheet` (the generic lens and the ISMS), `ThreatModelSheet` and
  `IncidentSheet`.
- **Workflow code per module** (the only code that differs per module):

| Module | Code | Lines | What it is |
|---|---|---|---|
| SAMM | `AssessmentSheet.svelte:180-198, 236-250` | ~35 | Its own submit button, which sends the hard-coded `'samm.submit'` and ignores `transitions[]`. A view that hard-codes a workflow goes against Decided Lifecycle point 6 ("so that no view hard-codes a workflow"). |
| Incidents | `IncidentSheet.svelte:386-397` | 12 | `submitReason`: repeats the server's `STAGES_OPEN` gate as a disabled reason (a lens reason, which TransitionBar's `reasonFor` was made for). |
| Threat models | `ThreatModelSheet.svelte:369-377` | 9 | `startReview`: a save that sets `last-review` to today. No transition. |
| All three | `threats/model.ts:31`, `incidents/model.ts:30`, `isms/risks.ts:25` | 3 | `SUBMIT_TRANSITION` / `RISK_SUBMIT` constants |

- **The release pages.** The six release views (`SammReleaseView`, `ThreatModelReleaseView`, `IncidentReleaseView`,
  `IsmsDocumentReleaseView`, `IsmsRiskReleaseView`, `DocumentReleaseView`; 34 to 489 lines) all wrap `ReleaseFlow`.
  Their bulk is each module's diff presentation, not workflow logic.

### 3.3 BUILT (mock data): fifteen `workflow.yaml` files with only two shapes

The mock's category-administration data hold 15 `workflow.yaml` texts (`scenarios/data/admin-category-*.json`, the
`files[].content` entries). Grouped by content, leaving aside the deliberately broken `…-test-note-problems.json`
(`rights:` instead of `right:`):

| Shape | Text (13 or 9 lines) | Files | Differs only in |
|---|---|---|---|
| **A: submit then release** | `initial: draft`; states `draft, in-review, released`; `<p>.submit` (draft→in-review, `right: edit`); `<p>.release` (in-review→released, `right: approve`, `step-up: true`) | 13: `note` (test-note, 3 copies), `threat-model`, `incident`, `minutes`, `access-review-note`, `supplier-questionnaire`, `supplier-review`, and the five ISMS types `policy`, `isms-scope`, `audit-report`, `management-review`, `risk` | the id prefix `<p>` (two tokens per file); the five ISMS files are byte-identical |
| **B: release only** | states `draft, released`; `samm.release` (draft→released, approve, step-up) | 2: SAMM `scope`, `assessment` | — |

The transition fixtures in the document reads give 10 distinct tuples `(id, to, right, stepUp, release)`. All of them are
shape A. The one variant is `test-note.submit` with `stepUp: true` in one fixture: a step-up test, not a third shape.

**A discrepancy found on the way.** Shape B contradicts the specification and the web app:

- AUN-SAMM-3 specifies `samm.submit` from `draft` to `in-review` (`category-samm.adoc:78`).
- The web app sends `samm.submit` (`AssessmentSheet.svelte:188`).
- The mock's SAMM workflow has no submit and no `in-review` state.

So the real population is **one shape**: SAMM is shape A as well. Shape B is a mock defect.

### 3.4 SPECIFIED: what the Audit Notary specification adds around the transitions

- **Released once or more than once, the reopen on save, the tag pattern, the merge into `main`, the report.** These are
  stated per module in prose (`rest-api.adoc:1585-1591`; AUN-SAMM-4 `category-samm.adoc:84-91`; `rest-api.adoc:1057-1062`
  for the incidents) and in no key of today's file. The mock's `kinds.yaml` has no such key either (it has only `id`,
  `repository`, `collection`, `schema`, `workflow`, `template`).
- **Stages** are declared in `workflow.yaml` (`staged-documents.adoc:85-113`):
  - The keys are `id`, `part`, `after`, `when`, `narrative` and `complete: {step-up}`.
  - Stages and states are "two dimensions, not one" (`:200-204`).
  - There are five incident stages (`category-incident-reports.adoc` _Stages of an Incident_).
- **Deadlines** are the `deadlines` of `workflow.yaml`: six incident rules with `when`, `due` and `met-by`
  (AUN-IR-2, `category-incident-reports.adoc:122-176`).
- **Step-up** is declared per transition in the category's `workflow.yaml` (`authentication.adoc:220`). The shipped
  rule is "every release requires step-up, and nothing else does" (`authentication-and-identity.adoc:216-218`).
- **Side effects:**
  - every commit is signed, with the identity trailers;
  - the release is a separate request that tags and merges;
  - the event `document-transitioned` follows a submit and a release (`rest-api.adoc:1772-1774`);
  - `release-requested` follows an agent's request (UC-DOC-8, `rest-api.adoc:1736-1754`). That request is a Due item,
    not a transition, and where it is stored in Git is open.
- **Display.** The labels are structure:
  - the states carry a display descriptor `{id, name, description, icon, color}` served by
    `GET /api/v1/categories/{category}/states` (`rest-api.adoc:478-486`, PROVISIONAL, first used by PLAN-06);
  - the transitions carry the catalogue key above;
  - the release always reads "Release" (_Decided Lifecycle_ point 6).
- **Code or structure.**
  - A module's workflow is part of its contract, so it is **code** and read-only (ADR-0007 `:83`; AUN-GEN-1).
  - A document category's workflow is **structure** in the configuration repository (`configurable-content.adoc:66-68`).
  - A copy of a module keeps its workflow as a document category (`:74-79`).

### 3.5 BUILT in the library, with a format that differs from Audit Notary's

- **Today's format** (`git-forms`, `Workflow.java:99-104`):
  - Root keys: `states`, `transitions`, `deadlines`, `stages`.
  - A transition has `{name, from, to, mechanism, verify-identity}`.
  - The first state is the initial one.
  - It has no `id`, no `right`, no `initial`, no `step-up`. Any other key is refused as MALFORMED (`:554-566`).
- **Audit Notary's file is refused.** The file the mock carries would be refused by the library today. The library's own
  staged PLAN-15 says so (`libraries-iteration-2/plans/PLAN-15-workflow-format-and-rights.md:13-15`).
- **Built:** stages with completion, deadlines (`within`, `review-interval`, `field`), the verify-identity check
  (GDR-FORMS-5/6/7), and finalize, which merges into `main` and tags `<collection>/<id>/v<n>`.
- **Not built, decided by the owner on 2026-12-08, staged in the library** (PLAN-15, PLAN-16; both `staged`, blocked
  behind the library's PLAN-11 and PLAN-14):
  - one format that both use: `id`, `initial`, `step-up`, an optional `mechanism`, `finalized: true` on a state,
    `notify: <team>/<role>` on a state, `x-` keys kept for the application;
  - `right: <name>` on transitions, stage operations and states, checked by an application callback `AccessCheck`;
  - **a query for the possible transitions** returning `{id, to, right, stepUp, finalize, granted}`, which is
    Audit Notary's `DocumentTransition` with one member more (PLAN-15 deliverable 3);
  - the trailer `Transition: <id>`;
  - in PLAN-16: frozen, reopen on save, finalize of the reviewed commit, four-eyes, and the deadline `met-by` rules.
- **Already placed.** The library's `handover-audit-notary.md:11-30` assigns every workflow feature of the Audit Notary
  UI to the library, to configuration, or to the application. "Withdraw from review, multi-step approval" is
  "configuration: more transitions and states … no code". "Assignment of a document or task to a person" is "deferred".
- **Reuse already exists.** Several kinds may name one workflow file (`design.adoc:66-80`: `assessment` and `risk` both
  on `workflows/approval.yaml`). There is a built-in default workflow (`Workflow.java:110-122`). There is no `uses:`,
  inheritance or preset key, and unknown keys are refused.
- **Tasks.** GDR-INBOX-6 (`git-messaging-inbox.adoc:71-80`, specified, module not built): "a task must be computed from
  the workflow and must never be stored". A state with `notify: <team>/<role>` makes a task for every holder of the
  role; leaving the state ends it. "A due deadline and a stage must create no task."

### 3.6 Matrix: one row per workflow and transition (D = data in `workflow.yaml`, C = code, P = prose of the spec only)

| Workflow / transition | States | Right (who) | Guards | Side effects | UI | Built? |
|---|---|---|---|---|---|---|
| submit, `<p>.submit` (all document types) | draft→in-review (D) | `edit` (D; meaning of `edit` C, `Action.java:26`) | mandatory fields on leaving the first state (C, library implicit); incident: every applicable stage completed, `STAGES_OPEN` (C, library) | signed save (C, library); `document-transitioned` (C, application) | TransitionBar button (C, shared); SAMM: own button (C, module) | Mock and UI built; server not |
| release, `<p>.release` | in-review→released (D) | `approve` (D) | mandatory fields and stages (C, library); `CHANGED_SINCE_REVIEW` (P now; library PLAN-16) | step-up (D: `step-up: true`); merge into `main` and tag (C, library; pattern P per module); incident report generated (C, module); event (C) | link to release page → `ReleaseFlow` + `StepUpDialog` (C, shared); separate request `POST /releases` | UI built; server not |
| reopen on save (released→draft, next `v<n>`) | implicit | the save's right | released more than once only (P; library PLAN-16 `reopen-on-save`) | new working version | the sheet re-reads | Mock only |
| released once, frozen (SAMM, incidents) | — | — | `DOCUMENT_RELEASED` (P; library PLAN-16 `frozen`) | — | `frozen: true` in the read | Mock only |
| stage complete / reopen (incidents) | per stage, beside the states (D) | `edit` (P; right of its own open, `staged-documents.adoc` open question 3) | `after`, `when`, mandatory fields of the part (D and C, library) | save writing `completion` (C, library); step-up on `review` (D) | `StageTabs` Complete / Reopen (C, shared component) | Library built; UI built; server not |
| deadlines (incidents) | per state / field (D) | — | `when` (D) | none stored; Due items (C, application) | `DeadlineClock`, Due | Library partly (forms beyond GDR-FORMS-6 in PLAN-16); UI built |
| Start the review (threat models) | no state change | `edit` | none | save of `last-review` | button in sheet (C, module) | UI built |
| ISMS review date | no state change | `edit` | none | a typed field; Due lists reviews | form field | UI built |
| release request (agent, UC-DOC-8) | no state change | MCP `request_release` | — | Due item and event (P; storage open) | Due, release page notice | Mock and UI built |
| directory entry confirmation | no state change | the person | interval elapsed (P, AUN-DIR-3) | writes the confirmation date | profile notice "Is this still right?" | UI built |

### 3.7 The operator's five names, mapped

| Name | What it is in Audit Notary |
|---|---|
| **Review** | No workflow of its own. Five different things share the word: a **state** (`in-review`); the **release page** ("review and release"); a **one-off act** on threat models (Start the review: a save of a date, offered in every state, `category-threat-models.adoc:151`); an incident **stage** (`review`); and a **Due kind** (`review`). |
| **Release** | A **transition** into the last state, marked `release: true`, with its own request, its own page, step-up and a tag (shape A). |
| **Confirm** | **Not modelled.** Three UI meanings: the step-up "you confirm your identity once more"; the one layout of a danger confirmation (`visual-design.adoc:306-307`: `TableField`, `LeaveGuard`, the activation dialog); and the periodic **confirmation of a directory entry** (a one-off act with an interval). In pm-web-app `ConfirmDialog` is the danger confirmation; in pm's specification `confirm` is a message key on an operator link (section 3.8). |
| **Act** | **Not modelled.** It is Audit Notary's design word for any control ("one primary act per screen", `visual-design.adoc:243`). A transition is a *status act* (`visual-design.adoc:802`), drawn by TransitionBar. In pm, `OperatorAct` is an engine event (section 3.8). |
| **Incident "task for someone"** | **Does not exist as a record, and is not specified as one.** The nearest specified things: (1) the incident's response actions and follow-up measures are **rows inside the `response` and `review` stages** with an issue id and a responsible role, while the tasks themselves live in the ticket system ("the application connects to none of the systems of the live phase", `category-incident-reports.adoc:23-27, 57-71`); (2) a **stage** is "a unit of work and of sign-off" with no assignee (`staged-documents.adoc:41-47`); (3) the library's **computed task** of GDR-INBOX-6, from `notify` on a state (specified, not built); a person-assigned task is deferred by the owner (`handover-audit-notary.md:26`). |

### 3.8 pm-workflow and pm-web-app (Part C)

- **What pm-workflow is.** A deterministic, in-process interpreter for LLM-driven plan runs (`README.adoc:4-6`). Units
  are `.pmwf` files: states whose bodies are steps the engine runs (`auto`, `job`, a model job, `call`, `question`,
  `link`). Transitions go by outcome, with three-valued guards over a closed set of atoms. A run's state is persisted in
  `mcp/status.json` (`workflow-engine.adoc:13-20`).
- **Its hypermedia.** For the operator a state is answered with `links[]` of the shape
  `{id, rel, method, href, params, preselected, confirm}` (`hypermedia-format/01-*.adoc:270-273`). Following a link is
  an operator act, checked against `revision`.
- **What it lacks.** No right or permission on a transition, no step-up, no person-assigned task, no signed commit or
  tag as a workflow concept (the sub-agent's grep, the rights and the licence re-read directly).
- **pm-web-app does not render those links.** Its acts come from client tables keyed by resource state, filtered by an
  availability list `{action, available, reason?}` (`actions/byState.ts:1-15, 758-776`; `api/client.ts:650-667`).
  Confirmation is the client's `destructive` flag, and the `confirm` key of the specification is not read. Its
  "vocabulary" files list components, not states or acts (`vocabulary.test.ts:18-72`).
- **Licence and reach.** Both pm repositories are `LicenseRef-Proprietary`, "all rights reserved", publicly visible for a
  limited time (`pm-mcp-core/LICENSE.md:1-16`). Only versions up to the tag `fsl-final` were FSL-1.1-ALv2. The group is
  `de.planmarshall`. They are deployed only as SNAPSHOT to an authenticated GitHub Packages registry and never released
  (`module-structure.adoc` _Artifact Flow_). pm-web-app is `"private": true` (`package.json:4`).
- **Overlap and difference.**

| | Audit Notary document workflow | pm-workflow |
|---|---|---|
| States, guarded transitions | yes: data, few (2-3 states) | yes: code-like DSL, many (7 phases, sub-workflows) |
| Who acts | people with a right; an agent never releases | one operator, plus model roles |
| Step-up | per transition | none |
| Deadlines | computed from document data | timers and leases of a run |
| Stages | parallel, conditional, signed off | sequential phases on a call stack |
| Persistence and evidence | the document in Git, signed commit, tag | `status.json` journal |
| Runtime | none: the library applies one transition per request | an interpreter that advances a run |
| Offered actions in the read | `transitions[]` `{id,to,right,stepUp,release}` | operator links `{id,rel,method,href,params,preselected,confirm}` (spec) / availability `{action,available,reason}` (web app) |

The real overlap is one idea: **the server lists the acts possible in the current state, and the client renders only
those.** Audit Notary has it (`DocumentTransition`), the library plans to compute it (PLAN-15 deliverable 3), pm
specifies it (operator links) and pm-web-app half-uses it (the availability list).

## 4. Options

**Q-a. Minimal workflow description (Part B)**

1. **Leave as is (i):** one `workflow.yaml` per document type, in the library's format once PLAN-15 lands.
   - Cost: each new document type copies 13 lines, and two of them change (the id prefix). The five ISMS files are
     byte-identical.
   - Forecloses nothing.
   - What does not work today has another cause: the format mismatch with the library (section 3.5) and the SAMM mock
     defect (section 3.3). That is not duplication.
2. **Share a file within a category:** `kinds.yaml` `workflow:` names one file for several document types. The library
   offers this already (`design.adoc:74-79`).
   - Changes the layout sentence `<kind>/workflow.yaml` in `architecture-and-modules.adoc:61,130` and
     `09-categories.adoc:88` to allow a shared file.
   - Removes 52 duplicated lines in the ISMS.
   - Cost: the category editor (UC-KND-3) and the copy (UC-KND-2) must handle a file that is not under one document type.
3. **Named presets (ii):** `uses: review` plus overrides.
   - Owner: the library would have to own them, because it parses `workflow.yaml` and refuses unknown keys
     (`Workflow.java:554-566`).
   - The alternative is an expansion step in Audit Notary before the library reads the file. That breaks "one format both
     use", which the owner decided for the library's PLAN-15 on 2026-12-08.
   - **It reverses the owner's decision (i), "No hidden default"** (`epic.md:173-174`): the structure must be written in
     full into the repository, and a preset named by a word hides it in code.
   - Population: one real shape, so a preset would carry one entry.

**Q-b. Richer common model (iii, tasks with an assignee and a deadline):** no current or specified case needs it
(section 3.7). The library's GDR-INBOX-6 already specifies the computed task. Not an option now; see section 6.

**Q-c. What to share with pm (Part C)**

1. **Leave as is:** no shared artifact.
   - Cost: the two web apps keep two shapes for "offered acts". Nothing in either product depends on the other.
2. **A shared vocabulary note:** a short glossary entry in Audit Notary's `terms.adoc` or `web-app.adoc` mapping
   *status act* ↔ *offered act / operator link*, *release* ↔ *finalize*, *danger confirmation* ↔ *ConfirmDialog*.
   - Cost: one paragraph.
   - Risk: it cites a repository whose licence may withdraw public visibility.
3. **A shared description shape, UI contract or library.**
   - Ruled out by licence and organisation. pm-* is proprietary and unreleased under `de.planmarshall`. Audit Notary is
     FSL-1.1-ALv2 under `de.cuioss`, and its library is Apache-2.0 (`LICENSE:1-3`). A dependency in either direction
     needs the owner's decision, a release of pm that `module-structure.adoc` excludes ("neither repository is ever
     released"), and a licence grant.
   - A copy of pm code into Audit Notary is not permitted by `LicenseRef-Proprietary`.
   - The concepts differ (section 3.8): no rights, no step-up, a run interpreter instead of a document lifecycle.

## 5. Recommendation

**Keep `workflow.yaml` as the one minimal description (option Q-a.1), in the library's format. Add no preset layer.
Share nothing with pm-* beyond, at most, a sentence of vocabulary. Then do the three small corrections that the
inventory actually found.**

Why:

- **The preset layer is not justified.** The duplication is real but tiny. Fifteen files, one shape, and two tokens of
  difference per file, which the catalogue key `category.<category>.transition.<id>` already repeats. A preset layer
  would save about 10 lines per document type, against the owner's "no hidden default", and in a format the library
  owns.
- **The minimal workflow description already exists.** It is the shape-A file in the library's format after PLAN-15:

```yaml
initial: draft                       # PLAN-15: explicit, defaults to the first state
states: [draft, in-review, released] # `released` gets `finalized: true` (PLAN-15) — the "release" marker
transitions:
  - { id: <p>.submit,  from: draft,     to: in-review, right: edit }
  - { id: <p>.release, from: in-review, to: released,  right: approve, step-up: true }
# incident only: stages: [...], deadlines: [...]   (already specified, staged-documents.adoc, AUN-IR-2)
```

- **Where it lives.** In `workflow.yaml` only. Never in a module descriptor:
  - For a **module** it sits in the module's category definition, which is code and read-only (ADR-0007 `:83`). The
    module's views read the offered transitions and never hard-code ids.
  - For a **document category** it is structure in the configuration repository, written in full.
  - Both are read by the same library parser. The module registry and the display descriptor carry no workflow keys; the
    labels stay structure (the states' display descriptor and the transition catalogue keys).
- **The three corrections, each tied to a concrete case:**
  1. The SAMM mock workflow becomes shape A (`samm.submit` draft→in-review), as AUN-SAMM-3 and the web app already say.
     Case: `admin-category-samm.json` contradicts `category-samm.adoc:78`.
  2. `AssessmentSheet` renders `transitions[]` through `TransitionBar`, with `reasonFor` for "not every question
     answered", instead of the hard-coded `'samm.submit'`. Case: the only view that breaks _Decided Lifecycle_ point 6.
     This goes through `/audit-notary-design`.
  3. The specification says, where it describes `workflow.yaml` (`architecture-and-modules.adoc:130`,
     `09-categories.adoc:88`, `configuration.adoc` once PLAN-21 deliverable 1 has its row), that the **format is the
     library's** (GDR-FORMS-5/7 and the library's PLAN-15), and that the server's `transitions[]` is the library's query
     of possible transitions (PLAN-15 deliverable 3). The specification then stops restating keys. Case: today the
     library refuses the file Audit Notary's mock declares.
- **On option Q-a.2 (sharing a file within a category):** recommended as allowed, not as required (owner decision C).
  It is the library's own mechanism and needs no new key.
- **Part C:** take no step now beyond, optionally, the vocabulary sentence (owner decision D, default *no*). The one
  idea worth sharing, "the server lists the acts of the current state", is already Audit Notary's contract and the
  library's plan. Audit Notary's `TransitionBar` and pm-web-app's `ActionBar` cannot be one component:
  - the licence separates them;
  - TransitionBar renders a right with a disabled reason, a step-up marker, and the release as a link;
  - ActionBar renders roles (primary, secondary, overflow) from client tables, with destructive acts in an overflow.

## 6. Deliberately not doing

| Not doing | Trigger that would change it |
|---|---|
| Named presets / `uses:` | A second real workflow shape used by three or more document types (for example a two-step approval, or withdraw-from-review added to most types), **and** the owner revisits "no hidden default" (i). Then the library owns the presets, as written-out files the application copies, not as references. |
| Task records with an assignee and a deadline | An incident or ISMS requirement that a person, not a role, must do a tracked thing inside Audit Notary instead of the ticket system. The library's GDR-INBOX-6 (`notify` on a state) is the first step and covers role-level tasks; the owner deferred person assignment (`handover-audit-notary.md:26`). |
| A "Confirm" workflow element | A requirement that a transition needs a confirmation that is not step-up. Today confirmation is either step-up (declared per transition) or the UI's danger layout. |
| An "Act" model in the data | Never as such: the offered transition is the act. |
| Shared description shape, UI contract or library with pm-* | pm-* becomes released under a licence compatible with FSL-1.1-ALv2 / Apache-2.0 **and** the owner decides a cross-organisation dependency. |
| Removing the redundant `<category>.` prefix from transition ids | The library's PLAN-15 or a copy of a category (UC-KND-2) shows that renaming the ids costs more than it does today. Owner decision B. |
| A per-module workflow in the module registry or descriptor | A module needs a transition that its category definition cannot declare. None does. |

## 7. Impact on the plans

| Plan or area | Effect | What changes |
|---|---|---|
| PLAN-06 (running) | none | Deliverable 3 (the state filter reads the document type's states, `GET …/states`) fits the recommendation: states come from the workflow. A tension for the orchestrator to see, not caused here: ADR-0007 `:330-332` calls `WORKFLOW_STATES` code that "stays in it", while PLAN-06 retires it (`PLAN-06…md:98`). Not a collision with this result. |
| PLAN-07 (staged) | none | — |
| PLAN-08 (staged) | none | Its catalogue keys for "tag" (the Git version) are release wording, not workflow. |
| PLAN-21 (running) | none (later plan) | Deliverable 1 gives `workflow.yaml` a row in the contract table. Its schema location should read "the library's (GDR-FORMS-5)", which the follow-up plan below does if PLAN-21 does not. Deliverable 3's dated exception (a Due item with an end date for a confirmed activation) is a record with a deadline, **not** a workflow state or a task; nothing in this result shapes it, and it should not be modelled as a workflow. Deliverable 4 (a version per category definition) covers `workflow.yaml` as one of the files; no effect. **No deliverable of PLAN-21 introduces a workflow, a transition or a state.** |
| PLAN-22 (staged) | none | — |
| Library PLAN-15 / PLAN-16 (another repository, staged) | later plan (precondition) | Corrections 3 and the server's transitions depend on them. Nothing to send: their objective already cites the Audit Notary file shape. |
| Mock `admin-category-samm.json` | later plan | SAMM workflow to shape A |
| `web-app/src/lib/views/samm/AssessmentSheet.svelte` | later plan | Use `TransitionBar` |
| `architecture-and-modules.adoc`, `09-categories.adoc`, `rest-api.adoc` | later plan | The format is the library's; `transitions[]` is the library's query; a workflow file may be shared within a category (if decision C is yes) |

## 8. Proposed follow-up plans

**PLAN-W1: Workflow alignment (SAMM uses the offered transitions; the format is the library's).** Documents, mock and
one view.

| # | Deliverable | Surface | Size |
|---|---|---|---|
| 1 | SAMM's mock workflow is shape A (`samm.submit`, `samm.release` from `in-review`); every SAMM fixture read carries `transitions[]` | `web-mock/src/main/resources/scenarios/data/admin-category-samm.json` and the SAMM scenario data | 2-4 files |
| 2 | `AssessmentSheet` renders `TransitionBar` with a `reasonFor` for unanswered questions, and drops the hard-coded id (through `/audit-notary-design`); tests | `web-app/src/lib/views/samm/AssessmentSheet.svelte`, its test | 2-3 files |
| 3 | The pages say the `workflow.yaml` format is the library's (GDR-FORMS-5/7, and the library's PLAN-15 for `id`, `right`, `step-up`, `initial`); the restated keys go | `architecture-and-modules.adoc`, `09-categories.adoc`, `configurable-content.adoc` | 3 files |
| 4 | `rest-api.adoc`: `transitions[]` is the library's query of possible transitions (`granted` maps to the disabled reason); `release: true` is the transition into a `finalized` state | `rest-api.adoc`, `types.ts` comment only | 2 files |
| 5 | (if owner decision C = yes) a category may name one workflow file for several document types; the ISMS module does so | the same pages; the ISMS mock category | 2 files |

Order: 1 → 2 (the view needs the fixtures). Deliverables 3-5 are independent and should wait until the library's
PLAN-15 has merged, so that the pages cite a built format. About 11-14 files: one plan, or two (1-2 now; 3-5 after the
library). Docs-only parts load the three documentation skills (`AGENTS.md`).

No other plan is proposed.

## 9. Owner decisions needed

- **A. Presets.** A named workflow preset layer (`uses: review`): *no* / *yes, library-owned*. **Recommended: no.**
  - The current population has one shape.
  - A preset would reverse decision (i), "no hidden default".
- **B. Transition ids.** Keep the category prefix in transition ids (`isms.submit`), or bare ids (`submit`) so that
  files of one shape are identical and a copy needs no rename: *keep* / *bare*. **Recommended: keep.**
  - The ids are on the wire of the REST API and the MCP server.
  - The library's PLAN-15 accepts either.
- **C. Shared workflow file.** May several document types of one category name one workflow file (the library allows it):
  *yes* / *no*. **Recommended: yes, allowed, not required.**
- **D. Vocabulary with pm.** Add a sentence relating Audit Notary's *status act* and *release* to pm's
  *operator link / offered act* and *finalize*: *no* / *yes*. **Recommended: no.**
  - The pm repositories are proprietary and only temporarily visible, and AGENTS.md links only to verifiable sources.
- **E. Dependency on pm-workflow or pm-web-app.** *no* / *yes*. **Recommended: no.**
  - It is a new dependency on a proprietary, unreleased artifact of another organisation, whose module structure states
    it is never released.
  - It would need a licence grant and a published release.

## 10. Notes for the other two investigations

Assumed: INV-01's and INV-03's results are not available. Nothing here depends on them.

- **For INV-01 (view contribution, components):**
  - The workflow-facing UI is already shared: `TransitionBar`, `ReleaseFlow`, `StepUpHandler`/`StepUpDialog`,
    `StageTabs`.
  - The one module that bypasses it is SAMM (`AssessmentSheet.svelte:180-250`). A view contribution model should let a
    module view take the shared transition bar with a lens reason (`reasonFor`), not its own buttons.
  - pm-web-app's `ActionBar`, `ActMenu` and `ConfirmDialog` render client-side act tables with roles and a destructive
    overflow. They are not a renderer of server-offered transitions, and their licence (`LicenseRef-Proprietary`) bars
    copying; judge them as design references only.
- **For INV-03 (permissions):**
  - The workflow names the right per transition as an opaque string, `right: edit|approve`. That is data in
    `workflow.yaml`, and the library's PLAN-15 extends it to stage operations (`complete`, `reopen`) and to states (the
    right to save in that state).
  - The library decides nothing. It calls an application callback, `AccessCheck`, which returns `GRANTED`, `DENIED` or
    `UNAVAILABLE`, and reports `granted` per possible transition.
  - Today the web app checks `transition.right` against the session's `actions` (`TransitionBar.svelte:75-79`).
  - Open questions: a right of its own for completing a stage (`staged-documents.adoc` open question 3), and four-eyes
    (the library's PLAN-16) are permission questions to settle there.
  - The meaning of `edit` and `approve` is code (`Action.java:20-32`).
