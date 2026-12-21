# INV-02: How are the small workflows modelled, and what should be the minimal, reusable workflow structure?

Read `INV-00-ground-rules.md` in this directory first; it binds this task.

Result: superseded on 2026-12-21 by the owner's decision (one workflow core extracted from pm-workflow, three clients).
The result set is `results/workflow/` (README, current state, requirements, specification, module structure, the three
clients).

## Background

The application has a number of small workflows: Release, Review, Confirm, Act, and later, for incidents, a task for
someone to do. The operator asks how they are modelled today (plain code, or reusable data) and names two directions:

- (a) a MINIMAL workflow structure: for each component a minimal workflow description that defines, for example, Review
  or Release;
- (b) alignment with a parallel effort, `/Users/oliver/git/pm-mcp-core/pm-workflow` (the workflow engine: a
  line-oriented workflow language, a state machine, a hypermedia state engine) and
  `/Users/oliver/git/pm-mcp-clients/pm-web-app` (its UI), by adapting some aspects or creating or using a common
  library or structure.

"Confirm" and "Act" are the vocabulary of `pm-web-app` (`src/lib/components/ConfirmDialog.svelte`, `ActMenu.svelte`,
`ActionBar.svelte`); find out whether and where they exist in Audit Notary, and map the operator's four names to what
is really modelled.

## Part A: how it is modelled today (inventory)

1. **Declared workflows.** The library `/Users/oliver/git/git-document-repository` owns the format of `workflow.yaml`
   (states, transitions, step-up, deadlines, stages; read its `doc/concepts/schema-driven-documents.adoc` and
   `doc/requirements/git-forms.adoc`, GDR-FORMS-*). Find every shipped `workflow.yaml`, or the place where the shipped
   categories carry them (the Maven module `categories`; the find may need the build output or the library), and every
   description of one in `doc/specification/category-*.adoc`, `doc/concepts/staged-documents.adoc`,
   `doc/concepts/authentication-and-identity.adoc` ("Step-Up"), `doc/concepts/category-threat-models.adoc` (the act
   "Start the review"), `doc/concepts/category-isms.adoc` (`isms.submit`, `isms.release`),
   `doc/specification/category-incident-reports.adoc` (`draft` to `in-review` to `released`, deadlines, stages) and
   `doc/specification/category-samm.adoc` (release writes the tag `assessments/<ulid>/v1`).
2. **Matrix.** One row per workflow and transition: states, who may fire it (right), guards (mandatory fields, step-up,
   stage completion, deadlines), side effects (signed commit, tag, event `document-transitioned`, notification), and
   the UI it gets (button, dialog, step-up dialog). Mark which cells are DATA in `workflow.yaml` and which are CODE in
   the server (`audit-notary/src/main/java`, the library) or in the web app (`web-app/src/lib/documents`,
   `lib/stepup`, `lib/api/types.ts` `DocumentTransition`, the module folders). Mark BUILT against SPECIFIED.
3. **Which of the four names is which.** Review, Release, Confirm and Act, and the incident "task for someone to do":
   state for each whether it is a state, a transition, a stage, a guard, a one-off action or does not exist yet.
4. **Reuse verdict, in numbers.** How many distinct workflow shapes exist, how many are the same shape under another
   name, and how many lines of code or data differ per module.

## Part B: the minimal structure (option a)

Evaluate, and keep small:

- (i) the status quo: `workflow.yaml` as the library defines it, one file per document type, copied per type;
- (ii) NAMED PRESETS, for example `review`, `release`, `confirm`, `act`: a document type's `workflow.yaml` or a
  component's descriptor says `uses: review` and adds only what differs (the approvers, the step-up flag, the
  deadline). Decide who would own the presets (the library or the application), where the "minimal workflow
  description of a component" would live, and how a document category (configuration only) and a module (code) both
  use it;
- (iii) a richer common model (stages, tasks with an assignee and a deadline). Only if a CURRENT or specified case
  needs it, and then which one. The incident "task for someone to do" is the candidate case: read
  `doc/concepts/category-incident-reports.adoc` and decide honestly whether it is a stage, a task record, or something
  not yet specified.

## Part C: alignment with pm-workflow and pm-web-app (option b)

Read `pm-workflow/README.adoc` and `pm-workflow/doc/developer/` (`workflow-dsl`, `workflow-ast`, `workflow-engine`,
`workflow-hypermedia`, `workflow-unit`, `workflow-verify`, `workflow-diagram`), then `pm-web-app/src/lib/actions`,
`navigation`, `views`, `vocabulary*` and the components named above. Answer, with evidence:

1. What problem do pm-workflow's units and state machine solve, and how much of it is the same problem as a document's
   lifecycle (states, guarded transitions, step-up as a guard, deadlines, stages)? List the real overlaps and the real
   differences (a plan versus a Git-stored signed document; a runtime engine versus data read by a library).
2. Who owns the format Audit Notary must follow? The format of `workflow.yaml` belongs to the library
   `git-document-repository`; the pm-* code is in another organisation (`de.planmarshall`, the module-structure
   specification at `/Users/oliver/git/plan-marshall-documentation/doc/specification/module-structure.adoc`). A
   common structure therefore concerns three repositories. Name the smallest honest form of "common":
   a shared VOCABULARY (the names of states, transitions and acts), a shared DESCRIPTION SHAPE (a schema both can read),
   a shared UI contract (the hypermedia "offered actions in the current state" that both web apps render), or a shared
   LIBRARY. Say what each costs and what it risks.
3. The UI side: Audit Notary reads the transitions the server offers (`DocumentTransition`, "the web app reads the
   user's rights from the session"). pm-web-app renders actions from a hypermedia state. Are these the same contract?
   Could the action bar, the act menu and the confirm dialog be one component for both? (INV-01 Part C compares the
   components in general; you only judge the workflow-facing ones.)
4. Does adopting any of it touch licence, dependency or module-structure rules? An owner decision is the only answer
   for a new dependency.

## Specific questions the result must answer

1. How is each of the small workflows modelled today, as data or as code, in one matrix?
2. How many are the same shape? Is a preset layer justified by the current population, or is the duplication too small
   to matter?
3. What is the minimal workflow description a component would carry, and where does it live (descriptor,
   `workflow.yaml`, both)?
4. What can be shared with pm-workflow and pm-web-app (vocabulary, description shape, UI contract, library), and
   which first step, if any, is worth taking now?
5. Which staged plans would change? In particular: does anything in PLAN-21 (proposals) already introduce a
   workflow or a state that the recommendation would shape?

## Boundaries with the other investigations

INV-01 owns the view contribution and the general component comparison; INV-03 owns permissions. A transition's right
(who may fire it) is a permission: say where the workflow names the right, and leave the model of the right to INV-03.
