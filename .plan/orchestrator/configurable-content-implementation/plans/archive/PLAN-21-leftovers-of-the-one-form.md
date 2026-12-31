# PLAN-21: The leftovers of the one form for addresses

epic: configurable-content-implementation
workstream: WS-03

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

PLAN-06 gave every web address the form `/<element>/<type>/<id>`. Its analysis found seven minor points. The configuration check accepts ids that then have no working address or link, four passages describe the login's return check
wrongly, one test of the mock has a gap, and four scopes of the mock still have a readable id. This plan settles them before the application serves documents.

## Deliverables

1. **The ids of a document category and of a document type.** The validation of the configuration, at the start and with `--validate-config`, refuses with `ID_PATTERN` an id of a document category or of a document type that a link cannot name: both match `[a-z0-9-]+` (GDR-STORE-28 of
   the library) and begin with a letter or a digit, and a type is not longer than the rule of `canonical-addresses.json` allows. `q` and `mcp` are reserved for a document category (`RESERVED_ID`), in `ModuleRegistry.RESERVED_IDS` and under `rule.reserved`, because the application answers
   `/q/` itself and `/mcp` is the address of the MCP server. The pages that list the pattern and the reserved segments say the same.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: implementer
2. **The drift test of the mock.** `ServedAddressesTest` reads the address of a document category with the category's grammar, so it fails for one that no parser reads, for example `/test-note/my-note`. An element without any grammar is a finding, not a pass.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: module-tester
3. **The ids of the other SAMM scopes.** The scopes `shop`, `identity`, `organisation` and `mobile` of the mock and their assessments get ULIDs, as the scope Payments has them, in the data, the answers, the links and the tests. The tests take them from the places that hold those of Payments
   (`web-e2e/tests/helpers/samm-ids.js`, `web-app/src/lib/test/sammIds.ts`, `SammIds.java`). The two pages that name the exception no longer do.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core, pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: implementer
4. **The pages and the comments.** The four passages on a query in a login's `return` say what the readers do: each query name of the rule is accepted on every address of the form, and one the route does not have is ignored when the address is read. `persons` is no first segment of a web address. The risk
   of ADR-0008 on links that name an alias follows the path form. The comments that name an old address, `<alias>/<kind>/<id>` for an element or a section by a wrong title are corrected.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles, pm-dev-frontend:javascript
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- The return check keeps its behaviour: it checks the form only (the owner's answer to PLAN-06), and `ReturnAddresses` gets no new task (ADR-0004). The two names under `rule.reserved` are data it reads already.
- The `segment` of `canonical-addresses.json` also serves the catalogs and the fixed lenses. It does not change; the narrower pattern is the rule for the two kinds of id of deliverable 1.
- No text and no look of the web app changes.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 75 files, by an estimate. Above 100: deliverable 3 as a part of its own, after the others.

## Owner's Choices

1. All seven findings go into one small plan (2026-12-30).
2. The id segment of a SAMM scope and of an assessment is its ULID (choice 2 of PLAN-06); it holds for every scope of the mock.

## Done when

- `--validate-config` refuses a document category `q`, one called `mcp`, one called `supplier.assessment` and a document type `Note_v2`, each with a test; the configurations the repository delivers still pass.
- The return check refuses `/q/note/x` and `/mcp/note/x`, as rows of `return-cases.json` that all three readers pass.
- `ServedAddressesTest` has a case that fails for `/test-note/my-note`, and its walk over the served answers passes.
- No served address and no served link of the mock names `shop`, `identity`, `organisation` or `mobile` as a SAMM scope.
- No page says that a query of the rule is refused on an address of the form, and no comment names `/threat-models/{service}/new` or `/threat-models/{service}/{model}/release` as an address of the web app.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `CategoryDefinitionReader` checks the id of a category against `segment`, which allows `.` and `_`, and the id of a document type for a duplicate only (`:38-42`, `:54-68`), read at `86f40a9b`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines while PLAN-06 was analyzed (landings/PLAN-06.md)
- OBSERVED: neither `ModuleRegistry.RESERVED_IDS` (`:115-116`) nor `rule.reserved` (`canonical-addresses.json:49`) holds `q` or `mcp`, while `RequestGate.java:135` leaves `/q/` out of the web app's pages and `mcp-server.adoc:24` puts the server at `/mcp`, read at `86f40a9b`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines while PLAN-06 was analyzed (landings/PLAN-06.md)
- OBSERVED: GDR-STORE-28 of the library asks for `[a-z0-9-]+` for an alias, a kind and the name of a pair, and `[A-Za-z0-9_-]+` for an id (`git-store.adoc:600`), read at `978046c2`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines while PLAN-06 was analyzed (landings/PLAN-06.md)
- OBSERVED: `isReadByItsGrammar` passes an address of an element without a module grammar (`ServedAddressesTest.java:188-192`), read at `86f40a9b`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines while PLAN-06 was analyzed (landings/PLAN-06.md)
- OBSERVED: the passages on a refused query are `web-app.adoc:269-271` and `rest-api.adoc:3680`, `:4261-4262` and `:5450`; `return-cases.json` accepts such a query (`/incident-reports?at=v1`), read at `86f40a9b`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines while PLAN-06 was analyzed (landings/PLAN-06.md)
- OBSERVED: the old form of a threat model's address stands in seven comments: `ThreatModelsView.svelte:42`, `ThreatModelReleaseView.svelte:45`, `NewModelSheet.svelte:13`, `RecipeChoice.svelte:18`, `web-e2e/tests/helpers/wizard.js:6`, `threat-model-wizard.spec.js:53` and `threat-models.spec.js:48`, read at `86f40a9b`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines while PLAN-06 was analyzed (landings/PLAN-06.md)
- HYPOTHESIS: about 45 files name one of the four scopes in an address, a link or a request; other files of the mock hold the bare id. Count them before the first edit of deliverable 3 and apply the cut of _Size_.
  - verdict: contradicted | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/analyze | rescoped: yes | evidence: 85 files changed in #333; the cut of Size was applied

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/canonical-addresses.json`
- OBSERVED: `web-app/src/test/return-cases.json`
- OBSERVED: `web-app/src/lib/`
- OBSERVED: `web-mock/src/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-06
- Overlaps with: PLAN-03 of the epic `mock-becomes-the-server`, which changes the mock, the configuration package and the same pages. The two never run beside each other.
- Adjacent to: PLAN-09, which changes the reader of a category's definition for other rules.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-21-leftovers-of-the-one-form.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
