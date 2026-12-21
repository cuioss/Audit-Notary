# INV-02 in brief: the small workflows

The short version of `RESULT-INV-02.md` in this folder. The citations are there.

## The answer in four lines

1. **One workflow file per document type stays the model.** It is a short `workflow.yaml` in the library's format.
2. **No presets.** There is only one real workflow shape, and a preset would hide structure in code.
3. **Nothing shared with pm-workflow or pm-web-app.** The two are different problems, and pm is proprietary.
4. **One small follow-up plan:** fix SAMM, and point the specification at the library's format.

---

## 1. What exists today

```text
                     workflow.yaml          offered transitions          buttons
                     ─────────────          ───────────────────          ───────
  Library            parses + runs it  ──►  (planned: PLAN-15 query)
  (git-forms)        BUILT, other format

  Server             —  nothing  —          —  nothing  —
  (audit-notary)     no git-forms dependency, no transition request

  Mock               15 files (JSON)   ──►  transitions[] in each read
                     BUILT

  Web app                                   DocumentTransition     ──►  TransitionBar
                                            {id,to,right,stepUp,        ReleaseFlow
                                             release}                   StepUpDialog
                                            BUILT                       BUILT, shared
```

The web app is ahead of the server. It already renders whatever transitions the server offers. Only SAMM bypasses this
with its own hard-coded button.

## 2. There is really only one workflow

All 15 mock files have this shape:

```text
              <p>.submit                    <p>.release
   ┌───────┐  right: edit     ┌───────────┐ right: approve   ┌──────────┐
   │ draft │ ───────────────► │ in-review │ ───────────────► │ released │
   └───────┘  no step-up      └───────────┘ STEP-UP          └──────────┘
                                                              tag + merge
       ▲                                                          │
       └──────── first save after release (re-release types) ─────┘
                 (released-once types: frozen instead)
```

| Used by | Files | Differs in |
|---|---|---|
| test-note, threat model, incident, meeting minutes, access review, supplier (2), ISMS (5) | 13 | only the prefix `<p>` |
| SAMM (scope, assessment) | 2 | **a mock bug:** no `submit`, no `in-review`, against the SAMM specification and the web app |

Some types add things to this shape, but not other transitions:

```text
  incident only:   stages (5, beside the states)   +   deadlines (6 rules: GDPR, NIS2)
  per module:      released once → frozen   |   released many times → back to draft
```

## 3. Your five names, mapped

```text
  Review   ──► NOT a workflow. One word for five things:
               state "in-review" · the release page · threat-model act "Start the review"
               · incident stage "review" · Due kind "review"

  Release  ──► a TRANSITION (into the last state): step-up, tag, its own page

  Confirm  ──► NOT modelled. Only the UI uses the word:
               step-up "confirm your identity" · danger dialogs · yearly directory-entry check

  Act      ──► NOT modelled. The design word for any button.
               A transition is a "status act".

  Task for ──► does NOT exist, and is not specified.
  someone      Incident actions are table rows with a ticket id and a role; the ticket
               system holds the real task. The library has specified "computed tasks"
               (notify: <team>/<role> on a state) but not built them; you deferred
               assigning work to a person.
```

## 4. Why no presets

```text
  Option                         Saves               Costs
  ─────────────────────────────  ──────────────────  ─────────────────────────────────
  (i)  keep one file per type    —                   13 lines per type, 2 tokens differ
  (ii) presets "uses: review"    ~10 lines per type  a library feature (it refuses unknown keys)
                                                     + reverses your decision (i):
                                                       "no hidden default"
  (iii) tasks with assignee      —                   no current case needs it
```

A free extra: the library already lets several document types point at **one** file. That would remove the five
identical ISMS copies with no new mechanism (decision C).

## 5. Where the workflow lives

```text
  Module (SAMM, incidents, …)            Document category (files only)
  ───────────────────────────            ──────────────────────────────
  categories/<id>/<kind>/workflow.yaml   configuration repo: categories/<id>/…
  shipped with the release = CODE        written by the admin = STRUCTURE
  read-only                              editable
            │                                        │
            └──────────── same library parser ───────┘
                                │
                     server: transitions[]  ──►  TransitionBar

  Never in a module descriptor. The labels stay structure:
  the states' display descriptor and the transition catalogue keys.
```

## 6. pm-workflow / pm-web-app: same word, different problem

```text
                    Audit Notary                      pm-workflow
                    ────────────                      ───────────
  what moves        a signed document in Git          an LLM plan run
  states            2-3, data                         many, a DSL, sub-workflows
  who acts          people with a right               one operator + model roles
  step-up           yes, per transition               no
  stages            parallel, conditional, signed     sequential phases
  runtime           none (one transition per request) an interpreter
  licence           FSL / Apache                      proprietary, never released
```

They share one idea: the server lists what can be done now, and the UI shows only that. Audit Notary already has it
(`transitions[]`), and the library plans to compute it (PLAN-15). pm-web-app's ActionBar builds its acts from tables
in the client, so it is a design reference at most, not a shared component.

## 7. Proposed follow-up: PLAN-W1 "Workflow alignment" (~11-14 files)

```text
  now ─────────────────────────────────────►  after library PLAN-15 merges ──────────►

  [1] SAMM mock: add submit + in-review   ─►  [3] spec: "the workflow.yaml format is the library's"
  [2] SAMM sheet uses TransitionBar           [4] spec: transitions[] = the library's query
      (via /audit-notary-design)              [5] (if C = yes) one shared file per category
```

**Effect on the running and staged plans:** none.
- PLAN-21 adds no workflow, state or transition. Its dated exception is a Due item, not a workflow.
- PLAN-06 deliverable 3 (states read from the workflow) fits.
  - Side note: ADR-0007 still calls `WORKFLOW_STATES` code, and PLAN-06 removes it.

## 8. Your decisions (one word each)

| | Question | Recommended |
|---|---|---|
| A | Add a preset layer (`uses: review`)? | **no** |
| B | Drop the category prefix from transition ids (`isms.submit` → `submit`)? | **no** (the ids are on the REST and MCP wire) |
| C | May one category share one workflow file across its document types? | **yes**, allowed, not required |
| D | Write a vocabulary sentence mapping Audit Notary's words to pm's? | **no** |
| E | Depend on pm-workflow or pm-web-app? | **no** (proprietary, never released) |
