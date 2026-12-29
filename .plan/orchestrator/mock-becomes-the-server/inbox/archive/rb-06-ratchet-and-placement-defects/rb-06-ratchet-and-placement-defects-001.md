envelope_version=1
sender_type=plan
sender_id=rb-06-ratchet-and-placement-defects
epic=mock-becomes-the-server
kind=landing
created=2026-12-29T17:37:33Z

```landing-facts
schema=landing-facts/1
plan_id=rb-06-ratchet-and-placement-defects
epic=mock-becomes-the-server
pr=#312
merge_state=merged
cleanup_owed=false
deliverables_total=3
deliverables_done=3
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2351
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=0
```

## Deliverables

One pull request: #312, merged as `1af61934bf7f4738b8b4927abcabd38c495dda28`. 12 files.

1. **The start script holds its own settings — done.** `test-server/start.sh` passes `-Dquarkus.http.host=127.0.0.1` and `-Daudit-notary.config.dir=config`; a relative scenario file is named from the directory of the caller; `test-server/README.adoc` states both. The lines of the run at the final script (port 7493, `QUARKUS_HTTP_HOST=0.0.0.0`, `AUDIT_NOTARY_CONFIG_DIR=/nonexistent`):

   ```text
   $ test-server/start.sh -s workshop -p 7493
   Test server Listening on: http://127.0.0.1:7493, scenario workshop, timing realistic
   PID 2713, log test-server/target/test-server-7493.log, stop with test-server/stop.sh -p 7493
   $ lsof -nP -iTCP:7493 -sTCP:LISTEN
   COMMAND  PID   USER   FD   TYPE             DEVICE SIZE/OFF NODE NAME
   java    2713 oliver  195u  IPv6 0x9dd3844a904f718e      0t0  TCP 127.0.0.1:7493 (LISTEN)
   $ test-server/start.sh -s workshop -p 7493
   test-server is already running on port 7493 (PID 2713); stop it with test-server/stop.sh -p 7493
   $ test-server/stop.sh -p 7493
   test-server stopped on port 7493 (PID 2713).
   ```

   From a directory outside the repository, `start.sh -s sub/mine.json -p 7493` started, and `GET /mock/state` answered `"scenario":"from-a-file"`, the name of that file's scenario.
2. **The tests of the answers list and of the test server can fail — done.** The four changes made by hand and taken back, one run (job `341e3772`):
   - row `GET /api/v1/documents/isms-core` removed: `AnswersTest.rowsAreTheRequestsOfTheSpecification`, `expected: <[]> but was: <[GET /api/v1/documents/isms-core]>`;
   - row `GET /api/v1/status` changed to plain `application`: `AnswersTest.noScriptedAnswerBesideTheApplication`, `expected: <[]> but was: <[GET /api/v1/status]>` (also `AnswersTest.movedRows`, `AnswersTest.scriptedAnswerLeftBehind`, `TestServerTest.status`, `formLogin`, `stream`);
   - `nobody` added to the row of the session: `AdditionsTest.addedMembersAreCarried`, `expected: <[]> but was: <[nobody]>`;
   - `user.name` taken out of the list: `AdditionsTest.replacedOnPurpose`, `expected: <[degraded, firstLoginRequired, repositories, rights, user.pseudonym]> but was: <[firstLoginRequired, rights, user.name, user.pseudonym]>` (`degraded` and `repositories` are missing on the right because the status row was changed in the same run).
   - `AnswersTest.rowWithAnAnchor` asserts that the requests read from `rest-api.adoc` hold `GET /api/v1/rail`.
   - `TestServerTest`: the failed login asserts 502, the accepted anti-CSRF token 200, both read from a run; the grep of the "Done when" finds nothing.
   - `NoTestServerTest`: `POST /mock/broadcast` and `POST /mock/goto/session-replaced` added; the two class names of `test-server` removed.
3. **The placement validation names each fault once and in a fixed order — done.** `PlacementRulesTest.elementNamedLikeAMissingEntry` (the three ids), `missingEntriesInTheOrderOfCategories` (four elements), `keyThatIsNoPath` (`supplier.assessment`, `supplier_assessment`), and `LibraryRepositoryRulesTest.placementsKeyAsPath`; each failed against the unchanged main sources first (job `819bf12f`). The class comment of `LibraryRepositoryRules` describes `placements` and `inForce`.

