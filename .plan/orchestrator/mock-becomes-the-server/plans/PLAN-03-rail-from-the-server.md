# PLAN-03: The application answers the rail, the first area that leaves the mock

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The web app reads its rail from `GET /api/v1/rail`, and only the mock answers it: the web app the application serves shows a permanent notice and no modules. This plan answers it in the application and takes it out of the mock. It is the first area that moves, so it also settles how the web unit
tests get their data: from answers recorded from the test server.

## Deliverables

1. **The rail in the application.** `GET /api/v1/rail` as its row states, from `categories`, `rail` and the display descriptors of the module files, filtered by the right to read the element. The configuration keeps the descriptors it reads and validates today. The row is `SPECIFIED`.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus
   - Persona: implementer
2. **The reserved group.** A rail group with the id `registers` is refused by the validation with `RESERVED_ID`, and the register names it.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **The seed for its states.** A module off, a document category among the modules, an element no group lists, another order, a long name and an unknown icon are configurations of the seed that a test chooses by name, as it chooses a scenario today.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
4. **The recorded answers.** A command of the test server writes the answers the unit tests need into files of `web-app`; a test of `test-server` fails when a file differs from what the server answers. `scenarioFetch.ts` reads them for a moved row and loses its own computation of the rail.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: implementer
5. **The mock without the rail.** `Rail.java`, the handler `rail`, its data and the `rail-*` states go. The cases of `RailTest` that state a rule move to the application's test.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
6. **The pages.** `rest-api.adoc`, `configuration.adoc`, `testing.adoc` and the READMEs; `testing.adoc` describes how an area moves, as the pattern the later steps follow.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No third-party dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- ADR-0004: `security/SessionStore`, `LoginTransactions`, `LoginService`, `web/RequestGate`, `web/Cookies` and `web/AuthResource` get no new capability.
- Nothing for tests goes into the module `audit-notary`: no profile, no switch, no route. A seam it gets is one production needs as well (a clock, a service interface).
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 60 files.

## Owner's Choices

1. The application answers the rail before a release (2026-12-27).
2. The group id `registers` is reserved (2026-12-27).

## Done when

- The web app served by the application in the integration tests shows the modules of its configuration and no notice.
- `git grep -nE '"handler": *"rail"' -- web-mock/src/main` finds nothing (the key `rail` of the configuration's data stays), `Rail.java` is gone, and `railAnswer` is gone from `scenarioFetch.ts`.
- Changing one recorded answer by hand fails a test.
- A user without the right to read an element does not see it in the rail.
- `web-e2e/tests/rail.spec.js` passes against the application's answer, and both end-to-end targets pass.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `Rail.java` computes the answer from the configuration, the descriptors and the rights, and `scenarioFetch.ts:1166` computes it a second time, read at `dae3ab74`.
  - verdict: corroborated | checked_at: f0a9b47e | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: web-mock/.../runtime/Rail.java exists; web-app/src/lib/test/scenarioFetch.ts:1142 railAnswer computes the answer a second time (the line moved from 1166)
- OBSERVED: `ContentSettings` holds no display descriptor; `DescriptorReader` validates them, read at `dae3ab74`.
  - verdict: corroborated | checked_at: f0a9b47e | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: config/ContentSettings.java has no display or descriptor member; config/DescriptorReader.java exists
- OBSERVED: the row of `GET /api/v1/rail` says "answered by the mock, not by the application", read at `dae3ab74`.
  - verdict: corroborated | checked_at: f0a9b47e | by: mock-becomes-the-server/cleanup | rescoped: n/a | evidence: doc/specification/rest-api.adoc:180-203 — the row of GET /api/v1/rail is PROVISIONAL; answered by the mock, not by the application
- HYPOTHESIS: the display descriptor of a document category can be read from `category.yaml`; when nothing holds it yet, the rail of the application has modules only, and the landing message says so.

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/service/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/web/`
- OBSERVED: `audit-notary/src/test/`
- HYPOTHESIS: `test-server/src/` (built by PLAN-01)
- OBSERVED: `web-mock/src/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/test/`
- OBSERVED: `web-e2e/tests/rail.spec.js`
- OBSERVED: `web-e2e/tests/helpers/rail.js`
- OBSERVED: `integration-tests/src/test/`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/testing.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-02
- Overlaps with: every plan of the mock; no plan of `configurable-content-implementation` that changes the mock runs beside it.
- Adjacent to: PLAN-07 of `configurable-content-implementation`, which edits the rail.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-03-rail-from-the-server.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
