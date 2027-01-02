# PLAN-01: The end-to-end suite runs against the application, with a test login

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The web app is tested against `web-mock`, a second implementation of the API. The owner decided on 2026-12-27 that the mock is aligned step by step with the server until it is the server with another login and fixed data. This plan builds the frame: a module that starts the
application with a test login and a fixed clock, answers what the application answers, and hands every other request to the scripted answers of `web-mock`. The suite moves to it with its tests unchanged. The plan also measures whether real Git data can be reset between two tests fast enough,
because every later step rests on that.

## Deliverables

1. **The module.** A Maven module `test-server` (directory `test-server`, artifact `audit-notary-test-server`), a Quarkus application in JVM mode that depends on `audit-notary` and on `web-mock`; not deployed, no native build. It has a configuration of its own, a `start.sh` and a `stop.sh` with the options of `web-mock` (`-s`, `-p`, `-t`, `-f`), and listens on `127.0.0.1` only.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus
   - Persona: implementer
2. **The test login.** `GET /api/v1/auth/login` opens a session of the application for the user of the scenario and returns to the checked address, without an identity provider; the form login, the wrong password, the login that cannot start and the step-up behave as the scenarios say. Session, cookie, CSRF and `Origin` check are those of the application. The scripted answers see this session, and no longer one of `web-mock`.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus, pm-dev-java:java-security
   - Persona: implementer
3. **The clock.** The application takes its time from one injected `Clock`; production gives the system clock, the test server the mock's today (2026-11-26T10:00:00Z).
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-cdi
   - Persona: implementer
4. **The ratchet.** One file of the module lists every request the web app makes with who answers it: `application`, `application with additions` (the members it lacks today, named) or `scripted`. The rows the application answers in full move now: the message catalogue, the event stream and the logout; the session and the status with their additions. `GET /api/v1/due` stays scripted, because the application answers an empty list. A test fails for a request that is in no row, for a row the application answers that still has a scripted answer, and for one it does not answer. The control routes `/mock/*` work as before and act on the real event stream and the real sessions.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
5. **The suite and the measurements.** `web-e2e` starts the test server in the place of `web-mock`, per shard, for both targets and in CI. The landing message names, against the base of the branch and on the same machine: the duration of the default target, the start time, and the time of one reset. The reset is measured in a test with real data: a seed of 200 documents with three revisions each in two local bare repositories, written through `git-store`, changed by a save, put back, and read again.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-frontend:javascript
   - Persona: module-tester
6. **One record per closed connection, and the pages.** `FailureHandler` logs a connection the client closed once per request, also when the framework reports the failure twice, and `QueryStringLogTest.closedByClient` proves it by causing the second report itself. ADR-0003 is rewritten in place to the decision that holds; `testing.adoc` (AUN-TEST-1), `architecture-and-modules.adoc`, `application-architecture.adoc`, the READMEs, `AGENTS.md` where it names the mock, and the two skills that start the mock say what is built.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: implementer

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
- `web-mock` gets no new feature. A change in it is allowed only where the test server needs to call it (visibility, a constructor).
- **Size:** about 70 files. Above 100: deliverable 6's fix first, as a pull request of its own.

## Owner's Choices

1. The mock becomes the server, with another login and a fixed set of data (2026-12-27).
2. `closedByClient` is part of this plan (2026-12-27).
3. The new module `test-server` is approved (2026-12-27).

## Done when

- The default end-to-end target and the sweeps pass against the test server, with no test deleted or skipped; a test that had to change is named in the landing message with the reason.
- No class of `test-server` is on the class path of the artifact `audit-notary`, and a request for the control routes to the application is answered `404`; a test proves both.
- Taking a row out of the list, and leaving a scripted answer beside a moved row, each fail a test.
- `git grep -nE 'Clock.system|Instant.now\(\)|LocalDate.now\(\)' -- audit-notary/src/main` finds the producer of the clock only.
- The landing message holds the three measurements. When the default target takes more than 1.25 times as long as at the base, or one reset more than 300 ms at the median, the run asks the owner before it merges.
- `closedByClient` fails at the base with the second report caused on purpose, and passes at the head.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the application answers `status`, `messages`, `session`, `events`, `due` and the login endpoints, and nothing else; `DueResource` answers an empty list, read at `dae3ab74`.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: resource paths under audit-notary/src/main at the merge: due, events, session, auth and the status and message constants; DueResource.java:34 answers an empty list
- OBSERVED: `SessionStore.open(LoginIdentity)` is public and opens a session without a token; `LoginService.logout` answers the own origin for a session without tokens, read at `dae3ab74`.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: SessionStore.java:82 open is public; LoginService.logout returns the own origin when no tokens are held
- OBSERVED: `RequestGate` runs before every resource as a route of order -150, so a handler behind it sees a checked session, read at `dae3ab74`.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: RequestGate.java:75 order -150
- OBSERVED: `RepositoryService` takes `file:` remotes, and `RemotePolicy.localOnly()` serves them, read at `dae3ab74`.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: RepositoryService.java:166 localOnly
- HYPOTHESIS: a Quarkus application can take another one as a dependency: its beans are found by an index (`quarkus.index-dependency`), its `application.properties` does not win over the one of `test-server`, and its main class is not in the way. Try this first; the way out is a library module that both applications use, and that is a question to the owner.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: test-server/pom.xml and quarkus.index-dependency in application.properties; the suite passed on it at b8dc4c32
- HYPOTHESIS: the session cookie `__Host-audit-notary-session` with `Secure` is stored by the browsers of the suite over plain HTTP on a loopback address behind the Vite dev server. The mock uses a cookie without `Secure` for this reason. The way out is TLS on the dev server, never a second cookie name in the application.
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: the suite asserts the application's cookie in access.spec.js and passed at b8dc4c32
- HYPOTHESIS: `MockEngine` can answer one request without its HTTP server and take the user from outside.
  - verdict: contradicted | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: no | evidence: half true: MockEngine answered without its server, but took the user from its own session map; the seam MockEngine.behind with EngineEffects was added
- HYPOTHESIS: the framework calls the failure handler twice when a client resets a connection (landings/PLAN-18.md of `configurable-content-implementation`, L3-1; read, not reproduced).
  - verdict: corroborated | checked_at: b8dc4c32 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: the lane reproduced the second report intermittently; FailureHandler.java:79-84 guards it; the run was not repeated

## Expected Surface

- HYPOTHESIS: `test-server/` (new)
- OBSERVED: `pom.xml`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/web/FailureHandler.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/security/SessionStore.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/security/LoginTransactions.java`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/web/QueryStringLogTest.java`
- HYPOTHESIS: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java`
- OBSERVED: `web-e2e/global-setup.js`
- OBSERVED: `web-e2e/pom.xml`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `.github/workflows/e2e-sweeps.yml`
- OBSERVED: `doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/concepts/application-architecture.adoc`
- OBSERVED: `AGENTS.md`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`
- OBSERVED: `.claude/skills/execute-plan/SKILL.md`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-19 of `configurable-content-implementation` in no file it is known to change; it may run beside it.
- Adjacent to: the data of the areas, which stay scripted here.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-01-test-server.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
