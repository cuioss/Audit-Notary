# PLAN-24: The SAMM model and the scores on the server

epic: configurable-content-implementation
workstream: WS-08

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The server is the authority for the scores of a released assessment (AUN-SAMM-5) and has no code for them. This plan gives the application the SAMM model it ships, the check of the model files in a configuration, and the calculation of every figure with the tailoring. It needs no stored document, so it runs before step 5. The check of the model files works at once; the figures are used by step 7, which serves SAMM.

## Deliverables

1. **The model in the release.** The application carries OWASP SAMM v2.2.0, the English original and the German translation, each with its notice (CC BY-SA 4.0), and reads them into a typed model: business functions, security practices, streams, questions and answer sets. The files are those of the mock, which keeps its own until step 7; a test holds the two equal. The native image finds them.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus
   - Persona: implementer
2. **The check of the model files in a configuration.** The validation reads `modules/samm/models/<version>/` where it exists: an original that differs from the one the release ships is refused, and a translation that breaks _The Structural Rule_ of `category-samm.adoc` is refused, each with its file, place and code. A missing translation refuses nothing. A version whose original the release does not ship cannot be compared; that is reported as what it is and never as valid.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:java-security, pm-dev-java:junit-core
   - Persona: implementer
3. **The figures.** `ScoreCalculator`, the named CDI interface in `service` that `architecture-and-modules.adoc` plans, computes from a model, answers and a tailoring, unrounded: the scores per stream, practice, business function and overall; the maximum achievable; the gaps against the targets; the comparison of two assessments with the practices whose tailoring differs. A practice left out, alone or with its function, counts 0 in the averages, has no gap, and keeps its answers and its target. Two model versions are refused as `MODEL_VERSIONS_DIFFER`.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
4. **One set of cases for both sides.** A file of cases below `web-app/src/test/`, as `return-cases.json` is one, holds answers and expected scores; the tests of `ScoreCalculator` and of `scores.ts` read it. The cases with a tailoring are marked, and only the server reads them until PLAN-15 teaches `scores.ts` the tailoring.
   - Skills: pm-dev-java:junit-core, pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. **The pages.** `category-samm.adoc` loses "not built yet" where this plan builds it, `configuration.adoc` states the check, a new violation code gets its row in `rest-api.adoc`, and the README of `audit-notary` names the parts.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- No request is answered by the application that the mock answers today, and no row of `answers.txt` moves: SAMM moves whole, with step 7.
- `web-app/src/lib/samm/scores.ts` keeps its behaviour.
- The texts of new violation codes in the web app are PLAN-07's, deliverable 6; a new code is named in the landing message.
- `doc/specification/architecture-and-modules.adoc`, `category-isms.adoc`, `category-incident-reports.adoc`, `doc/use-cases/09-categories.adoc`, `doc/development/README.adoc` and the root `pom.xml` belong to PLAN-23, which may run beside this plan; a correction they need is named in the landing message.
- No file of a model is fetched from the internet by the application, and the configurations of the tests stay valid without model files.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- A statement about an external product cites its source.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the owner. A failed read is `unknown`, never `0`, and blocks the merge.
- After the merge both results of `e2e-sweeps.yml` and the job `integration-tests / test` are read at the merge commit and named in the landing message.
- **Size:** about 40 files, by an estimate.

## Owner's Choices

1. The points 172, 173 and 176 to 178 of 2026-12-25: a practice keeps its own switch when its function is switched off; the target of a practice left out stays and counts 0; it has no gap; the tailoring recorded at the release decides for a released assessment.

## Done when

- With Threat Assessment left out, the maximum of Design is 2.0 and the overall maximum 2.8, unrounded.
- The shared cases pass on both sides, and a changed expected figure fails both.
- A changed word in the original and a translation with a missing id are each refused by `--validate-config` with the file and the place; a missing translation is not.
- A configuration without model files is as valid as before.
- The native integration tests pass at the merge commit, and the native image reads the shipped model.
- Both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: no class `ScoreCalculator` exists; `scores.ts` names it as the authority and computes without a tailoring, read at `4c7bf8c7`.
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: the only mention is web-app/src/lib/samm/scores.ts:7
- OBSERVED: the mock holds the model v2.2.0 in English and German with a notice each, and no model file of v2.1.0, which `ModuleRegistry.SAMM_VERSIONS` and the configurations of the tests pin as well, read at `4c7bf8c7`.
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: samm-model-v2.2.0.json and .de.json with two NOTICE files; ModuleRegistry.java:107 names v2.1.0 and v2.2.0
- OBSERVED: `ModuleFileReader` checks `models` and `tailoring` of `modules/samm.yaml` and reads no model file; _The Structural Rule_ is checked by `SammModelVariantsTest` of the mock only, read at `4c7bf8c7`.
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: ModuleFileReader.models and tailoring; web-mock SammModelVariantsTest
- OBSERVED: `category-samm.adoc` says that the validation of a configuration is the place that refuses a changed original and a broken translation, and that neither refusal exists, read at `4c7bf8c7`.
  - verdict: corroborated | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: category-samm.adoc, Language of the Model (Editing) and The Structural Rule
- HYPOTHESIS: the names of the files in `modules/samm/models/<version>/` are not specified; the run chooses them, `<language>.json` by proposal, and writes them into `configuration.adoc`.
  - verdict: unverifiable | checked_at: 4c7bf8c7 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: configuration.adoc names the directory and no file name

## Expected Surface

- OBSERVED: `audit-notary/src/`
- OBSERVED: `audit-notary/README.adoc`
- OBSERVED: `integration-tests/src/`
- OBSERVED: `web-app/src/test/`
- OBSERVED: `web-app/src/lib/samm/scores.test.ts`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: nothing in flight; PLAN-23 shares no file with it.
- Adjacent to: step 7, which serves SAMM with these figures; PLAN-15, which brings the tailoring to `scores.ts`.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-24-samm-model-and-scores.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
