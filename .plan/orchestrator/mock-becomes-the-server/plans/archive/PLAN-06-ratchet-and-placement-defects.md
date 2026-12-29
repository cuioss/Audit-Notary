# PLAN-06: The start of the test server, its answers list and the placement validation say what is true

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The analyses of the test server and of the placement validation left eleven minor defects. Three of them weaken the test that keeps `answers.txt` true: the list that says who answers each request, on which every later step of this epic rests. PLAN-03 moves the first area with it. This plan corrects the eleven before that.

## Deliverables

1. **The start script holds its own settings.** `test-server/start.sh` passes the host `127.0.0.1` and the configuration directory `config` on the command line, as it passes the port, so that `QUARKUS_HTTP_HOST` or `AUDIT_NOTARY_CONFIG_DIR` of the shell cannot change them: the test login asks for no credentials. A scenario given as a file (`-s some/file.json`) is resolved against the directory of the caller, before the script changes into the module; a scenario name and `<name>#<state>` stay as they are. The recognition of a running server (`is_this_test_server`) still works. `test-server/README.adoc` states both.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: implementer
2. **The tests of the answers list and of the test server can fail.**
   - `AnswersTest`: the rows of `answers.txt` and the requests of `rest-api.adoc` are the same set, compared by method and path as written, so that a missing row is found although a row with a placeholder matches its requests. The pattern that reads `rest-api.adoc` also reads a row that starts with an anchor, as the row of `GET /api/v1/rail` does.
   - `AnswersTest`: a scripted route of a scenario is allowed beside `GET /api/v1/status` only while that row says `application with additions`.
   - `AnswersTest` or `AdditionsTest`: every member the rows of the status and of the session add is carried by at least one scenario. A member the application answers itself is in one named list of the members the test server replaces on purpose (`degraded`, `repositories`, `user.name`, `user.pseudonym`, `rights`, `firstLoginRequired`); a member the application learns to answer and that is not in that list fails the test, and so does an entry of the list neither row adds.
   - `TestServerTest`: the login a scenario lets fail and the request with an accepted anti-CSRF token assert the status they expect, not the absence of another one.
   - `NoTestServerTest`: `POST /mock/broadcast` and `POST /mock/goto/{state}` are checked with the other control routes. The class names that can never be on the class path of the application, because `test-server` depends on it, go; the class of `web-mock` stays.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: module-tester
3. **The placement validation names each fault once and in a fixed order.**
   - A content element named `configuration`, `catalogs` or `persons` without an entry in `placement` gives one `ENTRY_MISSING` and one `RESERVED_ID` at that entry, not two `ENTRY_MISSING` and no `RESERVED_ID`.
   - The `ENTRY_MISSING` violations of the content elements come in the order of `categories`, on every start.
   - An entry without `path` whose key is no path the Git library takes says so: the violation stays `PATTERN` at the entry, and its text says that the key cannot serve as the path and that the entry needs a `path`.
   - The class comment of `LibraryRepositoryRules` describes `placements` and `inForce` as well, and the comment on the first refusal cites where the library states it, or drops the statement.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-java:javadoc
   - Persona: implementer

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- No code of violation, no key of the configuration and no row of `answers.txt` is added, removed or changed. A valid configuration stays valid, and an invalid one stays invalid.
- Nothing for tests goes into the module `audit-notary`: no profile, no switch, no route.
- No test or assertion is removed or weakened, except the class names of `NoTestServerTest` that cannot fail.
- `web-mock`, `web-app` and `web-e2e` are not changed: PLAN-06 of `configurable-content-implementation`, a plan of another epic with the same number, works there meanwhile. `origin/main` is merged before the last gate.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 12 files.

## Owner's Choices

1. The eleven defects are corrected in one small plan (2026-12-29).
2. It runs before PLAN-03, because PLAN-03 waits for the other epic and builds on the answers list (2026-12-29).

## Out of Scope

- The other notes of the two landing records: the invalid fixture of `verify-invalid-config-fails.sh`, an empty `from:`, two violations at an unset placeholder, a missing `equals` of `PlacementMap`, and the two notes on the event stream and on local pages.
- A test that stops a row from going back from the application to the scenario. ADR-0003 claims one, and PLAN-03 corrects the page.
- `doc/specification/configuration.adoc`: what it says about the form of a path and about the reserved id holds after this plan.

## Done when

