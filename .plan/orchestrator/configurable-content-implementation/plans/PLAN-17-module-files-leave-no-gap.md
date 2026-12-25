# PLAN-17: The validation of a module file leaves no gap and reports no false error

epic: configurable-content-implementation
workstream: WS-02

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The server validates the module files since #246. Reading the merged code found small gaps: `labels` is checked for its shape only, a list that cannot be read causes false errors about the entries that refer to it, and no
test fails when the registry loses an entry of a catalog. This plan closes them. It changes the server's validation and its tests, and two places of the documents.

## Deliverables

1. **The labels are complete.** The registry names, per module, the fields whose values the module's logic turns on (`<document type>.<path of the field>`) and the values of each, in the declared order, as the examples of
   `configurable-content.adoc`, _The Complete Module Configuration_, list them. In `modules/<id>.yaml` a field the module does not declare is `UNKNOWN_PROPERTY`, a declared field that is missing is `REQUIRED`, a declared value that
   is missing is `ENTRY_MISSING`, and a value the field does not have is `ENUM`, each at its pointer. The checks of today stay: a descriptor per value, no value twice, no `off`.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **No error about a list that could not be read.** A `kinds.yaml` whose list `kinds` is missing or is no list gives its own violation and no `UNKNOWN_KIND` for the document types of `exclude-kinds`; `CategoryDefinitionReader.read` answers empty then, as its
   Javadoc says. SAMM settings whose `models` is missing or is no list give their own violation and no `REFERENCE_NOT_FOUND` for the versions of `tailoring`. A list that is read and is empty still refuses the entries that refer to it.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **The tests.** A case in `ContentRulesTest` for each rule of deliverable 1 with its pointer and code; a case for each of the two lists of deliverable 2 that expects the one violation and no other. `ModuleRegistryTest` states the offered entries of the four
   catalogs and the label fields with their values, written out and not taken from the registry, so that a lost entry fails.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: module-tester
4. **The sources and the pages.** The two comments of `ConfigurationFiles.java` on what Jackson does with a key written twice, a second document and an alias cite the documentation they were checked against, or drop the claim. The row `ENTRY_MISSING` of
   `rest-api.adoc` names a value of a label field; the row `labels` of the table in `configurable-content.adoc`, _The Complete Module Configuration_, says that the list is complete.
   - Skills: pm-dev-java:javadoc, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- PLAN-11 runs beside this plan and changes `configuration.adoc` and other parts of `rest-api.adoc`. This plan touches one row of `rest-api.adoc` and leaves `configuration.adoc` alone; a sentence _Validation_ needs there is named in the landing message.
- No code of a violation is added: every code above is a row of the register.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 12 files.

## Owner's Choices

1. This plan runs as a third one beside PLAN-03 and PLAN-11 (2026-12-25).
2. `KIND_REQUIRED` and the texts of the violation codes in the web app are not part of it.

## Done when

- `labels: {}` and a misspelt field below `labels` are refused, and `--validate-config` ends with 1 for each; both are accepted at `33e3ac3c`.
- An unreadable `kinds` list with `exclude-kinds`, and SAMM settings with `tailoring` and without `models`, each give one violation.
- Taking any one entry out of a catalog or a label field of the registry fails a test.
- The module files of the tests and of the integration tests are accepted without a change to their labels, or the change is explained in the landing message.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `ModuleFileReader.labels` walks the fields that are there and compares them with nothing, and `ModuleDeclaration` holds no label field, read at `33e3ac3c`.
- OBSERVED: `CategoryDefinitionReader.documentTypes` answers an empty set for a `kinds` that cannot be read, and `ContentReader.excludedKinds` then reports `UNKNOWN_KIND`, read at `33e3ac3c`.
- OBSERVED: `ModuleRegistryTest` asserts parts and document types and no catalog entry, read at `33e3ac3c`.
- HYPOTHESIS: the examples of the concept list every field and value the modules' logic turns on; compare with the `enum`s of the mock's schemas, and name a difference in the landing message without widening the plan.

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/config/`
- HYPOTHESIS: `audit-notary/src/test/resources/config/modules/` (only when a module file lacks a declared label)
- HYPOTHESIS: `integration-tests/src/main/docker/audit-notary-config/modules/` (the same)
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-11 in `rest-api.adoc`, in another section; PLAN-05 in `rest-api.adoc` and `configurable-content.adoc`.
- Adjacent to: the views of a module (PLAN-08), which edit what this plan validates.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-17-module-files-leave-no-gap.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
