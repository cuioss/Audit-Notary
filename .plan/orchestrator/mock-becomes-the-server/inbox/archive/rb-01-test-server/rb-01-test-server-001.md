envelope_version=1
sender_type=plan
sender_id=rb-01-test-server
epic=mock-becomes-the-server
kind=landing
created=2026-12-28T10:16:23Z

```landing-facts
schema=landing-facts/1
plan_id=rb-01-test-server
epic=mock-becomes-the-server
pr=#289
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2351
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=16
review_body_findings_handled=16
sonar_open_new_issues=0
```

# PLAN-01: the end-to-end suite runs against the application, with a test login

## Deliverables

One pull request, #289, merged through the queue as `b8dc4c32` (head `d9f81509`, 70 files).

1. Module `test-server` (`audit-notary-test-server`): Quarkus in JVM mode, depends on `audit-notary` and `web-mock`,
   not deployed, `start.sh` / `stop.sh` with `-s -p -t -f`, `127.0.0.1` only. Done.
2. The test login; session, cookie, CSRF and the `Origin` check are the application's. Done.
3. One injected `Clock` (`ClockProducer`); the test server runs at `2026-11-26T10:00:00Z`. Done.
4. `answers.txt` with `AnswersTest`; the control routes `/mock/*` act on the application's event stream and sessions.
   Done.
5. `web-e2e` starts the test server per shard; the three measurements are below. Done.
6. `FailureHandler` logs a connection the client closed once per request; `QueryStringLogTest.closedByClient` proves
   it. ADR-0003 rewritten in place, the specification, the READMEs, `AGENTS.md` and the two skills updated. Done.

## Done when

- Default target and sweeps against the test server: at the head `d9f81509` 1102 and 1310 passed, none failed or
  skipped; on `main` at the merge commit `b8dc4c32`, run 52266961853 of `e2e-sweeps.yml`: sweeps `passed`
  (1310 passed, 0 failed, 0 flaky, 0 skipped), default `passed` (1102 passed, 0 failed, 0 flaky, 0 skipped). No test
  deleted or skipped. Changed tests: see _Findings_.
- No class of `test-server` on the class path of `audit-notary`, control routes `404`: `NoTestServerTest`. Met in the
  reading the owner accepted (_Questions asked_).
- A row taken out and a scripted answer left beside a moved row each fail a test: `AnswersTest.rowTakenOut`,
  `AnswersTest.scriptedAnswerLeftBehind`.
- The clock grep finds `ClockProducer.java:34` only.
- Measurements, same machine, base `1ba07ff6`: default target 16m 15s at the base, 15m 52s at the head (ratio 0.98);
  start 1.5 / 1.6 / 1.8 s for the mock, 4.0 / 4.8 / 5.4 s for the test server; one reset of real Git data
  (200 documents, 3 revisions, 2 repositories, 21 resets) 192.7 ms at the median. Both limits kept, no question
  needed. The run at the final head took 12m 53s.
- `closedByClient` fails at the base with the second report caused on purpose (`expected 1 but was 2`), passes at the
  head.
- Sonar at `d9f81509`: 0 open issues, 0 hotspots, quality gate OK, coverage of new code 88.0 %.

## Hypotheses

- H1, a Quarkus application built on a Quarkus application: confirmed by a run (`TestServerTest`); the beans come in
  through `quarkus.index-dependency`.
- H2, a `Secure` `__Host-` cookie over HTTP on `127.0.0.1`: confirmed by a run of Playwright's Chromium.
- H3, `MockEngine` without its HTTP server and with the user from outside: half true. `handle` is public; the session
  check read the engine's own map, so the seam `MockEngine.behind` with `EngineEffects` was added.
- H4, the failure handler is called twice for one closed connection: confirmed by a run, intermittently.

## Findings

Premises of the spec that did not hold, corrected in the work:

