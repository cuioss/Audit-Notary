# Epic: Configurable content: implementation, administration views, placement and the leftovers of ui-extensibility

slug: configurable-content-implementation

> Hand-written narrative for one epic under `.plan/orchestrator/configurable-content-implementation/`. The layout and
> authority contract live in the central standard — see
> `persona-plan-orchestrator/standards/orchestration-model.md`. The ledger JSON files
> (`status.json`, the `queue/{PLAN-ID}.json` rows) and `resume_anchor.md` are the machine
> authority; any statement here that conflicts with them is stale prose.
>
> START HERE and the Ordered Queue are not in this file. They live in the generated,
> git-tracked `queue-view.md` next to it (see the Persist / Stop-Resume Contract in that
> standard). `queue-view.md` is never hand-edited. A merge conflict in it is never merged by
> hand: merge the source files, run
> `python3 .plan/execute-script.py plan-marshall:plan-orchestrator:orchestrator regenerate-view --slug configurable-content-implementation`
> on the merged tree, and `git add` the result.

## Vision

The epic `ui-extensibility` designed how an installation configures its content: which modules and document categories it uses, their
order in the rail, their parts, settings and catalogs, and where the data lies. This epic builds it. It is done when a configuration
administrator sets all of that in the administration views of AUN-WEB-13, the web app takes its lenses and its addresses from the
configuration, the server validates the format, and the data is placed by the map of ADR-0008. It is too large for one plan because
each step changes the mock, the web app, the server or all three, and because two parts wait for others: the SAMM tailoring for the
owner's answers, the later parts of the placement for the library's R6 and R7.

The design is in the documents, not here: `doc/concepts/configurable-content.adoc` (_Implementation Order_), ADR-0006 to ADR-0009,
`doc/specification/configuration.adoc`, `rest-api.adoc` and `web-app.adoc`.

## Queue annotations

- **Order.** PLAN-23 and PLAN-24 wait for nothing and share no file, so they run beside each other. Then the steps of the server, in the order of the next section.
- **Parked**: PLAN-07 to PLAN-09 until step 12, PLAN-14 to PLAN-16 until step 7. Each builds or uses answers of the mock that the application gives then; their specs are read again against it before they are emitted.
- **PLAN-08** shows SAMM's tailoring read-only; editing it is WS-05 (PLAN-14 to PLAN-16, one after the other, after PLAN-08).
- **PLAN-10 and PLAN-13** are not built and came back with the steps: the map of PLAN-10 is built in the server and each area moves to it with its step; PLAN-13 belongs to step 7, and PLAN-24 takes its calculation. Their specs in `plans/archive/` hold the rules and the owner's answers.
- **Review bots.** A pull request that implements nothing (the ledger, documents, skills, CI settings) carries the label `skip-bot-review`; the pull request of a plan does not (operator, 2026-12-25).
- **Lane.** Every plan runs as `/land-spec <spec path>`, with no model and no effort named in the emit (operator, 2026-12-25), until further notice. The spec is read from `main`: the ledger is landed before a plan starts.

Work that is known and not staged, each with what it waits for:

