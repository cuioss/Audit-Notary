envelope_version=1
sender_type=plan
sender_id=rb-03-rail-from-the-server
epic=mock-becomes-the-server
kind=landing
created=2026-12-31T05:16:20Z

```landing-facts
schema=landing-facts/1
plan_id=rb-03-rail-from-the-server
epic=mock-becomes-the-server
pr=#335
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2369
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=3
review_body_findings_handled=3
sonar_open_new_issues=0
```

# PLAN-03: The application answers the rail, the first area that leaves the mock

## Deliverables

Two pull requests, cut to stay below 100 files:

- #332, part 1, merged as `fdcb3314` (head `316cbc81`): 92 files, the code, the tests and the pages with new text.
- #335, part 2, merged as `2178e919` (head `f0617d4a`): 12 pages, documents only.

1. Done. `GET /api/v1/rail` is answered by `web/RailResource` from `service/RailService`: the rail groups in the order
   of `rail`, the fixed lenses at their places, the switched-on content elements the user may read.
   `ContentSettings.displays` keeps the display descriptor of every content element (`config/DisplayDescriptor`). The
   service reads the content through the interface `service/AppliedContent` (production bean `ConfiguredContent`). The
   row is `SPECIFIED`.
2. Done. A rail group with the id `registers` is refused with `RESERVED_ID` (`ContentReader.java:205`); the register
   names it at `/rail/groups/<n>/id`.
3. Done. `test-server/configurations.yaml` names eight configurations beside `default` (`module-off`,
   `category-placed`, `unlisted`, `reordered`, `category-two`, `no-category`, `long-name`, `icon-unknown`). A test
   chooses one with `POST /mock/configuration`, the end-to-end helper with `name#state@configuration`; a successful
   switch of the scenario chooses `default` again. The seed grants once per group, so the users of six scenarios have
   other groups (`workshop`, `degraded`, `local`, `catalog-admin`, `config-admin`, `new-installation`). Each user's
   rail equals what the mock answered: 21 recorded answers compared with the mock's former answers, 0 different. The
   one test changed for the difference is `TestServerTest.session`, whose expected rights of the user of `workshop` now
   name `meeting-minutes` and `test-note` as well.
4. Done. `RecordedAnswersTest` of `test-server` writes `web-app/src/test/recorded/rail.json` with
   `-Daudit-notary.record=true` and fails when the file differs from what the test server answers. `scenarioFetch.ts`
   reads the file for the row and has no `railAnswer`; `rail-fixture.ts` reads the same file.
5. Done. `Rail.java`, `RailTest.java`, the handler `rail`, eleven data files and the `rail-*` states are removed; the
   rules of `RailTest` are cases of `RailServiceTest` and `RecordedAnswersTest`.
6. Done. Part 1: `rest-api.adoc`, `configuration.adoc`, `testing.adoc` (section _How an Area Moves from the Scenarios to
   the Application_), `web-app.adoc`, `configurable-content.adoc`, `architecture-and-modules.adoc`,
   `doc/use-cases/09-categories.adoc` and the READMEs of the four modules. Part 2: the corrections of
   `landings/PLAN-01.md` (L1-1, L2-3 to L2-8) and `landings/PLAN-02.md` (L2-1 to L2-8) in ADR-0001, ADR-0003, ADR-0006,
   ADR-0008, `UseCases.adoc`, `application-architecture.adoc`, `authentication-and-identity.adoc`, `category-isms.adoc`,
   `mcp-server.adoc` (concept and specification), `doc/development/README.adoc`, and `web-e2e/README.adoc`.

### Done when

- The web app served by the application shows the modules of its configuration and no notice: met at the level of the
  request, by the owner's decision (see Questions asked). `WebLoginIT.rail` and `WebLoginIT.railWithoutRights` run
  against the native application (33 tests of `integration-tests`, 0 failures, at `316cbc81`); `rail.spec.js` covers
  the page against the test server. `integration-tests` has no browser.
- `git grep -nE '"handler": *"rail"' -- web-mock/src/main` finds nothing; `Rail.java` is gone; `railAnswer` occurs in
  no file of `web-app`.