- The application's logout answers its own origin, the suite expects `/signed-out`; the row is `application with
  additions` (`redirect`).
- The application's message catalogue lacks the labels of the fixture categories; the row is `application with
  additions`.
- The enum `Action` lacks the two administration actions, so the rights of the session come from the scenario.
- The application sends `status` on every connect of the event stream, which undid an answer a test had patched in
  the browser.
- A GET on a control route gets the web app's page from the application, not `404`.
- With Jackson 3 a closed connection during a JSON write arrives as `JacksonIOException`, which `FailureHandler`
  logged as an error; it is recognised now.

Changed tests, none deleted or weakened:

- `access.spec.js`, `login.spec.js`: the name of the session cookie is the application's.
- 13 call sites and the helper `patchStatus`: a patched status also drops the `status` event for that page.
- Three sweep tests in `theme-readability.spec.js` wait for the release button before they switch the state. The view
  stands before its document is read; a switch in between showed the document of the other state. The race exists on
  `main` with the mock as well and failed one sweeps run here.
- `QueryStringLogTest.closedByClient`: each case has a path of its own. A late second report of one case was read as a
  line of the next, which failed `build (25)` once.
- `LoginServiceTest`, `EventStreamTest`, `FailureHandlerTest`: constructors and the mocked context.

The inbox finding `mock-becomes-the-server-001` (PLAN-04, `placement`): PLAN-04 landed first. The test server's
configuration has a `placement` block that puts every element into `samm-assessments`. That is the least block the
application accepts, not the placement by repository the note describes: the scripted answers still serve the
documents, so the placement has no effect on what the suite sees. It becomes real when rows move to the application.

Reruns for a cause outside the change: port 8081 held by a build of another worktree; two Vitest time limits under
load; end-to-end runs under a load above 40 with failures that pass alone; a segmentation fault of Node in one
shard's dev server during the sweeps at the final head.

Sourcery declined the pull request for its size; it is optional.

## Decisions taken without asking

- ADR-0003 keeps its file name; its title and text are rewritten in place.
- The reset measurement is a test on demand (`-Daudit-notary.reset-measurement=true`), since it takes two minutes.
- `e2e-sweeps.yml` also runs after a change of `audit-notary/` or `test-server/`.
- The name of the signed-in person comes from the scenario.
- Added for the review, beyond the spec's list: `EngineEffects.admits` (a scripted answer needs a live session of the
  application), the header `X-Audit-Notary-Test-Server` with the origin the server was started for, a lock per port
  shared by `start.sh` and `stop.sh` (`scripts/lifecycle-lock.sh`), the cleanup of a start that does not get ready.
- Declined review findings, each with its reason on the pull request: rows of `answers.txt` derived from the
  specification, module lists derived from a registry, freshness inputs of `start.sh` derived from Maven, an ordering
  of the logout against a scripted commit.
- Review: CodeRabbit reviewed five times and then paused its automatic reviews. Its last reviewed commit is
  `1d2d2be0`; the head `d9f81509`, which fixes its last two findings, saw no review. Earlier heads it did not review:
  `48a5b3e9`, `e97dc461`, `67a9a948`, `f67fcbc6`, `b16d936f`, `11ff08c5`, `3126cfae`.
- `review_body_findings_total` is my count: 7, 4, 1, 3 and 1 over the reviews. The gate reported 17, which includes
  inline findings it lists a second time; all 17 have a disposition.

## Questions asked

- The "Done when" on the control routes cannot be met as written: the acting routes answer `404`, a GET gets the web
  app's page. The owner accepted that reading on 2026-12-28 before the merge.

## Residue

- The runbook's advice to agree a build order by message is superseded by the build server's queue; the run used the
  queue only.
- The fixed ports 8081 and 9001 of the application's Quarkus tests collide between worktrees that build at the same
  time.
- A reviewer that reviews every push found new minor points in the shell scripts on each of five pushes; each push
  cost a full round of the quality gate, the default target and the sweeps, about 50 minutes.
- The placement of the test server's configuration is the least one (see _Findings_); a later plan of the epic that
  moves document rows to the application sets it by repository.
