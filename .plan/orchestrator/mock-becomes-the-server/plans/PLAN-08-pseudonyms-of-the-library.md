# PLAN-08: The scripted answers and the tests use the pseudonyms of the library

epic: mock-becomes-the-server
workstream: WS-02

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

A person's pseudonym is `p-` and 26 characters of Crockford base32 in the library, and `p-` and six hexadecimal digits in the scenarios. Once the application answers the persons, a document the mock still scripts must name the same person as the directory. This plan gives every scripted answer the library's form before the area moves.

The data files are not rewritten: 363 of them hold a pseudonym, and each goes away with the step that moves its area. The short form is a shorthand of the files, expanded where they are read.

## Deliverables

1. **The mock serves the library's form.** Where `web-mock` reads a scenario or a data file, each `p-` with six hexadecimal digits becomes `p-01JZP000000000000000` followed by the six digits in upper case. The rule is a function of the text, with no table: it is unique, keeps the order of the ids and needs no list of persons. It covers the keys of the routes too, so a request that names a person in its path matches. A test walks the served answers and fails when one holds the short form.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The unit tests of the web app read the same form.** `scenarioFetch.ts` applies the rule in `loadScenario` and `bodyOf`; the tests that read a data file by themselves take a helper that does. The persons a test names come from one place, as the ids of the SAMM scopes do (`web-app/src/lib/test/sammIds.ts`). A literal that never meets scenario data may stay when it has no meaning beyond its test.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
3. **The end-to-end tests and the tests of the mock.** Both take the persons from one place each. `PSEUDONYM` in `web-e2e/tests/helpers/directory.js`, which proves that no page shows a pseudonym, matches the library's form; left as it is, it would pass on every page.
   - Skills: pm-dev-frontend:javascript, pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: module-tester
4. **The pages.** The examples of `rest-api.adoc` hold the library's form, because tests compare them with the served answers; `web-mock/README.adoc` states the shorthand and its rule. The row of `PUT /api/v1/directory/me` says that the library keeps the name and the memberships of a bound entry fixed and has no write for them; it has one (GDR-DIR-2, `GitPersonDirectory.saveNameAndMemberships`), and the row and _Open Questions_ follow.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the owner. A failed read is `unknown`, never `0`, and blocks the merge.
- After the merge both results of `e2e-sweeps.yml` and the job `integration-tests / test` are read at the merge commit and named in the landing message.
- No text and no look of the web app changes, and no row of `rest-api.adoc` changes its fields.
- **Size:** about 65 files, by a count at `620bb440`: 55 name a pseudonym outside the data.

## Owner's Choices

None open. That the data files keep the shorthand is the orchestrator's decision (`epic.md`, _Decisions_, 2027-01-01).

## Done when

- No answer the test server gives for any primary profile and state holds a match of `p-[0-9a-f]{6}` that is not part of a longer id, and a test asserts it.
- Every pseudonym a served answer holds matches `p-[0-9A-HJKMNP-TV-Z]{26}`, with a test.
- `PSEUDONYM` matches the pseudonym of the signed-in user as the session answers it, asserted once.
- A request with a person's pseudonym in its path answers as before.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the library accepts `p-[0-9A-HJKMNP-TV-Z]{26}` only (`Pseudonyms.java`, `FORM`), and the first character of a generated one is `0` to `7`, read at `85bbeecb` of `git-document-repository`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01; library at 85bbeecb
- OBSERVED: every scenario and data file reaches the mock through `ScenarioRegistry.readResource` and `load` (a file outside the class path), read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01; library at 85bbeecb
- OBSERVED: `scenarioFetch.ts` reads a scenario in `loadScenario` and a data file in `bodyOf`; `lens.test.ts` and `new.test.ts` of the incidents import data files directly, and `figures.test.ts`, `history.test.ts`, `scores.test.ts` and `tableTexts.test.ts` read them with `fs`, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01
- OBSERVED: `web-e2e/tests/helpers/directory.js:156` defines `PSEUDONYM` as `/\bp-[0-9a-f]{6}\b/`, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01
- OBSERVED: no Java file under `web-mock/src/main`, `test-server/src` or `audit-notary/src` holds a short pseudonym, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: read by the orchestrator while step 4 was cut, 2027-01-01
- HYPOTHESIS: no text of a scenario holds `p-` and six hexadecimal digits that is no pseudonym, such as a part of a hash; the run lists the 152 ids and looks at those that occur once.
  - verdict: unverifiable | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: 152 distinct ids counted; those that occur once were not looked at one by one

## Expected Surface

- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/scenario/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/`
- OBSERVED: `web-app/src/test/return-cases.json`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/specification/rest-api.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-03
- Overlaps with: PLAN-22 of `configurable-content-implementation` in `rest-api.adoc`, other sections.
- Adjacent to: PLAN-09, which changes no file of this plan.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-08-pseudonyms-of-the-library.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
