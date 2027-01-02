<!-- condense-generation: 1 --> The verbatim record of the narrative of the epic mock-becomes-the-server: append-only, cited as `history.md:START-END`.

slug: mock-becomes-the-server

> Hand-written narrative for one epic under `.plan/orchestrator/mock-becomes-the-server/`. The layout and
> authority contract live in the central standard — see
> `persona-plan-orchestrator/standards/orchestration-model.md`. The ledger JSON files
> (`status.json`, the `queue/{PLAN-ID}.json` rows) and `resume_anchor.md` are the machine
> authority; any statement here that conflicts with them is stale prose.
>
> START HERE and the Ordered Queue are not in this file. They live in the generated,
> git-tracked `queue-view.md` next to it (see the Persist / Stop-Resume Contract in that
> standard). `queue-view.md` is never hand-edited. A merge conflict in it is never merged by
> hand: merge the source files, run
> `python3 .plan/execute-script.py plan-marshall:plan-orchestrator:orchestrator regenerate-view --slug mock-becomes-the-server`
> on the merged tree, and `git add` the result.

## Vision

The web app is tested against `web-mock`, a second implementation of the API made of 4.9 MB of scripted scenarios and growing code. The application answers the shell requests only. Owner, 2026-12-27: the mock is aligned step by step with the server, because the server mostly
sends and retrieves documents and data; at its last iteration it *is* the server, with another login and a fixed set of data.

Done when: `web-mock` is gone; the end-to-end suite and manual work run against the application with the test login and the seed; every row of `rest-api.adoc` the web app uses is answered by the application; no part of the test login is in the production image.

This is also how the server gets built: moving an area out of the mock means building it in the application.

## The Target

| Part | Production | Test server |
|------|------------|-------------|
| Resources, services, libraries, validation, rights, CSRF, session | the application | the same classes |
| Login | Token Sheriff | a test login that opens a session for a named user of the seed |
| Data | the repositories of the installation | the seed: fixed documents, written through the libraries, in local bare repositories |
| Clock | the system | fixed at the mock's today, 2026-11-26T10:00:00Z, and movable |
| Git server | HTTPS | the local remote, which a test can take away or let refuse |

The test server is a Maven module of its own that depends on the application. Nothing in the application knows it.

**How an error state is reached.** Never by a hook in production code:

| Scripted today | In the test server |
|----------------|--------------------|
| `GIT_UNAVAILABLE`, `REJECTED`, `degraded` | the local remote is taken away, or refuses the push |
| `VALIDATION`, `MANDATORY_FIELDS_MISSING`, `ASSESSMENT_OPEN`, `DOCUMENT_RELEASED`, `FORBIDDEN`, `NOT_FOUND` | the seed or the input of the test causes them |
| `CONFLICT`, `CHANGED_SINCE_REVIEW`, *saved by other* | a second user of the seed really saves |
| step-up, wrong password, too many logins, provider unavailable | the test login |
| Hostile preview | a seeded document with that source |
| What no real cause can reach (an unreadable answer, a delay) | an interception in the browser, for the single test (ADR-0003 allows it today) |

## The Way

**The ratchet.** From PLAN-01 on, the suite talks to the test server. It answers a request itself when the application has it, and hands every other one to the scripted answers of `web-mock`, running inside it. A list in the module names each row and who answers it. An area moves whole, its reads and its
writes in one plan, because a scripted write is not seen by a real read. The plan that moves it deletes its scenarios, its handlers and its half of `scenarioFetch.ts`; a test fails when a row the application answers still has a scripted answer. The list only gets shorter.

**The web unit tests** (48 files read the scenario files) keep reading files. The files are then recorded from the test server, and a test fails when a recording differs from what the server answers.

