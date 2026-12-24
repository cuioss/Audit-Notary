# PLAN-04: The server reads and validates the content elements: `categories`, `rail`, `content-language` and the module files; no query string in a metric

epic: configurable-content-implementation
workstream: WS-02

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The specification describes the complete configuration; the bootstrap reads `repositories`, `rights`, `oidc`, `web` and `fetch` only
(`configuration.adoc`, _State of the Bootstrap_). This plan adds what the content elements need, from the mounted directory the bootstrap reads
today: the switches, the rail, the content language and the module files, with their validation. The administration views and the rail request
of the server build on it. It writes nothing: the configuration area and the migration come with the placement map.
It also closes a leak the landing of PLAN-02 found: the metrics can hold the query string of a request.

## Deliverables

1. **The module registry of the server.** The four modules `samm`, `threat-models`, `incident-reports` and `isms` with their parts, what each part
   relies on, their settings and the catalogs they offer, as `configurable-content.adoc`, _Per Module_, lists them; one place in the code, which the
   validation reads.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **`categories` and `content-language`.** A module of the release or a document category under `categories/` without an entry is refused and the
   violation names it; `off: true` switches off; an unknown module and `exclude-kinds` on a module are refused. A `content-language` other than `en` and `de` is
   refused at the pointer `/content-language`, the same with SAMM on and off; a missing one is a violation that names the key, as for every scalar the
   application writes.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **`rail` and the module files.** The four refusals of `rail`; per `modules/<id>.yaml` the rules of _Validation_ in `configuration.adoc`: the
   file of a switched-on module is there, `module` equals the file name, no unknown setting or part, every declared part listed, no part `off` that
   another relies on, the reserved ids. The rules of severity `warning` (`ICON_UNKNOWN`, `FUNCTION_EMPTY`) give one `WARN` record, with its row in
   `audit-notary/doc/LogMessages.adoc`, and refuse nothing. `Violation` holds a path and a text today; it gains the code of the register.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java-cui:cui-logging
   - Persona: implementer
4. **The tests.** One test per rule, each with the pointer and the code of the register (`rest-api.adoc`, _The Codes of a Violation_), and one valid
   configuration of the four modules that equals the examples of `configurable-content.adoc`. `--validate-config` ends with 1 for an error
   and with 0 for a warning. In the mock, `ConfigurationAdminTest` and `SammModelVariantsTest` hold the list `en`, `de` and no longer derive it
   from the variants of the SAMM model.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: module-tester
5. **The pages.** _State of the Bootstrap_, the sentences "not built yet" of `configuration.adoc:27-36` and of _Validation_, and item 1 of
   `configurable-content.adoc`, _Implementation Order_, state what is built and what stays open: the migration that writes `content-language`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
6. **No query string in a metric.** The tag `uri` of the HTTP server metrics (`/q/metrics`) never holds the query string of a request, whatever its status and whether or not a path template matched. Quarkus takes the address with its query when no template matched: for every status from 400 except 404 with `quarkus.micrometer.binder.http-server.suppress4xx-errors` at its default `false`, for an answer below 300, and for a request the client reset (`HttpCommonTags.uri`, `HttpRequestMetric`, `VertxHttpServerMetrics` at 4.0.2.1). The rule joins AUN-DP-5 in `data-protection.adoc`, with the sources cited.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus, pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: implementer

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request. When the count passes it, the cut is the one _Size_ names, one part merged after the other.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- A configuration that the bootstrap accepts today and that names no content element is refused after this plan. No installation exists; the example
  configurations of the repository (tests, integration tests, `audit-notary/README.adoc`) are completed in the same pull request.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Order of the edits:** PLAN-01 (pull request #239) changes `configurable-content.adoc` (_Built of this page_ at the top), the note at the top of
  `configuration.adoc` and `ConfigurationAdminTest.java`. The run edits these three files last, after #239 is on `main` and `main` is merged into its branch.
- **Size:** about 45 files. Six deliverables in one plan are the owner's choice: the metrics fix rides here and gets no plan of its own.

## Owner's Choices

1. The metrics leak is fixed in this plan (owner, 2026-12-24).
2. The missing entry is refused and never read as off (owner, 2026-12-22). The list of languages is static, `en` and `de` (owner, with
   PLAN-17 of `ui-extensibility`).

## Done when

- Every rule of deliverables 2 and 3 has a test that names its pointer and its code, and the code is a row of the register.
- The configuration of the integration tests starts the native image, and `--validate-config` accepts it.
- No test of the mock compares `content-language` with the variants of the SAMM model.
- The pages name the migration as the one part of item 1 that is not built, beside the mock's part, which PLAN-05 builds.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.
- A test sends a marker in the query of a request refused with 401 below `/api/v1`, of a page of the web app answered with 200 and of a request that fails with 500, reads `/q/metrics` on the management port and finds the marker nowhere; the 401 and the 200 case fail without the change.

## Claim Labels

- OBSERVED: `ConfigurationLoader.java` reads no `categories`, `rail`, `content-language` or module file, read at `fe938f4f`.
  - verdict: corroborated | checked_at: 4fe2140efb2c581512dfc56b31b2e8eab548ebbd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: no hit for categories, rail, content-language or modules in audit-notary/src/main/java
- HYPOTHESIS: the closed icon set is known to the server only through the web app (`web-app/src/lib/icons/uiIcons.ts`); the run finds a way to check it without a copy that can drift, or leaves `ICON_UNKNOWN` out and says so on the page.
  - verdict: unverifiable | checked_at: 4fe2140efb2c581512dfc56b31b2e8eab548ebbd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: a design question the run settles; the icon set is in web-app/src/lib/icons/uiIcons.ts only
- HYPOTHESIS: the YAML parser the loader uses keeps what a pointer needs — confirm at `ConfigurationLoader.java:85-106`.
  - verdict: corroborated | checked_at: 4fe2140efb2c581512dfc56b31b2e8eab548ebbd | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: load() parses YAML to maps, lists and scalars (ConfigurationLoader.java:86-106), so a pointer follows from the walk; Violation holds a file or path and a text and has no code yet
- OBSERVED: a request without a matched template puts its address with the query into the metric tag `uri` — read in Quarkus 4.0.2.1 (`HttpCommonTags.uri`, `HttpRequestMetric.applyTemplateMatching`), not run; `RequestGate.java:79-83` answers 401 and the pages of the web app before a resource sets a template.
  - verdict: corroborated | checked_at: 4fe2140efb2c581512dfc56b31b2e8eab548ebbd | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: HttpServerConfig suppress4xxErrors defaults to false; HttpCommonTags.uri returns the path info, which HttpRequestMetric takes from request.uri(); read, not run

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/ConfigValidation.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/AuditNotaryLogMessages.java`
- OBSERVED: `audit-notary/doc/LogMessages.adoc`
- OBSERVED: `audit-notary/src/test/`
- OBSERVED: `audit-notary/README.adoc`
- OBSERVED: `integration-tests/src/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/SammModelVariantsTest.java`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/web/`
- OBSERVED: `audit-notary/src/main/resources/application.properties`
- OBSERVED: `doc/specification/data-protection.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-02
- Overlaps with: PLAN-01 in the three files _Order of the edits_ names; PLAN-05 in `configurable-content.adoc`.
- Adjacent to: the placement map, the configuration area and the rights per content element: later parts of ADR-0008, not staged.

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-04-server-reads-the-configuration-format.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
