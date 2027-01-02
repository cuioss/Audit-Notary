# PLAN-23: The definitions of SAMM, the ISMS and the incident reports

epic: configurable-content-implementation
workstream: WS-08

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The application stores no document yet. Before it can (step 5), each document type needs its definition in the form the Git library loads: kind, schema, workflow, stages and template. This plan creates the Maven module `categories` with the definitions of SAMM, the ISMS and the incident reports, and proves with the library itself that each one loads. Nothing in the running application uses them yet; step 5 does.

## Deliverables

1. **The module `categories`.** A jar with resources only, first in the reactor, as `architecture-and-modules.adoc`, _Maven Modules_, plans it: `categories/<module>/kinds.yaml` with the files of each kind below, and a `README.adoc`. Its tests use `git-forms` and `git-store`, in test scope, in the version the root POM manages for the other libraries. No other module depends on it yet.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
2. **SAMM and the ISMS.** `scope` and `assessment` of SAMM; `policy`, `isms-scope`, `audit-report`, `management-review` and the numbered `risk` of the ISMS. Fields, mandatory fields and value sets are those of the specification and of the schemas the mock serves. A reference names its catalogs with `gdr-catalogs`, a person carries `gdr-person`, and the parts that are saved apart carry `gdr-split`. The `subject` of a SAMM scope is the `oneOf` of AUN-SAMM-2. The alias of a kind is the id of its module.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
3. **The incident reports.** `incident` with its stages and their parts (AUN-IR-1, AUN-IR-3) and with the deadlines of AUN-IR-2 that the library can express. A deadline it cannot express is not rebuilt in another form: the page and the landing message name it with the rule the library lacks.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
4. **The tests.** Each `kinds.yaml` loads through `KindConfiguration`. For each kind: an example document is valid, one without a mandatory field is refused at the step that asks for it, the states and transitions are those the specification names with their step-up, and the template renders the example. A test compares the fields, the mandatory fields and the value sets with the schema the mock serves for the kind, and lists every wanted difference by name.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: module-tester
5. **The pages.** The library reads a workflow as a unit with the suffix `.cwf` and the stages and deadlines from a file of their own, and refuses an unknown key in `kinds.yaml` that does not start with `x-`. The pages describe a module's definition in that form, where they say `workflow.yaml` today. For the document categories, whose files an administrator edits, the page names the two differences as open points and decides neither: the workflow's format, and `display` in `kinds.yaml`. `doc/development/README.adoc` names the module.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency beyond `git-forms`, which the owner approved on 2026-12-29 and the build already holds through `git-directory`. `.github/project.yml` is not touched.
- **Threat models are not part of it:** the format of a model is an open question of its concept (AUN-TM-2). Neither are the catalog declarations, whose place waits for the owner, nor the category `test-note`, which comes with step 5.
- The application, the test server and the mock are not changed: no answer and no row of `answers.txt` moves.
- `doc/specification/category-samm.adoc`, `configuration.adoc` and `rest-api.adoc` belong to PLAN-24, which may run beside this plan; a correction they need is named in the landing message.
- Where the specification and the mock's schema disagree, the specification decides; where neither answers, the run asks the owner and does not invent a rule.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- A statement about an external product cites its source.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 50 files, by an estimate.

## Owner's Choices

1. `git-forms` is approved for the build (2026-12-29, decisions of `mock-becomes-the-server`, handle-open item 8).
2. The fields of an incident lie in the part of their stage; `title` alone stays in `document.yaml` (2026-12-25).

## Done when

- `./mvnw -pl categories -am test` loads every definition through `KindConfiguration`, and a definition with an unknown key fails it.
- Every kind of deliverables 2 and 3 has an example that validates, a refused one and a rendered output.
- The comparison with the mock's schemas passes, and each listed difference has its reason.
- The landing message names every deadline the library cannot express.
- No page says that a module's workflow is `workflow.yaml`, except a page PLAN-24 holds.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the Maven module `categories` does not exist; the root POM lists six modules and manages no version of `git-forms`, read at `4c7bf8c7`.
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: pom.xml modules and dependencyManagement: git-core, git-store, git-directory, git-testing; no categories directory
- OBSERVED: `KindConfiguration` of `git-forms` refuses a key of a kind that it does not know and that does not start with `x-`, and a workflow is a unit with the suffix `.cwf`, read at `450f4593` of `git-document-repository` (`git-forms/doc/usage.adoc`, _Configuration files_).
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: KindConfiguration.java:150-163 and usage.adoc, Configuration files, at 450f4593 of the library
- OBSERVED: `RegistryEntries` gives a content element its id as its alias, and a document type with a place of its own the alias `<element>--<type>`, read at `4c7bf8c7`.
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: RegistryEntries.of: key.replace of / by --, elements before document types
- OBSERVED: the mock serves the schemas and states of the ISMS and the incident reports as `categories-<module>-schema.json` and `-states.json`, read at `4c7bf8c7`.
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: scenarios/data/categories-isms-schema.json, categories-incident-reports-schema.json and their states files
- HYPOTHESIS: the mock serves no schema of SAMM under that name; the run reads the SAMM fields from `category-samm.adoc` and the mock's assessments, and compares with what it finds.
  - verdict: unverifiable | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: no categories-samm-schema.json among the data files; what the run compares with is its own choice
- HYPOTHESIS: the library's stages express the stages of an incident with their completion and reopening; confirm at `StageSet` before deliverable 3.
  - verdict: unverifiable | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: the library has StageSet with complete and reopen; not tried with the incident's stages

## Expected Surface

- HYPOTHESIS: `categories/` (created by this plan)
- OBSERVED: `pom.xml`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/specification/category-isms.adoc`
- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/development/README.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: nothing in flight; PLAN-24 shares no file with it.
- Adjacent to: step 5, which loads these definitions in the application.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-23-definitions-of-the-modules.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