| Step | Moves to the application | Waits for | Staged |
|------|--------------------------|-----------|--------|
| 1 | The test server, the test login, the clock, the ratchet; the reset measured | — | PLAN-01 |
| 2 | The placement map; the rights per content element (ADR-0008, part 2) | the map: —; the rights: 1 | PLAN-04 (the map, landed as #286), PLAN-02 (the rights) |
| 3 | The rail, and the recording for the unit tests; the first area to move | 2 | PLAN-03 |
| 4 | Persons, catalogs and tags; the first login | 3; the dependency `git-directory` | no |
| 5 | The document categories: list, read, revisions, diff, draft, save, submit, release, search; the Maven module `categories` | 4; the dependency `git-forms` | no |
| 6 | The AsciiDoc preview and the generated output | 5; the owner's choice of a renderer | no |
| 7 | SAMM with scores and tailoring | 5 | no |
| 8 | Threat models | 5 | no |
| 9 | Incident reports | 5 | no |
| 10 | ISMS: documents, register, a risk from a gap or a threat | 7, 8 | no |
| 11 | *Due*, the reports and their figures | 7 to 10 | no |
| 12 | The configuration with its save, the views of the content elements, the editor of the categories | 5 | no |
| 13 | What is left: login pages, status; `web-mock`, its README and its scenario menu go | all | no |

Steps 4 to 13 are cut into specs when the step before them has landed: their size depends on what PLAN-01 measures and on the libraries as they are then. Most are more than one plan. 7, 8, 9 and 12 can run beside each other.

## Queue annotations

- PLAN-01 — touches neither `web-mock` nor `web-app/src`; it can run beside PLAN-19 of `configurable-content-implementation`.
- PLAN-01 — lands second, so it gives the test server's configuration its `placement` map, and it takes PLAN-04's change of `LoginServiceTest` (the constructor of `AuditNotaryConfiguration`) when it takes `main`.
- PLAN-02 — a plan of the server only; it can run beside PLAN-19 and PLAN-06 of that epic, which share `rest-api.adoc` with it. Its deliverable 4 also corrects the pages that still call the map "not built" (`landings/PLAN-04.md`).
- PLAN-03 — changes `web-mock` and `web-app/src/lib/test/`; nothing of the web app or the mock runs beside it.
- Lane: every plan runs as `/land-spec <spec path>`, read from `main`, with no model and no effort.

**The other epic.** `configurable-content-implementation` was ordered *mock first, then the server*. What that means here:

| Plan there | Decided by the owner, 2026-12-27 |
|------------|----------|
| PLAN-19, PLAN-06 | go on: they bring the data and the addresses to their final form, which the seed takes over |
| PLAN-10 (placement map in the mock, 440 files) | not built in the mock. transferred: PLAN-02 builds the map in the server; each area moves to the default layout with its step |
| PLAN-13 (the mock computes the tailored scores) | not built in the mock; transferred to step 7. Its archived spec holds the owner's answers to the points 172, 173 and 176 to 178 |
| PLAN-07 to PLAN-09, PLAN-14 to PLAN-16 | parked, 07 to 09 until step 12, 14 to 16 until step 7: each builds mock answers that step 12 or step 7 would throw away. Their views stay as specified |

## Decisions

- 2026-12-27 — **The mock becomes the server** (owner). The orchestrator agrees, with three limits: the test login lives in a module of its own and never in the production artifact; error states come from real causes; the web unit tests read recorded answers, not a running server.
- 2026-12-27 — ADR-0003 rejected the application as the counterpart of the suite because of Keycloak, Gitea, the native build and hooks in production code. The test server needs none of the four. The record is rewritten by PLAN-01.
- 2026-12-27 — An epic of its own. Rejected: a workstream of `configurable-content-implementation`, because this builds the server behind every area.
- 2026-12-27 — The ratchet, area by area. Rejected: a second suite against the server beside the mock (two sets of data for the whole time), and the server first with one switch at the end (the drift is found last).
- 2026-12-27 — The module `test-server` and the changes to the other epic's queue are approved (owner: "yes, land it").
- 2026-12-27 — `QueryStringLogTest.closedByClient` is fixed in PLAN-01 (owner: "3: See 1"). The rail on the server is PLAN-03; it needs the map of PLAN-02, because the configuration does not say today which repository holds an element.
- 2026-12-27 — PLAN-02 is split (owner: "yes"): PLAN-04 reads and validates the placement map now, PLAN-02 keeps the rights and the session. Three plans run then, the limit; they share three pages in different sections.

## Open Defects

- **The application does not answer `GET /api/v1/rail`** (major before a release): PLAN-03. Taken over from `configurable-content-implementation`, landings/PLAN-05.md, L3-1.
  [keep: open_item — PLAN-03 is staged; the PLAN-05 named here is a plan of the other epic and has no row in this one]

- **The landing message of PLAN-04 is incomplete in one key** (`rb-04-placement-map-read-and-validated-001.md`, missing `total_tokens`): the harness measured none, so the lane wrote `unknown`. Nothing else is owed; a paste from that run could only add the tokens.
  [keep: open_item — the lane cannot measure its tokens, so every runbook landing will read the same until it can]
- **Four minor defects in the placement validation** (`landings/PLAN-04.md`, L3-1 to L3-4): `ENTRY_MISSING` twice for an element named like a fixed entry, an unspecified order of the `ENTRY_MISSING` records, `PATTERN` for a default path nobody wrote, and a class comment that no longer fits. Reported to the owner 2026-12-27; no plan carries them.
  [keep: open_item — no plan carries them and the owner has not decided]

## Watches

- **A document type switched off by `exclude-kinds` is accepted as a key of `placement`** (`landings/PLAN-04.md`): the pages say "a document type its element does not have". Whether a switched-off type should be refused is the owner's to say.
  [keep: open_item — the owner's answer is open]
- **Three rules on `placement` wait for the applied configuration**: the alias of a deleted repository, the placement history with a changed `catalogs` entry, and the path of the `configuration` entry. `configuration.adoc`, _State of the Bootstrap_, names them; the step that saves the configuration (12) builds them.
  [keep: open_item — step 12 is not staged]

- **Dependencies to approve**, each before its step: `git-directory` (step 4), `git-forms` (step 5), a renderer for AsciiDoc (step 6). The first two are named in `architecture-and-modules.adoc` and are not in the build. The specification names Asciidoctor's safe mode and no library; whether one runs in the native image is not checked.
- **Step-up in production** waits for Token Sheriff's session layer (ADR-0004), whose plans are all staged and none has run. The test login can stand in for it, so the steps go on; a release in production can not.
- **The user's own name and memberships** (`PUT /api/v1/directory/me`): the library has no write for them; step 4 needs it. Filed in the inbox of the library's epic.
- **The duration of the suite.** PLAN-01 records the baseline; every step compares with it.
<!-- end-condense-generation: 1 -->

## PLAN-05: the path lists of the checks on `main`

- **The checks that read the suite on `main` name the old paths** (`landings/PLAN-01.md`, L2-1 and L2-2; major before a release): the release runbook, `releasing.adoc`, `/land-spec`, `/e2e-sweep-findings` and one passage of `web-e2e/README.adoc` look for changes of `web-app`, `web-e2e` and `web-mock` only, while the suite runs against `audit-notary` and `test-server`. PLAN-05 carries it. PLAN-02 and PLAN-03 ask for both results themselves.
  [keep: open_item — PLAN-05 carries it]
  [decided 2026-12-29 — _Decisions_, handle-open item 3]

## PLAN-04: a switched-off document type as a key of `placement`

- **A document type switched off by `exclude-kinds` is accepted as a key of `placement`** (`landings/PLAN-04.md`): the pages say "a document type its element does not have". Whether a switched-off type should be refused is the owner's to say.
  [keep: open_item — the owner's answer is open]
  [decided 2026-12-29 — _Decisions_, handle-open item 6]

## PLAN-05: the native integration tests run and do not gate

- **The native integration tests run and do not gate.** `integration-tests.yml` runs in the merge queue and on `main`; the only required check is `build / conclusion`. #296 failed in both (runs 52416744613 and 52417970636, `ReturnAddressIT`) and was merged all the same, and `/land-spec` does not read that result. PLAN-02 fixed the test (`landings/PLAN-02.md`). The owner decided that `/land-spec` reads the result after the merge; the check stays not required.
  [keep: open_item — PLAN-05 carries it]
  [decided 2026-12-29 — _Decisions_, handle-open item 14]

## PLAN-06: seven minor defects in the test server

- **Seven minor defects in the test server** (`landings/PLAN-01.md`, L3-1 to L3-7): the start script pins neither the host nor the configuration directory, three gaps in the test of the ratchet, `-s` with a relative path, and two tests that pass on a wrong answer. PLAN-06 carries them.
  [keep: open_item — PLAN-06 carries it]
  [decided 2026-12-29 — _Decisions_, handle-open items 4 and 18]

## PLAN-06: four minor defects in the placement validation

- **Four minor defects in the placement validation** (`landings/PLAN-04.md`, L3-1 to L3-4): `ENTRY_MISSING` twice for an element named like a fixed entry, an unspecified order of the `ENTRY_MISSING` records, `PATTERN` for a default path nobody wrote, and a class comment that no longer fits. PLAN-06 carries them.
  [keep: open_item — PLAN-06 carries it]
  [decided 2026-12-29 — _Decisions_, handle-open items 5 and 18]

## PLAN-07: a release does not ask for the native integration tests

- **A release does not ask for the native integration tests** (`landings/PLAN-05.md`): Step 0 of the release runbook reads both end-to-end results and nothing of `integration-tests.yml`, whose check is not required either. A release cannot be withdrawn.
  PLAN-07 carries it.
  [keep: open_item — PLAN-07 carries it]
  [decided 2026-12-29 — _Decisions_, handle-open item 19]

## PLAN-03: the application does not answer the rail

- **The application does not answer `GET /api/v1/rail`** (major before a release): PLAN-03. Taken over from `configurable-content-implementation`, landings/PLAN-05.md, L3-1.
  [keep: open_item — PLAN-03 is staged; the PLAN-05 named here is a plan of the other epic and has no row in this one]
  [decided 2026-12-29 — _Decisions_, handle-open item 1]

## PLAN-03: the user's own name and memberships

- **The user's own name and memberships** (`PUT /api/v1/directory/me`): the library has no write for them; step 4 needs it. Filed in the inbox of the library's epic.
  [decided 2026-12-29 — _Decisions_, handle-open item 10]

## PLAN-10: the clock of the test server stands still

- **The clock of the test server stands still.** _The Target_ says that it is movable; PLAN-01 built the fixed time, which its spec asked for. The first step that needs another day builds the move.
  PLAN-10 carries it.
  [keep: open_item — PLAN-10 carries it]
  [decided 2026-12-29 — _Decisions_, handle-open item 13]

## PLAN-10: a dispatch that repairs a failed version-bump release

- **A dispatch that repairs a failed version-bump release stops at Step 0** (`landings/PLAN-07.md`, L3-1): the merge of the version-bump PR changes `.github/project.yml` only, so its run skips the integration tests, and the check refuses that file. It waits for the next merge that runs the tests, or for a correction of the runbook. The first release is not affected.
  PLAN-10 carries it.
  [keep: open_item — PLAN-10 carries it]
  [decided 2026-12-29 — _Decisions_, handle-open item 21]

## PLAN-10: the Git credential is not built

- **The Git credential is not built** (AUN-AUTH-5): clone, fetch and push work only with a remote that asks for none.
  PLAN-10 carries it.
  [keep: open_item — PLAN-10 carries it]
  [decided 2027-01-02 — _Decisions_, handle-open item 29]


# Closed 2027-01-02

## Closing rationale

The owner closed the epic on 2027-01-02 before its goal was reached, after a final plan (PLAN-10), and moved every open item to the epic `configurable-content-implementation` (its inbox message `mock-becomes-the-server-001.md`). Steps 1 to 3 are done, step 4 is half done, steps 5 to 13 are not begun. `web-mock` still answers most of the API, so the condition _Done when_ of the vision is not met.

## The vision as pursued

> Verbatim record: `history.md:18-25`. Every entry here is live.

The web app is tested against `web-mock`, a second implementation of the API made of 4.9 MB of scripted scenarios and growing code. The application answers the shell requests only. Owner, 2026-12-27: the mock is aligned step by step with the server, because the server mostly
sends and retrieves documents and data; at its last iteration it *is* the server, with another login and a fixed set of data.

Done when: `web-mock` is gone; the end-to-end suite and manual work run against the application with the test login and the seed; every row of `rest-api.adoc` the web app uses is answered by the application; no part of the test login is in the production image.

This is also how the server gets built: moving an area out of the mock means building it in the application.

## The queue outcome

10 shipped, 0 closed unshipped, 0 parked.

| Plan | Slug | Status | Pull request | Landing |
|------|------|--------|--------------|---------|
| PLAN-01 | test-server | shipped | #289 | `landings/PLAN-01.md` |
| PLAN-02 | placement-and-rights-on-the-server | shipped | #297 | `landings/PLAN-02.md` |
| PLAN-03 | rail-from-the-server | shipped | https://github.com/cuioss/Audit-Notary/pull/335 | `landings/PLAN-03.md` |
| PLAN-04 | placement-map-read-and-validated | shipped | #286 | `landings/PLAN-04.md` |
| PLAN-05 | checks-on-main-cover-the-server | shipped | #307 | `landings/PLAN-05.md` |
| PLAN-06 | ratchet-and-placement-defects | shipped | #312 | `landings/PLAN-06.md` |
| PLAN-07 | release-asks-for-the-integration-tests | shipped | #318 | `landings/PLAN-07.md` |
| PLAN-08 | pseudonyms-of-the-library | shipped | #340 | `landings/PLAN-08.md` |
| PLAN-09 | repositories-open-for-writing | shipped | #342 | `landings/PLAN-09.md` |
| PLAN-10 | leftovers-of-the-first-steps | shipped | #344 | `landings/PLAN-10.md` |

## The final view

#### START HERE

**Resume anchor**: epic closed — see history.md. Everything open went to the epic configurable-content-implementation (its inbox message mock-becomes-the-server-001.md).
**Phase**: closed
**Archived**: 10 rows in queue/archive/, 10 files in plans/archive/ and 2 charters in workstreams/archive/
**Queue** (staged, in order):
- (empty)

#### Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| — | (empty) | — | — | — | — |

## The way at the close

> Snapshot of generation 1: `history.md:50-73`. What changed since stands here only; every entry here is live.

**The ratchet.** From PLAN-01 on, the suite talks to the test server. It answers a request itself when the application has it, and hands every other one to the scripted answers of `web-mock`, running inside it. A list in the module names each row and who answers it. An area moves whole, its reads and its
writes in one plan, because a scripted write is not seen by a real read. The plan that moves it deletes its scenarios, its handlers and its half of `scenarioFetch.ts`; a test fails when a row the application answers still has a scripted answer. The list only gets shorter.

**The web unit tests** (48 files read the scenario files) keep reading files. The files are then recorded from the test server, and a test fails when a recording differs from what the server answers.

| Step | Moves to the application | Waits for | Staged |
|------|--------------------------|-----------|--------|
| 1 | The test server, the test login, the clock, the ratchet; the reset measured | — | PLAN-01 (landed as #289) |
| 2 | The placement map; the rights per content element (ADR-0008, part 2) | the map: —; the rights: 1 | PLAN-04 (the map, landed as #286), PLAN-02 (the rights, landed as #297) |
| 3 | The rail, and the recording for the unit tests; the first area to move | 2 | PLAN-03 (landed as #332 and #335) |
| 4 | Persons, catalogs and tags; the first login | 3; the dependency `git-directory` | PLAN-08 (landed as #340), PLAN-09 (landed as #342); the catalogs and the persons wait for the owner's answer on the path (`workstreams/WS-02-persons-and-catalogs.md`) |
| 5 | The document categories: list, read, revisions, diff, draft, save, submit, release, search; the Maven module `categories` | 4; the dependency `git-forms` | no |
| 6 | The AsciiDoc preview and the generated output | 5; the owner's choice of a renderer | no |
| 7 | SAMM with scores and tailoring | 5 | no |
| 8 | Threat models | 5 | no |
| 9 | Incident reports | 5 | no |
| 10 | ISMS: documents, register, a risk from a gap or a threat | 7, 8 | no |
| 11 | *Due*, the reports and their figures | 7 to 10 | no |
| 12 | The configuration with its save, the views of the content elements, the editor of the categories | 5 | no |
| 13 | What is left: login pages, status; `web-mock`, its README and its scenario menu go | all | no |

Steps 4 to 13 are cut into specs when the step before them has landed: their size depends on what PLAN-01 measures and on the libraries as they are then. Most are more than one plan. 7, 8, 9 and 12 can run beside each other.

## The decisions at the close

> Preserved verbatim; no digest.

- 2026-12-27 — **The mock becomes the server** (owner). The orchestrator agrees, with three limits: the test login lives in a module of its own and never in the production artifact; error states come from real causes; the web unit tests read recorded answers, not a running server.
- 2026-12-27 — ADR-0003 rejected the application as the counterpart of the suite because of Keycloak, Gitea, the native build and hooks in production code. The test server needs none of the four. The record is rewritten by PLAN-01.
- 2026-12-27 — An epic of its own. Rejected: a workstream of `configurable-content-implementation`, because this builds the server behind every area.
- 2026-12-27 — The ratchet, area by area. Rejected: a second suite against the server beside the mock (two sets of data for the whole time), and the server first with one switch at the end (the drift is found last).
- 2026-12-27 — The module `test-server` and the changes to the other epic's queue are approved (owner: "yes, land it").
- 2026-12-27 — `QueryStringLogTest.closedByClient` is fixed in PLAN-01 (owner: "3: See 1"). The rail on the server is PLAN-03; it needs the map of PLAN-02, because the configuration does not say today which repository holds an element.
- 2026-12-27 — PLAN-02 is split (owner: "yes"): PLAN-04 reads and validates the placement map now, PLAN-02 keeps the rights and the session. Three plans run then, the limit; they share three pages in different sections.
- 2026-12-29 — **handle-open**, threshold 70. Decided by the orchestrator, each after reading the place again; the number is the item's:
  - 1, the rail (97): PLAN-03 builds it; nothing else is needed.
  - 2, `total_tokens` (95): accepted. The lane cannot measure it, and nothing depends on it.
  - 3, the path lists (88): all five places take `audit-notary` and `test-server`, as the trigger of `e2e-sweeps.yml` has them already. Follow-up: a small plan of its own, before the first release and beside PLAN-03; staging it waits for the operator's word.
  - 6, `exclude-kinds` (88): a switched-off document type stays a valid key of `placement`. The specification asks for the entry of a content element whether it is on or off, and refuses only a type the element does not have; switching a type off must not make the file invalid. No change.
  - 7, the three rules on `placement` (93): they stay with step 12, as `configuration.adoc` says.
  - 9, step-up (90): the reason to wait has changed, and the entry is corrected. Follow-up: a plan that adopts Token Sheriff's session layer, once a release carries it.
  - 10, the user's own name and memberships (90): stays with the library's epic, where the message waits unread; checked again when step 4 is cut.
  - 11 to 13, the duration, what the test server hides, the clock (95, 95, 90): standing watches; each names the step that ends it.
  - 14, the native integration tests (owner, proposal 2): `/land-spec` reads their result at its merge commit, as it reads the end-to-end results; they do not become a required check. Follow-up: the same small plan as item 3.
  - 4, the seven minor defects of the test server (owner, proposal 1): one small plan after PLAN-03 and before step 4, because PLAN-03 changes `test-server/src/` too. Until then the analysis of PLAN-03 checks by hand the rows it changes in `answers.txt`. Follow-up: that plan, cut when PLAN-03 has landed.
  - 5, the four minor defects of the placement validation (owner, proposal 1): the same small plan as item 4, because PLAN-03 changes the packages `config` and `service` too.
  - 8, the dependencies (owner, proposal 1): `git-directory` and `git-forms` are approved for the build of Audit Notary, with `snakeyaml-engine` and `dev.harrel:json-schema`, which they bring. Both enter in step 4, because `git-directory` depends on `git-forms`. The renderer for AsciiDoc is not part of it.
- 2026-12-29 — **handle-open, second run**, threshold 70, after the landing of PLAN-05. Decided by the orchestrator:
  - 15, the minors of PLAN-05 (85): the three gaps in step 3 of _After the merge_ of `/land-spec`, the head comment of `e2e-sweeps.yml` and the missing citation stay in `landings/PLAN-05.md`. None hides a failure: a cancelled job is reported as missing. The next plan that changes these files takes them.
  - 16, a page of the five modules starts the long end-to-end run (80): accepted. Two of the last 27 merges that started it changed pages only, and an exception for pages would have to stand in every list of the paths.
  - 17, the renderer for AsciiDoc (90): it is chosen and approved when step 6 is cut; nothing before needs it.
  - 18, the order of the small plan (owner, proposal 1): it runs before PLAN-03, not after it as items 4 and 5 say. PLAN-03 waits for PLAN-06 of the other epic, whose open branches change none of these files, and PLAN-03 is the first plan that rests on the answers list. The check by hand of the rows PLAN-03 changes falls away. Staged as PLAN-06.
  - 19, the native integration tests and a release (owner, proposal 1): a release asks for them, at the release commit or at an earlier one with only documents changed since. Needed before the first release. Staged as PLAN-07, which also takes the three gaps of `/land-spec` and the missing citation of item 15; the head comment of `e2e-sweeps.yml` stays, because a change of that file starts the long end-to-end run.
- 2026-12-29 — **handle-open, third run**, threshold 70, after the landing of PLAN-07. Decided by the orchestrator:
  - 20, Path A publishes a merge commit no run has tested (85): accepted, as the runbook states it. That merge adds two version lines and nothing else, the commit below it is tested, the end-to-end results always had the same limit, and the first release is a dispatch of a tested commit. A check of the merge commit itself would need a change of the central release workflow in `cuioss-organization`.
  - 21, a dispatch that repairs a failed version-bump release stops at Step 0 (85): no change now, because it stops and never lets a release through, and the first release does not meet it. Follow-up: a correction of the runbook before the second release, in the next plan that changes it; a watch carries it.

- 2027-01-01 — **Step 4 is cut** (orchestrator), after the landing of PLAN-03. The pseudonyms come first (PLAN-08), beside the writer (PLAN-09); then the catalogs, then the persons.
  - The data files of the mock keep the short pseudonyms, and the readers expand them. Rejected: rewriting 418 files in at least five pull requests, although each of the 363 data files goes away with its step.
- 2027-01-01 — **handle-open, fourth run**, threshold 70. Decided by the orchestrator:
  - 22, the groups `work` and `documents` (85): the page follows the code. The rail is complete without them, and a new rule would refuse configurations that work. Follow-up: a sentence of PLAN-09.
  - 23, the write for the user's own name and memberships (95): the library has it; the watch is closed, PLAN-08 corrects the page.
  - 24, the rights per repository in ADR-0008 (80): stays in `landings/PLAN-03.md`. PLAN-22 of the other epic changes that record next; a second plan in it now gains nothing.
  - 25, the path of the organisation catalogs (below the threshold): put to the owner, see _Open Defects_.
- 2027-01-02 — **handle-open, fifth run**, threshold 70, after the landings of PLAN-08 and PLAN-09. Decided by the orchestrator:
  - 26, the path `persons` that PLAN-09 gives the person entries (90): the plan of the persons corrects it. What it becomes follows from item 25, which now covers the persons too.
  - 27, no schedule for the anchoring and for the expiry of drafts (90): step 5 registers both, because it saves the first documents. Nothing to anchor or to expire exists before.
  - 28, `workflow-core` (90): a watch for the release; no change now.
  - 29, the Git credential of AUN-AUTH-5 (80): no step needs it, because the remotes of the tests ask for none. Follow-up: a small plan of its own before the first installation; staging it waits for the operator's word.
  - 30, the wishes to the library (85): they stay in `landings/PLAN-09.md` and go to the library's epic together with the request of item 25, if the owner chooses it.
  - 31, the local end-to-end runs that fail beside other builds (85): no plan; CI had no flaky test in both runs. The next plan that changes `threat-models.spec.js` takes its wait.
  - 32, the clock of the person directory (75): the plan of the persons decides; the public factory of the library takes the system's clock, and the test server needs a fixed one.
  - 33, the findings on the lane (90): they stay in the two landing records, for its maintainers.

- 2027-01-02 — **One final plan, then the epic closes** (owner). PLAN-10 settles every open item that waits for no later step. The rest of step 4 and the steps 5 to 13 go to `configurable-content-implementation`, whose parked plans wait for the steps 7 and 12. One plan for all of it was not possible: ten steps, most of them more than one plan, against the limits of about six deliverables and 100 files.
  - Settled while it was written: the switch of the scenario without a login (`landings/PLAN-02.md`, L3-4) is corrected since PLAN-03, `TestServerRoutes.asUserOfTheScenario`.
  - Accepted without a change: the list of the fixed lenses is held by tests, and the 10 s wait of the close has none.
- 2027-01-02 — **handle-open, sixth run**, threshold 70, after the landing of PLAN-10. Decided by the orchestrator:
  - 34, the three minors of PLAN-10 (85): no plan; they go to `configurable-content-implementation` with the handover.
  - 35, every defect and watch that is left (90): each waits for a step or a release this epic no longer holds, and goes there as well. The question on the path (item 25) stays the owner's and is asked there.

## The open defects at the close, carried forward

> Snapshot of generation 1: `history.md:102-110`. What changed since stands here only; every entry here is live.

> ↪ Archived to history.md § "PLAN-03: the application does not answer the rail" — PLAN-03 built it (#332, `landings/PLAN-03.md`)

- **The library refuses the catalogs and the persons at a path** (blocks the rest of step 4). `Catalogs.attach` and `GitPersonDirectory.attach` refuse an alias with a path (`directory.repository: an alias with a path`), at `7dded25e` still, and an alias at the root shares its repository with no other. ADR-0008 and AUN-DIR-4 place the catalogs at a path, by default `catalogs` beside the configuration area and the documents, and leave the layout to the administrator. The default of the persons, a repository of their own, would work. Either the library learns the path, or the catalogs and the persons each get a repository of their own.
  [keep: open_item — the owner's answer is open]
  [decided 2027-01-02 — _Decisions_, handle-open items 25 and 26: put to the owner]

- **The landing messages of PLAN-04, PLAN-01, PLAN-02, PLAN-05, PLAN-06, PLAN-07, PLAN-03, PLAN-08, PLAN-09 and PLAN-10 are incomplete in one key** (`total_tokens`): the harness measured none, so the lane wrote `unknown`. Nothing else is owed; a paste from those runs could only add the tokens.
  [keep: open_item — the lane cannot measure its tokens, so every runbook landing will read the same until it can]
  [decided 2026-12-29 — _Decisions_, handle-open item 2]
> ↪ Archived to history.md § "PLAN-05: the path lists of the checks on `main`" — PLAN-05 corrected them (#307, `landings/PLAN-05.md`)
> ↪ Archived to history.md § "PLAN-06: seven minor defects in the test server" — PLAN-06 corrected them (#312, `landings/PLAN-06.md`)
> ↪ Archived to history.md § "PLAN-06: four minor defects in the placement validation" — PLAN-06 corrected them (#312, `landings/PLAN-06.md`)

## The watches at the close, carried forward

> Snapshot of generation 1: `history.md:112-122`. What changed since stands here only; every entry here is live.

> ↪ Archived to history.md § "PLAN-04: a switched-off document type as a key of `placement`" — decided, no change (_Decisions_, handle-open item 6)
- **Three rules on `placement` wait for the applied configuration**: the alias of a deleted repository, the placement history with a changed `catalogs` entry, and the path of the `configuration` entry. `configuration.adoc`, _State of the Bootstrap_, names them; the step that saves the configuration (12) builds them.
  [keep: open_item — step 12 is not staged]
  [decided 2026-12-29 — _Decisions_, handle-open item 7]

- **A renderer for AsciiDoc to approve** before step 6. The specification names Asciidoctor's safe mode and no library; whether one runs in the native image is not checked. `git-directory` and `git-forms` are in the build since PLAN-09, and the native image starts with them.
  [keep: open_item — step 6 is not staged]
  [decided 2026-12-29 — _Decisions_, handle-open items 8 and 17; the renderer is approved when step 6 is cut]
- **Step-up in production** waits for a release of Token Sheriff and for a plan that adopts it. The 25 plans of its epic `client-framework-aspects` have shipped, the session module and the BFF extension among them; the newest release is 0.9.10 (2026-11-23), which `pom.xml` uses, and 0.9.11 is not cut. The test login can stand in for it, so the steps go on; a release in production can not.
  [decided 2026-12-29 — _Decisions_, handle-open item 9]
> ↪ Archived to history.md § "PLAN-03: the user's own name and memberships" — the library has the write since its #275 (`saveNameAndMemberships`); PLAN-08 corrects the page
- **The duration of the suite.** The baseline of PLAN-01, as the lane measured it: the default target 15m 52s against 16m 15s with the mock, the start of a test server 4.0 to 5.4 s, one reset of real Git data (200 documents, 3 revisions, 2 repositories) 192.7 ms at the median, with a limit of 300 ms. Every step compares with it. On `main` after PLAN-03 the default target took 1271 to 1370 s for 1106 tests, the sweeps 1947 to 2747 s for 1318 (runs 52895781356, 52902744972, 52916850732). After PLAN-09 and PLAN-08 it took 1697 and 1222 s, the sweeps 2060 and 2860 s, with the same counts (runs 53230257786, 53237273082); the reset took 168.8 ms at the median of PLAN-09.
  [keep: open_item — steps 2 to 13 compare with it]
  [decided 2026-12-29 — _Decisions_, handle-open item 11]
- **What the test server hides.** The scenario replaces `degraded`, `repositories`, `user.name`, `rights` and `firstLoginRequired`, which the application answers too (`landings/PLAN-01.md`, L1-1). `rights` holds the application's rights per element for the scenario's user, and behind them the scripted rows per repository (`landings/PLAN-02.md`). Until such a member leaves `answers.txt`, the suite does not test the application's value; the step that moves its area takes it out.
  [keep: open_item — each step takes out its own members]
  [decided 2026-12-29 — _Decisions_, handle-open item 12]
> ↪ Archived to history.md § "PLAN-10: the clock of the test server stands still" — `/mock/clock` moves it since PLAN-10 (#344)

> ↪ Archived to history.md § "PLAN-05: the native integration tests run and do not gate" — `/land-spec` reads them since PLAN-05 (#307)

> ↪ Archived to history.md § "PLAN-07: a release does not ask for the native integration tests" — the release runbook asks for them since PLAN-07 (#318, `landings/PLAN-07.md`)

> ↪ Archived to history.md § "PLAN-10: a dispatch that repairs a failed version-bump release" — Step 0 lets the version bump pass since PLAN-10 (#344)

- **`workflow-core` before the first release.** `git-forms` brings it. A release of Audit Notary needs a release of it, and the version in the root POM has to follow the parent of the Git libraries.
  [keep: open_item — due before the first release]
  [decided 2027-01-02 — _Decisions_, handle-open item 28]
> ↪ Archived to history.md § "PLAN-10: the Git credential is not built" — PLAN-10 built it (#344, `landings/PLAN-10.md`)