- Changing one recorded answer by hand fails a test: with the first `"Work"` of `rail.json` changed to `"Werk"`,
  `RecordedAnswersTest.railIsRecorded` failed, and the other tests of the class passed.
- A user without the right to read an element does not see it: `RailServiceTest.unreadable` and `rightWithoutRead`,
  `WebApiTest.railWithoutRights`, `WebLoginIT.railWithoutRights`, `TestServerTest.railOfTheApplication`.
- `rail.spec.js` passes against the application's answer, and both end-to-end targets pass: locally the default target
  at `316cbc81`, 1106 passed, 0 failed. On `main`, see Findings.
- Sonar: `read_open_issues` answered 0 open findings and no hotspot at `316cbc81`, quality gate `OK`. #335 has no
  analysis: CI skipped `build / sonar-build`, and all twelve files end in `.adoc` (the exception of gate 5).

## Hypotheses

- H1, the display descriptor of a document category can be read from `category.yaml`: confirmed.
  `CategoryDefinitionReader.java:48` reads it into `ContentSettings.displays`, so the rail of the application has the
  document categories with their descriptors, not modules only.
- H2, the running test server can take another configuration between two tests: confirmed, without a restart. The
  application reads its content through `AppliedContent` (`service/AppliedContent.java:20`); the test server's bean
  `ChosenContent` (`ChosenContent.java:36`) answers the configuration a test chose, held in an `AtomicReference`.
  `Configurations` builds every named configuration at the start from `config/` and refuses one that changes more
  than the content elements or is not valid. `Surroundings` still produces the configuration of the directory once.

## Findings

- CI on `main` at `fdcb3314` (#332): `e2e-sweeps.yml` run 52895781356, sweeps `passed` (1318 total, 1318 passed, 0
  failed, 0 flaky), default `passed` (1106 total, 1106 passed, 0 failed, 0 flaky). `integration-tests.yml` run
  52895781759, job `integration-tests / test`: `success`.