## Hypotheses

- A variable of the environment wins over `application.properties`, a system property over both: **confirmed by runs**. Before the change, `QUARKUS_HTTP_HOST=0.0.0.0` made the server listen on `*:7493`, and with `AUDIT_NOTARY_CONFIG_DIR=/nonexistent` it did not start; after it, both are without effect.
- The scenario engine takes a relative file against the working directory: **confirmed**, `web-mock/src/main/java/de/cuioss/notary/audit/mock/scenario/ScenarioRegistry.java:109` (`Path.of(target)`); a name is `[a-z0-9][a-z0-9-]*`, line 44.
- At least one scenario carries each member the two rows add: **confirmed** by `AdditionsTest.addedMembersAreCarried`, green on its first run. No member is put to the owner.
- The id of a document category can hold `.` or `_`: **confirmed**, `web-app/src/main/resources/META-INF/audit-notary/canonical-addresses.json:4` (`[a-z0-9][a-z0-9._-]{0,127}`), checked at `config/CategoryDefinitionReader.java:40`, and by the run of `keyThatIsNoPath`.
- Premise corrected: the comment "the library names the first refusal only" has no statement of the library behind it (GDR-STORE-30, requirement and design, read at the library's `main`), so it is dropped, as the spec allows.

## Findings

- `e2e-sweeps.yml`, run 52568657513 at `1af61934`: sweeps `passed` (1318 total, 1318 passed, 0 failed, 0 flaky, 0 skipped); default `passed` (1104 total, 1104 passed, 0 failed, 0 flaky, 0 skipped).
- `integration-tests.yml`, run 52568658202 at `1af61934`: job `integration-tests / test` is `success` (`integration-tests / config` `success`).
- Sonar at the head `d914cbc7`: 0 open findings, no hotspot; quality gate `OK`, coverage of the new code 96.8 %.
- `verify -Ppre-commit` green at `eebd8d18`, `c784c683` and `7484a2bc`; the last rewrote one assertion (argument order), committed as `d914cbc7`; `verify` green at `d914cbc7`. Checks green on Java 25 and 27.
- AsciiDoc validation of `test-server/README.adoc`: no new finding against `main`; the validator still reports 2 errors and 2 warnings, as on `main`. Link check: 0 broken links.
- A document category named `catalogs` or `persons` is refused at its directory as well (`RESERVED_ID`, `CategoryDefinitionReader`), as before the plan; the test reads the violations of `audit-notary.yaml`.
- `executor_version` and `lane_version` both 0.1.2351.

## Decisions taken without asking

- The member tests are in `AdditionsTest`. "Carried by a scenario" is read as: in the body `ScriptedAnswers.status()` or `session()` gives for the scenario in its start state, the source `Additions` copies from; the test builds `ScriptedAnswers` for each scenario with the configuration of the module.
- The list of the replaced members is checked as an equality with the added members the application answers, so a list entry the application does not answer fails as well.
- `RepositoryRules.Placement.hasDefaultPath()` is new (a file outside the expected surface): the application chooses the text of the `PATTERN` violation by it.
- After the review: a scenario name with spaces around it stays a name; a relative file from a directory with a `#` in its path, other than the module, is refused with a message, because the registry splits at the first `#` and `web-mock` is not changed; `PlacementReader.FIXED` is package-private for the test.
- CodeRabbit's finding to keep the class names of `test-server` in `NoTestServerTest` was answered with the spec; it withdrew the finding.
- CodeRabbit reviewed `c784c683`. Commits no full review saw: `7484a2bc` (the fixes of its findings; it verified them in the threads) and `d914cbc7` (the argument order of one assertion).
- `main` was merged once (`6fc56634`, #311 of the other epic); the session of that epic held its further merges until #312 was merged.

## Questions asked

None.

## Residue

- The gate-2 review ran on the first commit, which did not compile: `Collections.unmodifiableSequencedSet` in a ternary. The red run had put the main sources back, so nothing had compiled the fix; the mutation run found it after 23 minutes in the queue.
- `start.sh` hangs when its standard output is closed after the readiness line (seen with `| head -1`): the server stayed up and the lock was left behind. Not caused by this plan and not changed.
- A scenario file in a directory with a `#` in its path cannot be named from another directory; lifting that needs a change of `ScenarioRegistry` in `web-mock`.
- Sourcery did not review: its monthly allowance is used up.
