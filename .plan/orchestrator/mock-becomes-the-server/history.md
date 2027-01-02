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