- With `QUARKUS_HTTP_HOST=0.0.0.0` and `AUDIT_NOTARY_CONFIG_DIR=/nonexistent` in the environment, `test-server/start.sh -s workshop -p <free port>` starts and listens on `127.0.0.1` only (`lsof -nP -iTCP:<port> -sTCP:LISTEN`), a second start reports the running server, and `stop.sh -p` stops it. The landing message shows the lines.
- `test-server/start.sh -s <file>` with a path relative to a directory other than `test-server` starts with that file.
- Each of these changes, made by hand and taken back, fails a test, and the landing message names the test: the row `GET /api/v1/documents/isms-core` removed; the row `GET /api/v1/status` changed to plain `application`; a member no scenario carries added to the row of the session; `user.name` taken out of the list of the replaced members.
- A test asserts that the requests read from `rest-api.adoc` hold `GET /api/v1/rail`.
- `PlacementRulesTest` covers an element with the id `configuration`, `catalogs` and `persons` without an entry, three or more elements without an entry in the order of `categories`, and an entry without `path` whose key the Git library does not take.
- `git grep -nE 'assertNotEquals\((200|403)' -- test-server/src/test` finds nothing.
- `verify` passes, and at the merge commit both results of `e2e-sweeps.yml` and the job `integration-tests / test` are read and named in the landing message.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the launch passes the port, three settings of the test server and the data directory, neither the host nor the configuration directory; the script changes into the module before the launch — read at `test-server/start.sh`, `prepare_launch`, at `3b485fcc`.
- HYPOTHESIS: a variable of the environment wins over `application.properties`, and a system property wins over both (https://quarkus.io/guides/config-reference#configuration-sources). Verify by the first Done-when, once before the change.
- HYPOTHESIS: the scenario engine takes a relative file name against the working directory of the process. Verify where `web-mock` reads the scenario.
- OBSERVED: 16 of the 104 rows can be removed without a request of the scenarios or of the specification losing its row, and each of the 104 rows is a request of `rest-api.adoc` as written — computed by the orchestrator at `3b485fcc` with the pattern of `AnswersTest` and with one that allows an anchor.
- OBSERVED: `AnswersTest.SPECIFIED` does not match the row of `GET /api/v1/rail`, which starts with `[[_the_rail]]` — `doc/specification/rest-api.adoc:185`, at `3b485fcc`.
- OBSERVED: `ADDITIONS_FROM_THE_ROUTE` exempts the request, whatever its row says — `AnswersTest.scriptedBesideTheApplication`, at `3b485fcc`.
- HYPOTHESIS: at least one scenario carries each member the rows of the status and of the session add. A member none carries is named in the landing message, and its row is put to the owner, because this plan changes no row.
- OBSERVED: `PlacementReader.read` joins the three fixed entries and the content elements into one stream without removing doubles, and reports `RESERVED_ID` only for a key that is present — `config/PlacementReader.java`, at `3b485fcc`.
- OBSERVED: `ConfigurationLoader.read` collects the ids with `Collectors.toUnmodifiableSet()`, whose order is unspecified — `config/ConfigurationLoader.java`, at `3b485fcc`.
- HYPOTHESIS: the id of a document category can hold a character the Git library does not take in a path, such as `.` or `_`. Verify at the rule for the id; when it cannot, the third point of deliverable 3 is covered by a test of `LibraryRepositoryRules` alone, and the landing message says so.

## Expected Surface

- OBSERVED: `test-server/start.sh`
- OBSERVED: `test-server/README.adoc`
- OBSERVED: `test-server/src/test/java/de/cuioss/notary/audit/testserver/AnswersTest.java`
- OBSERVED: `test-server/src/test/java/de/cuioss/notary/audit/testserver/AdditionsTest.java`
- OBSERVED: `test-server/src/test/java/de/cuioss/notary/audit/testserver/TestServerTest.java`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/web/NoTestServerTest.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/PlacementReader.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/ConfigurationLoader.java`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/service/LibraryRepositoryRules.java`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/config/PlacementRulesTest.java`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/service/LibraryRepositoryRulesTest.java`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-03, in `test-server/` and in the packages `config` and `service`; it lands before PLAN-03 starts.
- Adjacent to: PLAN-06 of `configurable-content-implementation`, which changes the web app, the mock and their tests.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-06-ratchet-and-placement-defects.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