- CI on `main` at `2178e919` (#335): `integration-tests.yml` run 52902745404, job `integration-tests / test`:
  `skipped`, the tests did not run (documents only). `e2e-sweeps.yml` run 52902744972 was started because the pull
  request changes `web-e2e/README.adoc`: sweeps `passed` (1318 total, 1318 passed, 0 failed, 0 flaky), default `passed`
  (1106 total, 1106 passed, 0 failed, 0 flaky).
- The validation does not enforce that the rail groups `work` and `documents` exist, although `configuration.adoc`,
  _The Rail_, names them. `RailService` answers such a configuration: an unlisted document category goes to the first
  group, and without any group every entry stands in `registers`.
- The application has no first-login gate: it answers the rail before the own entry is saved. The row says that the
  refusal comes with the directory, and the fetch fake of the unit tests answers the same.
- The mock's variants `rail-saved` and `rail-first` have no successor: they scripted states of a saved configuration,
  which the application reads only at its start.
- One run of the local quality gate failed in `TestServerTest.streamAfterTheEnd` ("Idle connection closed by HTTP/2
  peer"), a test of the event stream the change does not touch; it passed in the run before and in every run after.
  The first local end-to-end run (at `3ba37361`) had 2 failures of 1106 with a page that stayed blank after the login
  (`directory.spec.js:1169`, `mobile.spec.js:1746`); three later local runs and the run on `main` had none.
- Sonar's first analysis of #332 listed one vulnerability, `java:S5443` (the copy of a configuration in the system's
  temporary directory). The copy is written below the data directory (`ace5face`).
- The executor is at 0.1.2369 and the lane at 0.1.2371 at the end of the run (`executor-skew` answers `skew`, a
  distance of 2 in the last number). At the start the executor was at 0.1.2351 and was regenerated on the user's "yes".

## Decisions taken without asking

- The split into two pull requests, and its cut: the pages whose only change is a correction went to part 2.
- The list of the fixed lenses stays in `RailService`. CodeRabbit confirms the two tests that hold the recorded lenses
  and their addresses against `LENSES` and `lensAddress` of the web app and still does not mark the finding as
  addressed, because the list is not derived. The places of the lenses are stated by the row of the rail; the web
  app's list holds no place.
- A configuration of the test server replaces the entries of a list by their id (`Configurations.replaceEntries`), so
  no variant repeats the list of the categories. This came from a review finding I had first declined.
- The test server answers the rail for the groups of the user of the current scenario, as it answers the session
  (`TestServerRoutes.asUserOfTheScenario`), so a session that a switch of the scenario kept reads the rail of the new
  user. `RailResource` is unchanged.
- The fetch fake answers a recorded row behind the session check and before the first-login gate and the no-rights
  gate of the mock, as the test server does.
- Not changed after review, with the reason in the thread: the list of the handlers in `web-mock/README.adoc` and the
  overview sentence of `architecture-and-modules.adoc` (both withdrawn by the reviewer), and the list of the actions in
  `authentication-and-identity.adoc` (withdrawn).
- Commits no reviewer saw: none. CodeRabbit reviewed #332 in three steps, up to `ace5face`, `9903b600` and the final
  head `316cbc81`, and #335 in two, up to `a495f323` and the final head `f0617d4a`; the last review of each has no
  finding. Sourcery did not review #332 (the month's free lines were used up) and approved #335 without a finding.
- The AsciiDoc validation with `--baseline-ref` lists one list warning as new on `09-categories.adoc` and one on
  ADR-0008. Each is the warning `main` has on the same item, read again because the line changed; the totals of errors
  and warnings are those of `main` on both pages (4 and 56, 0 and 34).
- Another session (PLAN-21) asked to merge nothing outside the ledger for about 90 minutes; I agreed, and merged its
  #331 into the branch afterwards, with one conflict in `rest-api.adoc`, where both rules on `RESERVED_ID` are kept.

## Questions asked

- "Done when" 1 cannot be met as written, because `integration-tests` has no browser and a browser would be a new
  dependency. The owner chose evidence at the level of the request: `WebLoginIT.rail` and `railWithoutRights` against
  the native application, with `rail.spec.js` for the page.
- Whether to regenerate the executor at the start (0.1.2351 against the lane): "yes".

## Residue

- The states `workshop#category-two` and `workshop#category-only-switched-off` script a list of the categories of
  another configuration. A unit test gets the matching rail from `state-configurations.json`; an end-to-end test that
  wants it must name the configuration (`workshop#category-two@category-two`). No test needs it today.
- The variants `long-name` and `icon-unknown` replace the whole key `display` of `category.yaml` and so repeat the
  description and the colour of the seed.
- ADR-0008, Context, still says in the account of the library that "the application enforces rights per repository".
  The lines changed in part 2 are not wrapped at the width of their pages.
- `web-mock/README.adoc` speaks of the "reserved alias `configuration`" for the scripted form of the rights, which is
  right for the scripted answers and differs in wording from `application-architecture.adoc`.
- What the runbook missed or got wrong:
  - `review-gate` answers `thread_concern_remains` for a thread in which the reviewer accepts the decision and writes
    that it does not mark the finding as addressed. The gate opened only after the finding was implemented; that cost
    one more round of all three builds, about 75 minutes.
  - The quality gate rewrites `throws IOException` of a test method to `throws Exception`. It did so three times, each
    a commit and a further build. A test method written with `throws Exception` from the start avoids it.
  - A finding in a review body can stand in a collapsed block. My first reading removed those blocks and showed none;
    `review-gate` named it (`outside-diff-1`) at the final head, which cost a push and a round of the gates.
  - `asciidoc validate --baseline-ref` matches a list warning by the text of its line and the line before, so a
    corrected sentence makes an old warning new. The reading that holds is the totals of both versions.
  - A page under `web-e2e` in a pull request of documents only starts `e2e-sweeps.yml` on `main`, although nothing the
    suite runs changed.
  - The kept diff of a second part is reviewed only when that part opens. Here the review found a major finding in
    pages written hours earlier; a review of the whole work before the cut would have found it with the first part.
  - A pull request body written before a build has ended states a result that does not exist yet. I prepared one that
    way and it was refused; the body is written after the result.
  - The build queue of the machine held a 40-second test run for 16 minutes behind builds of other projects.