| Work | Waits for |
|------|-----------|
| The scores, the record at the release and the requests of the SAMM tailoring on the server | the SAMM requests of the server, which are not built |
| ADR-0008, the rest of part 2: the reading paths with their filter by element, the configuration area at a path, and the migration that writes `content-language` | the steps of the server that move the areas; the map (#286) and the rights per content element (#297) are built |
| ADR-0008 part 4: the path-scoped signer and the frozen repository | part 2. Its first deliverable corrects the text it is built from: the two open defects (_Open Defects_) and the minors and the residue of `landings/PLAN-22.md` |
| ADR-0008 parts 5 and 6: the move and the rollover | parts 2 to 4; the library has built the rollover (GDR-STORE-31) |
| The server's side of the administration views | step 12 and the session of Token Sheriff (ADR-0004) |

## The Steps of the Server

Taken over from `mock-becomes-the-server`, which is closed (owner, 2027-01-02). Its message with every detail is `inbox/archive/mock-becomes-the-server/mock-becomes-the-server-001.md`, its record `.plan/archived-orchestrators/mock-becomes-the-server/`. `web-mock` still answers most of the API; an area moves whole, its reads and writes in one plan. Steps 1 to 3 are built, step 4 in half.

| Step | Moves to the application | Waits for | Plans |
|------|--------------------------|-----------|-------|
| 4, the rest | The catalogs, then the persons with the first login | the owner's answer on the place of the catalogs (_Open Defects_) | none |
| 5 | The document categories: list, read, revisions, diff, draft, save, submit, release, search | 4 | PLAN-23 prepares it |
| 6 | The AsciiDoc preview and the generated output | 5; a renderer the owner approves | none |
| 7 | SAMM with scores and tailoring | 5 | PLAN-24 prepares it; then PLAN-14 to PLAN-16 |
| 8 | Threat models | 5; the owner's choice of the format (AUN-TM-2) | none |
| 9 | Incident reports | 5 | none |
| 10 | ISMS: documents, register, a risk from a gap or a threat | 7, 8 | none |
| 11 | *Due*, the reports and their figures | 7 to 10 | none |
| 12 | The configuration with its save, the views of the content elements, the editor of the categories | 5 | then PLAN-07 to PLAN-09 |
| 13 | What is left; `web-mock` goes | all | none |

What a plan takes with it stands in the message: section 3 per step, section 6 the minors by place, section 7 the owner's decisions that stay in force.

## Decisions

- 2026-12-24 — The epic is created and its plans are staged on the operator's word: "yes. Add all open issues / watches, so this epic can be
  closed". It takes every open defect, watch and hand-over of `ui-extensibility`; none was dropped.
- 2026-12-24 — `parallelization_scope` 2 and `plan_profile` `default` are carried over from `ui-extensibility`, not asked again. The
  operator can change both at any time.
- 2026-12-24 — Ten plans in six workstreams. The leftovers run first, because every later plan changes the same pages. The rail comes
  before the addresses and the addresses before the views, so that no view is built at an address that moves. Rejected: the addresses
  together with the placement map, as one change of all fixtures, because it cannot be cut into green parts.
- 2026-12-24 — The document categories and the modules' addresses move in PLAN-06; the links stored in documents wait for R7.
- 2026-12-24 — SAMM tailoring is a workstream without a plan: the ledger of `ui-extensibility` says that its plans are cut after the owner's answers.
- 2026-12-24 — An object the person may not read is named by its id in the crumb (PLAN-01). The id is in the address already.
- 2026-12-24 — PLAN-04 starts beside PLAN-01 with three shared files (owner). Rejected: waiting for #239.
- 2026-12-24 — The query string in the metrics is fixed in PLAN-04 as its sixth deliverable (owner). Rejected: a plan of its own, and only recording it.
- 2026-12-25 — **Handle-open, decided by the orchestrator above the threshold of 70 (knob).**
  - The metrics defect stays with PLAN-04; #246 builds it and is not merged (95%).
  - The watch on HTTP 429 is retired: `check-quarkus-alignment.py` falls back to Google's mirror (cuioss-organization `85506a6`), this repository
    uses it since #231 (`0138f616`, v0.49.0) (90%).
  - The library's R1 to R5 have landed. The mark of a restricted link field follows the library: `gdr-catalogs` with a list, not `x-catalog` with a
    string (80%). Follow-up: a plan that changes the mark and reads the `PROVISIONAL` rows for tags, catalogs and persons against the library; not staged.
  - Of the five points owed from UX-07 three are answered by GDR-DIR-11 and GDR-DIR-12; two stay open (80%).
  - R6 has landed and differs from ADR-0008, which says that the record follows the answer (85%). Follow-up: the correction of the record; not staged.
  - Java 27, the German SAMM texts and UX-08 stay as they are, each with its trigger (90 to 95%).
- 2026-12-25 — **ADR-0008 is accepted, with its section on the path-scoped signer corrected to R6 as the library built it** (owner, handle-open, proposal 1).
  The record names as a risk that an unsigned commit in a shared repository is only listed and is read; an installation that does not accept it keeps its
  configuration in a repository of its own. Rejected: a further requirement to the library, and accepting part 1 only. Follow-up: one documentation pull request that corrects
  the record and sets its status to _Accepted_; not staged. PLAN-10 no longer waits for the owner's word, only for PLAN-06 and PLAN-09.
- 2026-12-25 — **The SAMM tailoring, points 172, 173 and 176 to 178 of `rest-api.adoc`** (owner, handle-open: "accept all five recommendations").
  - 172: the read reports each security practice's own switch apart from the exclusion its business function causes, so that switching the function on restores it. Changes the register.
  - 173: no save request of its own; the tailoring is saved with SAMM's module configuration, `PUT /api/v1/admin/configuration/content/{element}`. Changes the register.
  - 176: the target of a left-out practice stays, hidden and counted 0. 177: the gap list does not list it; for a released assessment the tailoring recorded at its release decides.
    178: a risk of a practice left out later is not marked and keeps its `origin`.
  - Follow-up: the plans of WS-05 are cut, to run after PLAN-08; not staged. The first one writes 172 and 173 into the register.
- 2026-12-25 — **AUN-IR-1 to AUN-IR-3: the fields of an incident lie in the part of their stage** (owner, handle-open, proposal 1), for example
  `/triage/aware-at` and `/response/resolved-at`; `title` alone stays in `document.yaml`. Rejected: the fields at the root. Follow-up: the specification and the
  provisional marks follow, in the documentation pull request that corrects ADR-0008; not staged.
- 2026-12-25 — **The owed screenshot critiques go into PLAN-08** (owner, handle-open, proposal 1): the open list of a catalog picker, of one catalog and grouped; a field
  with a held retired entry; the open person picker; the tag field in a document form; the Catalogs lens. The sweep rows for the grouped list and the person picker are added
  first. Rejected: a session of its own after PLAN-03, and dropping them. Follow-up: a deliverable in the spec of PLAN-08, with its size read again (about 90 files before it); not written yet.
- 2026-12-25 — **Both plan-marshall findings are filed** (owner, handle-open, proposal 1): messages `configurable-content-implementation-001` (`review-gate` and quoted
  learnings) and `-002` (`resolve --spec` and project skills) in the inbox of its epic `lessons-routing`. Their commit and routing are plan-marshall's.
- 2026-12-25 — **All three small behaviours of the lenses are fixed in PLAN-05** (owner, handle-open, proposal 3): a lens shows every failure, a retry that fails again
  with the same text is said again, and `TagsUnread` no longer finds its list by the DOM. Rejected: the silent repeat alone, and accepting all three. Follow-up: a deliverable in the
  spec of PLAN-05 before its emit, with its size read again (about 80 files before it; the cut of its _Size_ applies above 100); not written yet.
- 2026-12-25 — **`tags-on-documents` is closed** (owner: "you close tags-on-documents"). #202, #207 and #210 hold its work; its plan directory is archived in
  `.plan/local/archived-plans/`, the worktree and the four local branches are gone. The branch without a pull request ended at `80b5ae78`.
- 2026-12-25 — **The German SAMM texts wait for no reading before the first release**: the owner reports issues when they find any ("I will report issues if I later find them").
- 2026-12-25 — **The follow-ups (a) to (e) are written and staged** (owner: "yes").
  - PLAN-05 and PLAN-08 have a sixth deliverable each. Both stay whole: the sixth of PLAN-05 has a cut of its own in _Size_ (its pull request comes first above 100 files), and the sixth of PLAN-08 adds two sweep rows and a
    capture run, no feature. Rejected: a plan of its own for either, one more lane run for about 20 and 5 files.
  - PLAN-11 (documents: ADR-0008, AUN-IR-1 to -3), PLAN-12 (the library's keyword, the rows, the two tag points), PLAN-13 to PLAN-16 (SAMM tailoring; steps 3 and 4 of the concept are one plan, because the form and the live
    scores read one store).
- 2026-12-25 — **PLAN-04 is landed and analyzed** (#246, `fd41d6e1`, `landings/PLAN-04.md`): six of six, no blocker and no major; the minors stay in the record. The ledger landed with #250 (`33e3ac3c`).
- 2026-12-25 — **`parallelization_scope` is 3, and PLAN-17 is staged** (owner: "yes, stage it and raise the limit to three"). It takes L2-1, L3-1, L3-2, L3-3 and the uncited comments of PLAN-04's landing, which the profile would leave in the
  record; every other staged plan waits for PLAN-03. L2-2 to L2-4 stay in the record.
- 2026-12-25 — **PLAN-11 (#252, `8a6f1862`) and PLAN-17 (#256, `b0d1c128`) are landed and analyzed**: four of four each, no blocker and no major. No plan is emitted: PLAN-05 depends on PLAN-03, and PLAN-12 changes the mock's data beside it.
- 2026-12-25 — **What writing the specs found.** The library allows `gdr-catalogs` beside `gdr-link` only, so the 6 tag fields of the mock keep `x-catalog` (PLAN-12). A held repository is read on only after a commit signed with a key
  **without** a path restriction, so a configuration administrator cannot repair it with their own key, as ADR-0008 says; who holds that key is an open point the record lists (PLAN-11). ADR-0009 is still _Proposed_.
- Carried over and still in force, from `ui-extensibility/history.md` and the documents: a missing entry of `categories` is refused, never read as
  off (owner, 2026-12-22); the languages are `en` and `de`, a static list; the default placement is one repository for the persons and one for
  everything else, with rights per content element (owner, 2026-12-09); no redirect from an old address, because no installation exists.
- 2026-12-25 — **What follows from the library's #236 and #242 is planned** (owner: "all 3 yes"). R7 is built in full, read at the library's `3bba92e`.
  - PLAN-18: the validation refuses what the library refuses, and the slow test of the persons view is made cheap. It shares only `rest-api.adoc` with PLAN-03 and runs beside it.
  - PLAN-19: the references to catalog entries and the tags in the path form, about 300 files in four parts. PLAN-06 depends on it.
  - The links to documents are a sixth deliverable of PLAN-06, because that plan changes the ids those links name. It stays whole: it lands in parts by element, and each part takes its links along. Rejected: a plan of its own, which would change the same files twice.
  - PLAN-12 keeps its scope; PLAN-10 follows the library's rules on paths and dates.
  - The texts of the violation codes are a sixth deliverable of PLAN-07, and `KIND_REQUIRED` with `requires` a fifth of PLAN-09. PLAN-07 stays whole: the sixth is two message files and a test, and its save is the first that shows the codes.
- 2026-12-25 — **The epic is cleaned up and condensed before PLAN-03 has landed** (owner: "after that cleanup, condense, land and emit", expecting PLAN-03 to be landed; #247 was open and waited for its last local gate). Its analysis follows when it lands.
- 2026-12-25 — **PLAN-12 is emitted beside PLAN-03 and PLAN-18** (owner: "emit a third plan"). The declared folders overlap; the files do not: the finished #247 shares three files with the places of the keyword (`rest-api.adoc`, `web-mock/README.adoc`, `IncidentsTest.java`),
  changes no line with `x-catalog`, and its sections of `rest-api.adoc` are others. PLAN-05 is compared with PLAN-12 before it is emitted.
- 2026-12-26 — PLAN-03 (#247) and PLAN-18 (#263) are analyzed: no blocker, no major. Their minors stay in the landing records.
- 2026-12-26 — The claims of the eleven staged specs beside PLAN-12 were read again at `087865c8`: none is contradicted. The verdicts were not
  stamped, because the call was denied; the stamps in the specs are of `f780bfa9`, and PLAN-19 has none.
- 2026-12-26 — PLAN-05 is emitted while PLAN-12 is in review. Its two dependencies have landed. It runs since #265 has merged (owner).
- 2026-12-26 — PLAN-12 (#265, `4d654a2c`) is analyzed: five of five, no blocker, no major. Its minors stay in `landings/PLAN-12.md`.
- 2026-12-26 — The claims of the staged specs were read again at `4d654a2c`, and the library at `5e1fbbf`: none is contradicted. PLAN-19 named `gdr-person` as the mark of a person field, which nothing here uses yet; corrected, and it depends on PLAN-05 as well, as the order says.
- 2026-12-26 — **PLAN-20 is staged, and the verdicts of the staged specs are stamped** (owner: "yes"). PLAN-20 changes `x-person` to the library's `gdr-person`. The 48 claims carry the check at `d6ca37b8`; 40 hold, 8 are hypotheses a run settles, none is contradicted.
- 2026-12-26 — PLAN-20 (#272, `12da3afd`) is analyzed: three of three, no defect in the change. The run kept the register's code `PSEUDONYM_UNKNOWN` where the spec asked for `REFERENCE_NOT_FOUND`, which is right. The claims of the staged specs were read and stamped again at `12da3afd`; none is contradicted.
- 2026-12-26 — **The two questions on the directory are answered** (owner: "1: yes, 2: yes"). A user may change the own name and memberships after the first login; the library has to allow it. When a save of a prefill fails, the persons saved before it stay, as the register says. Follow-up: the open questions of `rest-api.adoc` on both go with the next change of that page; not staged.
- 2026-12-27 — PLAN-05 (#271, #274, #276) is analyzed: six deliverables, one of them in part, no blocker, one major before a release (L3-1). The claims of the ten staged specs were read and stamped again at `9cebf7fd`; none is contradicted.
- 2026-12-27 — **The mock becomes the server** (owner: "it should align step-by-step to the final server"). The epic `mock-becomes-the-server` holds the plan. For this queue (owner: "yes, land it"): PLAN-19 and PLAN-06 go on; PLAN-10 and PLAN-13 are transferred; PLAN-07 to PLAN-09 and PLAN-14 to PLAN-16 are parked.
- 2026-12-27 — **The rail group id `registers` is reserved, and the app asks before unsaved input is lost when a module is switched off** (owner: "2. yes", "4 yes"). Both are in PLAN-07, the second as its seventh deliverable; the server's rule is in PLAN-03 of `mock-becomes-the-server`.
- 2026-12-27 — `closedByClient` and the rail on the server are taken by `mock-becomes-the-server` (owner: "3: See 1"), PLAN-01 and PLAN-03.
- 2026-12-28 — PLAN-19 (#285, #287, #290, #292, #293, `3e5820ea`) is analyzed: four of four in five parts, no blocker, no major. Two premises of its spec were wrong and the run corrected both: `audit-notary` held an owner in the colon form (`DescriptorReader`), and the parts needed a reading of either form at load, which is gone again. Two minors in the strength of `ServedReferencesTest` and the other minors stay in `landings/PLAN-19.md`.
- 2026-12-29 — **The parked specs follow the changed specifications** (owner: revisit the spec and use-case changes, adapt the existing plans where possible). Read: every change of `doc/` between `b8dc4c32` and `1af61934`, and the use cases since `087865c8`. No new plan is staged.
  - Rights per content element (AUN-AUTH-2, #297): PLAN-07, 08, 09, 14 and 15. Nothing they build reads `right.repository`.
  - One form for every address (AUN-WEB-3, #296 and #299 to #311): PLAN-07 and 08 list their addresses and add them to `return-cases.json`; PLAN-09, 15 and 16 name the new addresses.
  - 21 violation codes have no text, not 19 (PLAN-07). PLAN-08 and 14 to 16 no longer name the transferred PLAN-13 or the mock as what serves the scores.
  - PLAN-06 is running and its spec is unchanged. The number #1041 the owner named is no pull request of this repository or of the document library; in TokenSheriff it is a landing of the ledger.
- 2026-12-30 — PLAN-06 (#296 to #329, 17 parts, `86f40a9b`) is analyzed: six of six, no blocker, no major; the check of the login is clean. The spec's condition that the return check refuses the old forms is superseded by the owner's answer to the run ("form only"): an old address that has the form ends on the not-found view.
- 2026-12-30 — The claims of the six parked specs were read and stamped again at `86f40a9b`: 18 hold, 4 are questions a run settles, none is contradicted. PLAN-15 and PLAN-16 name the link to a practice and the test ids PLAN-06 brought; a line reference in PLAN-09 is corrected.
- 2026-12-30 — **The seven minors of PLAN-06 become one small plan, PLAN-21** (owner, handle-open, proposal 1). Rejected: adding them to PLAN-07 and PLAN-09, which are parked for long, and leaving them in the landing record.
- 2026-12-30 — **The watch on the tooling of plan-marshall is retired** (orchestrator, handle-open, 85%, threshold 70). `review-gate` counts the new review layout and ignores a quoted concern since cuioss/plan-marshall#2183, and it sees a refusal in a resolved thread since #2223; at PLAN-06 its counts agree with the lane's own on all 17 pull requests. That `resolve --spec` does not see project skills is a lesson of plan-marshall (`pm-mcp-core-m2-m4-262`); no spec here names one.
- 2026-12-30 — **PLAN-21 runs before PLAN-03 of `mock-becomes-the-server`** (operator, proposal 1). PLAN-21 is the smaller one, and PLAN-03 then builds on the corrected id rules and mock data.
- 2026-12-30 — **The operator of the server holds the key that ends a stop, and pushes the repair** (owner, handle-open, proposal 1). The key is listed without a path restriction, is kept offline and away from the server, and the commit is pushed with the technical user's credential, as the library expects. Rejected: a split between two people, and a second key for a configuration administrator, which undoes the path restriction. PLAN-22 writes it into ADR-0008.
- 2026-12-30 — **The seven wording minors of PLAN-11 and the holder of the key go into one documentation plan, PLAN-22** (owner, handle-open, proposal 1). It runs after PLAN-21, which changes the same pages.
- 2026-12-31 — PLAN-21 (#331, #333, `620bb440`) is analyzed: four of four, no blocker, no major; the check of the login only refuses more. PLAN-03 of `mock-becomes-the-server` (#332, #335) ran beside it, against the order chosen on 2026-12-30; the merged state is consistent.
- 2026-12-31 — The claims of the parked specs and of PLAN-22 were read and stamped again at `620bb440`: none is contradicted. PLAN-07 names the rule on `registers` as built on the server.
- 2026-12-31 — **PLAN-22 also names the two further reasons for which the library stops a branch** (orchestrator, handle-open, 90%, threshold 70): a tree above the bound or unreadable, and a branch that cannot be checked (GDR-STORE-26). Part 4 of ADR-0008 is built from these paragraphs, and the plan rewrites them anyway. Which outcome the application gives for the second stays open for part 4.
- 2026-12-31 — **The defect on the rail and the watch on the group id `registers` are closed**: the application answers `GET /api/v1/rail` and refuses the id with `RESERVED_ID` since #332 (`RailResource.java`, `ContentReader.java:206`).
- 2027-01-01 — PLAN-22 (#338, `44a8af38`) is analyzed: three of three as worded, two majors in the text for part 4 of ADR-0008, which is not built. One comes from the spec: it took over a sentence of the library's concept that the library's requirement narrows.
- 2027-01-01 — The claims of the six parked specs were stamped again at `44a8af38`: none is contradicted.
- 2027-01-01 — **The two errors in the text on the frozen repository are corrected when part 4 of ADR-0008 is planned** (owner, handle-open, proposal 2), with the minors and the residue of `landings/PLAN-22.md`. Rejected: a documentation plan of its own now.
- 2027-01-01 — **While a repository is frozen, a read by the id of the offending commit, or of a later one the stop holds back, is refused with `404 NOT_FOUND`** (owner, handle-open, proposal 1), by the REST API (`?at=`) and the MCP server (`revision`) alike, as for a revision that does not exist. The configuration administrators still see the offending commit on the configuration page. Rejected: `REPOSITORY_FROZEN` for the read, and a read marked as unverified. The plan of ADR-0008 part 4 writes the rule into the pages and builds it.
- 2027-01-02 — **The steps 4 to 13 of `mock-becomes-the-server` belong to this epic** (owner). Its message is taken in: the steps above, the defect and the watches below, WS-08.
- 2027-01-02 — **PLAN-23 and PLAN-24 are staged** (operator: "drain. emit with N=3"; orchestrator for the cut). They are the two parts of the steps 5 and 7 that need no stored document and no answer on the place of the catalogs. A third is not staged: everything else waits for that answer, for a format or for a renderer. Threat models stay out of PLAN-23, because their format is open.

## Open Defects

- **The library refuses the catalogs at a path, and blocks the rest of step 4.** `Catalogs.attach` and `GitPersonDirectory.attach` refuse an alias with a path, still at `450f4593`, and an alias at the root shares its repository with no other (ADR-0018 of the library). ADR-0008 and AUN-DIR-4 place the catalogs at `catalogs` in the repository `content`. Put to the owner on 2027-01-02: a repository of their own (recommended here, 75), or a request to the library, not filed (recommended by `mock-becomes-the-server`).
  [keep: open_item — the owner's answer is open]

The next two are wrong text for part 4 of ADR-0008, which is not built; the plan of part 4 corrects it first, before any code (owner, 2027-01-01; landings/PLAN-22.md).

- **The pages say that a version tag on the offending commit is still read** (L3-1). For the library it is no version while `main` is held. ADR-0008 and `configuration.adoc`.
  [keep: open_item — the plan of ADR-0008 part 4 carries it, not staged yet]
- **AUN-AUTH-3 does not allow the operator's repair** (L3-2): it names the application and a configuration administrator as the only signers. ADR-0006 and the row of `allowed-signers` as well.
  [keep: open_item — the plan of ADR-0008 part 4 carries it, not staged yet]

## Watches

Plan ids of `ui-extensibility` are written `UX-NN` here, so that they are not read as plans of this epic. Its entries are frozen in its `history.md`, in `.plan/archived-orchestrators/ui-extensibility/`.

Open, each with its trigger:

- **The German SAMM texts** wait for an official translation upstream; no condition of the release. (history.md:501-501)
- **Six documentation minors, M-1 to M-6, stay unplanned** by an earlier decision; no trigger. (history.md:502-502)
- **Tests that fail under load.** `transfer.test.ts` and `configuration.test.ts` near their 15 s limit (history.md:503-503); `documents.spec.js:169`, where a preview counts as a write (landings/PLAN-06.md). `threat-model-wizard.spec.js:859`, `reports.spec.js:997` and `mobile.spec.js:620` failed once each on the machine of the run (landings/PLAN-21.md). Look again when one fails a second time, or once in CI.
  [keep: open_item — the tests are as they were]
- **A step-up after the view was left** can still send the browser to the identity provider. (history.md:504-505)
  [keep: owed_outside — Token Sheriff's step-up]
- **Signing out can end at the login** in two rare cases; #274 is a stopgap. (history.md:506-507)
  [keep: owed_outside — Token Sheriff's logout]
- **The creation of a category and the rules of its ids disagree** (landings/PLAN-21.md, L1-1 and L3-1). A type id derived from a long category id passes the limit of 64 characters, and the refusals of the request name no reserved id. Look when step 12 or PLAN-09 is prepared: the application does not answer the request yet.
  [keep: open_item — nothing carries it yet]
- **The library's rules after a rollover** (GDR-STORE-31): read them when ADR-0008 parts 5 and 6 are planned. (history.md:510-510)
- **The library's protection rules** (GDR-STORE-5, -6, -16): the operator's documentation names them with ADR-0008 part 2. (history.md:511-511)
- **A missing catalog file** is unreadable for the library, not empty: look when the server's writing of catalogs is planned. (history.md:512-512)
- **The session does not say who is a configuration administrator.** PLAN-07 settles the member in the register; the answer belongs to step 12. (history.md:513-514)
  [keep: open_item — PLAN-07 carries it]
- **The library reads another format of a category's definition than the pages describe**: a workflow is a unit `.cwf` with the stages in a file of their own, and `kinds.yaml` takes no key `display`, only keys with `x-` (read at `450f4593`). PLAN-23 follows it for the modules. For the document categories, which an administrator edits, the owner decides before step 5.
  [keep: open_item — PLAN-23 names it in the pages and decides nothing]
- **From `mock-becomes-the-server`, each with its step or date:** a release of `workflow-core` and step-up in production (after Token Sheriff 0.9.10) before the first release; a renderer for AsciiDoc before step 6; what the test server hides and the duration of the suite, with every step; the wishes to the library, not filed. Sections 3 to 6 of its message.
  [keep: open_item — each step takes its own]

Carried by a parked plan, to be closed by its landing:

- **Screenshot critiques owed**, five parts: PLAN-08, deliverable 6. (history.md:518-518)
- **Violation codes without a text**: PLAN-07, deliverable 6; `KIND_REQUIRED`: PLAN-09, deliverable 5. (history.md:519-519)

Closed: the tooling of plan-marshall (Decisions, 2026-12-30; history.md:499-500). The rail (Decisions, 2026-12-31; history.md:675-676) and `registers` (history.md:508-509). Earlier closed entries: history.md:521.

<!-- condensed: history.md -->
