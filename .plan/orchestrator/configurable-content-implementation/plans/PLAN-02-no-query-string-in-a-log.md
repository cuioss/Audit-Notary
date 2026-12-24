# PLAN-02: The server answers an unhandled exception itself and never logs a query string

epic: configurable-content-implementation
workstream: WS-02

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

AUN-DP-5 forbids the query string of a request in a log line, because the persons list takes a typed name and tags as query parameters. For
an unhandled exception Quarkus logs the full address of the request, and the application has no handler of its own yet
(`doc/specification/data-protection.adoc`, _No query string in a log_). This plan builds the handler and the test that holds the rule,
before the first request with personal data in its query is built on the server.

## Deliverables

1. **The handler.** The application answers an exception that no resource handled, for the REST requests and for the routes outside them:
   the answer has the form of the register's refusals and tells nothing of the exception; one `ERROR` record names the method, the path and an id
   that the answer carries, and never the query string. A connection the client closed is no `ERROR`. The record is a `LogRecord` of
   `AuditNotaryLogMessages` with its row in the documentation of the log messages, when the project keeps one.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:java-quarkus, pm-dev-java-cui:cui-logging
   - Persona: implementer
2. **The test that no log line holds a query string.** For a request that fails in a resource, one that fails in a route or filter outside a
   resource, and one that is refused, each with a marker value in its query, no record of any logger holds the marker. The access log stays off, and a
   test asserts the configuration value.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java-cui:cui-testing
   - Persona: module-tester
3. **The page states what is built.** `data-protection.adoc` drops "not built yet" for the handler and keeps the citation of the error handler of
   Quarkus at the version the build resolves; `rest-api.adoc` has the outcome of an unexpected error among its common refusals, if it lacks one.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request. When the count passes it, the cut is the one _Size_ names, one part merged after the other.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- The files of ADR-0004 (`SessionStore`, `LoginTransactions`, `LoginService`, `RequestGate`, `Cookies`, `AuthResource`) get no new capability.
- The handler works in the native image: a class that needs reflection is registered and `NativeRegistrationTest` holds it.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 10 files.

## Owner's Choices

None is open. The run decides what this spec leaves open and names it in the landing.

## Done when

- A test shows the marker in a record of the Quarkus error handler with the new handler removed, and none with it.
- The answer to an unhandled exception carries an id, no exception text and no class name.
- `data-protection.adoc` names no part of the rule as not built, except the rule for a reverse proxy, which is the administrator's.
- The integration tests of the native image pass.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `audit-notary/src` has no exception mapper and no failure handler — `git grep -E 'ExceptionMapper|ServerExceptionMapper|failureHandler'` at `fe938f4f` finds none.
- OBSERVED: `QuarkusErrorHandler.java:174-179` at the tag `4.0.2.1` logs `event.request().uri()`, at `ERROR` or, for a closed connection, at `DEBUG` — read at GitHub.
- HYPOTHESIS: one mapper covers the REST requests and a second mechanism is needed for routes and filters outside them — confirm in the Quarkus documentation of the resolved version and at `audit-notary/src/main/java/de/cuioss/notary/audit/web/PagePolicy.java`.

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/web/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/AuditNotaryLogMessages.java`
- OBSERVED: `audit-notary/src/main/resources/`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/`
- OBSERVED: `integration-tests/src/`
- OBSERVED: `doc/specification/data-protection.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-04 in `AuditNotaryLogMessages.java`.
- Adjacent to: `rest-api.adoc`, one row at most; PLAN-01 changes other parts of it.

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-02-no-query-string-in-a-log.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
