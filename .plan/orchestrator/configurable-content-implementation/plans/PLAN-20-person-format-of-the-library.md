# PLAN-20: The schemas mark a person field with the library's format

epic: configurable-content-implementation
workstream: WS-07

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

A schema of the mock marks a field that names a person with `"x-person": true`, a keyword of our own. The library checks a person field by `"format": "gdr-person"` (GDR-FORMS-13) and checks nothing for ours, so a document could name
a person who is not in the directory. This plan changes the schemas, the form kit and the pages to the library's format, as PLAN-12 did for the catalogs of a link field.

## Deliverables

1. **The schemas and the form kit.** Every person field of the mock's schemas carries `"format": "gdr-person"` in place of `"x-person": true`, also in the schemas held as the text of a file. `schema.ts` chooses the `PersonPicker` for a string of that
   format, at the place `x-person` has in the order of the rules, and no longer reads `x-person`. A list of persons is read on its items, as a list of links is.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The tests.** The unit tests of the form kit and the tests of the mock use the format. `SchemaKeywordsTest` fails for a schema object with `x-person` and for `gdr-person` on anything but a string or a list of strings, where the library checks nothing.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-frontend:jest-testing
   - Persona: module-tester
3. **The pages.** Every page that names `x-person` names the format and cites GDR-FORMS-13. `data-protection.adoc` and the save row of `rest-api.adoc` state the library's rule: a newly entered value that is no current member of the directory is refused at the
   pointer of the field or of its item, with `REFERENCE_NOT_FOUND`; a value the document already holds stays, also of a former member; while the directory cannot answer, the save answers `503 GIT_UNAVAILABLE`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request; about 26 are expected.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- The look and the interaction do not change; a picture that changes is a defect.
- The other keywords of the application (`x-catalog` of a tag field, `x-asciidoc`, `x-free-text`) stay as they are.
- A statement about the library cites its requirement by absolute address in `doc/requirements/`, read at the library's `main`, not from this spec.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.

## Owner's Choices

1. The person field follows the library (2026-12-26). No installation exists, so `x-person` is not accepted beside the format and nothing is migrated.

## Done when

- `git grep -n "x-person" -- . ':!.plan'` finds only tests that prove its refusal.
- `SchemaKeywordsTest` fails at `d6ca37b8` with the new rule and passes at the head.
- The end-to-end tests of the person picker pass without a change to their expectations.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `x-person` is in 24 files outside `.plan`: 14 data files of the mock, `ProfilesTest.java`, `schema.ts`, `schema.test.ts` and 7 pages, read at `d6ca37b8`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: git grep x-person: 24 files outside .plan
- OBSERVED: the 14 data files hold 31 person fields, 19 of them in a schema held as text; the 29 in files that parse are all of the type `string` and none has another `format`. `admin-category-test-note-problems.json` holds two in a text that is broken on purpose, read at `d6ca37b8`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: every schema of the 14 files walked, the texts parsed as JSON; the broken text counted by its two matches
- OBSERVED: `referenceKind` of `web-app/src/lib/forms/schema.ts` chooses the person before AsciiDoc and the document reference, read at `d6ca37b8`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: schema.ts, referenceKind: catalog, person, asciidoc, document reference, dates
- OBSERVED: the library refuses a newly entered value that is no current member, keeps a held one valid and answers unavailable for a stale directory (`doc/requirements/git-forms.adoc`, GDR-FORMS-13), read at the library's `5e1fbbf`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: library 5e1fbbf, git-forms.adoc GDR-FORMS-13 and the outcome table of its design
- OBSERVED: `SchemaKeywordsTest` lists `gdr-person` among the library's formats already and judges no `x-person`, read at `d6ca37b8`.
  - verdict: corroborated | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: SchemaKeywordsTest.java:67
- HYPOTHESIS: the register names no code for a refused person of a document field, and `REFERENCE_NOT_FOUND` is the one that fits; confirm at the save row of `rest-api.adoc` and at the mock's states before deliverable 3.
  - verdict: unverifiable | checked_at: d6ca37b83017f1c5b25894f53edfd9662a0734e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: the register names no code for it; the run confirms at the save row and the states of the mock

## Expected Surface

- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/ProfilesTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/SchemaKeywordsTest.java`
- OBSERVED: `web-app/src/lib/forms/schema.ts`
- OBSERVED: `web-app/src/lib/forms/schema.test.ts`
- OBSERVED: `doc/concepts/choices-and-catalogs.adoc`
- OBSERVED: `doc/concepts/staged-documents.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-12
- Overlaps with: PLAN-05 in `rest-api.adoc`, `web-app.adoc` and the folder of the mock's data, where the two change different files as far as the specs say; the one that lands second merges `main` first. PLAN-19 changes the same schemas and never runs beside it.
- Adjacent to: the check of a person on the server, which comes with the documents.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-20-person-format-of-the-library.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
