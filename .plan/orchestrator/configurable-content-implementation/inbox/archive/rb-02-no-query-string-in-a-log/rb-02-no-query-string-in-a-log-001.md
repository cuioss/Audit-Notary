envelope_version=1
sender_type=plan
sender_id=rb-02-no-query-string-in-a-log
epic=configurable-content-implementation
kind=landing
created=2026-12-24T16:15:08Z

```landing-facts
schema=landing-facts/1
plan_id=rb-02-no-query-string-in-a-log
epic=configurable-content-implementation
pr=#238
merge_state=merged
cleanup_owed=false
deliverables_total=3
deliverables_done=3
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=1
review_body_findings_handled=1
sonar_open_new_issues=0
```

## Deliverables

All in #238, merge commit 4fe2140e.

1. The handler: `web/FailureHandler` (one Vert.x failure route on the application router and one on the management router), `web/LoggedFailure`, `ApiAnswers.unexpected`, the record `AUDIT-NOTARY-202` with its row in `audit-notary/doc/LogMessages.adoc`. Answer: `{"outcome": "UNEXPECTED", "id"}`.
2. The tests: `QueryStringLogTest` (resource, route, management port, refusals, undecodable query, `/q/`, closed connections; root logger at DEBUG; the access log value), `QuarkusErrorHandlerLogTest` (the control without the handler), `FailureHandlerTest`, `LoggedFailureTest`.
3. The pages: `data-protection.adoc`, `rest-api.adoc` (row `500 UNEXPECTED`, PROVISIONAL), `web-app.adoc` (Refusals), `audit-notary/README.adoc`.

Evidence: `verify -Ppre-commit` green at 1f758765 without a rewrite; 27 native integration tests green locally at 1f758765, and the integration run of the merge queue (51621004755) succeeded; Sonar 0 open at 1f758765, coverage of new code 98.9 %.

## Hypotheses

- "One mapper covers the REST requests and a second mechanism is needed for routes and filters outside them": refuted. Quarkus REST hands an exception no mapper takes to `RoutingContext.fail` (`QuarkusResteasyReactiveRequestContext.java:80-116` at 4.0.2.1), so one failure route covers both. `PagePolicy.java` registers no route; `RequestGate.register` does.

## Findings

- At DEBUG, loggers of Quarkus and Vert.x write the address of a request themselves; the metrics extension does it for every request. Eight categories are held at INFO in `application.properties` (`level` and the build-time `min-level`): four write addresses, four write exception texts.
- The unit tests of `audit-notary` ran on the log manager of the JDK, so `quarkus.log.*` had no effect in them. `audit-notary/pom.xml` now sets `java.util.logging.manager`.
- No web file and no `.github/project.yml` changed: no sweep run and no Release run was owed.
- `review-gate` counted 0 review-body findings; the CodeRabbit body held 1 (an id in an answer whose record is at DEBUG only), fixed in 1f758765 and answered in a comment.
- Sourcery (optional) did not review: its monthly line allowance is used up.

## Decisions taken without asking

- The exception is logged with types and stack traces and without its texts, because a text can repeat a value of the query. The price is less detail for an operator.
- The outcome is named `UNEXPECTED`: the web app shows its text for an unexpected error for it without a change.
- The management port is covered too. A failure that carries another status keeps it; an exhausted worker pool answers 503.
- A connection the client closed gets a DEBUG record and no id.
- Commit 1f758765 was seen by no reviewer: CodeRabbit reviewed 6ff57f67, and `resolve` marks it `review_complete_after_handling`.
- Executor 0.1.2304 and lane 0.1.2312 differ within the allowed distance.
- The commits carry no co-author trailer: an instruction of the session excluded attribution lines, against the `commit_trailer` of `resolve`.
- The session ran on Opus 5.6, not on Fable as the hand-off command says.

## Questions asked

None.

## Residue

- For the owner, read in source by the review agent and not run: the `uri` tag of the HTTP server metrics may hold the address with its query when no template matches, so a typed name could reach `/q/metrics`. It is no log line and outside this spec; it should be checked before the persons list is built on the server.
- A malformed request that Vert.x fails with an exception (no `Host` header, for example) is logged at ERROR, as Quarkus did.
- Vert.x logs an exception thrown while it matches a route itself. No route of the application was found that can cause that; a Vert.x route with a path parameter could.
- Runbook: `verify -Ppre-commit` ended as `timeout` at its learned bound of 381 s while other builds loaded the machine. The native integration tests are on no pull-request check, so a spec that asks for them needs a local run, which the gates name only for a diff that touches `integration-tests`.
