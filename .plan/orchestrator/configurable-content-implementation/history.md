<!-- condense-generation: 1 --> # History: the verbatim record of the narrative of configurable-content-implementation, append-only, cited as history.md:START-END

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

- **PLAN-06 and PLAN-10** pass 100 files; their specs name the cut into parts. Nothing of the web app or the mock runs beside them.
- **PLAN-08** shows SAMM's tailoring read-only; editing it is WS-05.
- **PLAN-12** changes 31 data files of the mock and runs beside no plan that changes the mock. Any gap between two of them serves it.
- **PLAN-13 to PLAN-16** run one after the other, after PLAN-08.
- **PLAN-10** has the owner's word: ADR-0008 is accepted (Decisions, 2026-12-25). It waits for PLAN-06 and PLAN-09.
- **Review bots.** A pull request that implements nothing (the ledger, documents, skills, CI settings) carries the label `skip-bot-review`; the
  pull request of a plan does not (operator, 2026-12-25).
- **Lane.** Every plan runs as `/land-spec <spec path>`, with no model and no effort named in the emit (operator, 2026-12-25), until further notice. The spec is read
  from `main`: the ledger is landed before a plan starts.

Work that is known and not staged, each with what it waits for:

| Work | Waits for |
|------|-----------|
| The scores, the record at the release and the requests of the SAMM tailoring on the server | the SAMM requests of the server, which are not built |
| ADR-0008 part 2: the server's repository handling and the rights per content element, with the configuration area and the migration that writes `content-language` | PLAN-04 and PLAN-10 |
| ADR-0008 part 3: links in the form `<element>/<type>/<id>` | the library's R7 (its PLAN-24) |
| ADR-0008 part 4: the path-scoped signer and the frozen repository | part 2; the library's R6 is built (its PLAN-23); PLAN-11 corrects the record |
| ADR-0008 parts 5 and 6: the move and the rollover | parts 2 to 4 |
| The server's side of `GET /api/v1/rail` and of the administration views | the rights per content element (part 2) and the session of Token Sheriff (ADR-0004) |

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

## Open Defects

None without a plan or a hand-over:

| Defect | Now in |
|--------|--------|
| `review-gate` does not count CodeRabbit's new layout, and reads a quoted learning as a concern | Watches, _Tooling, plan-marshall_ |
| Three screenshot critiques of PLAN-07 are missing | Watches, _Screenshot critiques_ |

## Watches

Plan ids of `ui-extensibility` are written `UX-NN` here, so that they are not read as plans of this epic. Its entries are frozen in its
`history.md`, archived on 2026-12-25 in `.plan/archived-orchestrators/ui-extensibility/`.

- **Screenshot critiques owed** (UX-05, UX-07 and UX-08): five parts, listed in the decision. — [decided: _Handle-open 2026-12-25_, PLAN-08, deliverable 6]
- **The library's contract for tags, the catalog listing and the person search has landed** (R1 to R5: its PLAN-19 #208, PLAN-20 #224, PLAN-26 #211). The
  requirements are GDR-DIR-11 to -15 and GDR-FORMS-10 to -12. The keyword of a restricted link field is `gdr-catalogs` and its value a list of
  catalogs; here it is `x-catalog` with one string, in 68 files; the places are in `ui-extensibility/history.md:3784-3800`. The REST rows stay
  `PROVISIONAL` until they are read against the requirements. — [decided: _Handle-open 2026-12-25_, PLAN-12]
- **Points owed to the library from UX-07.** Answered: the tags of an unbound entry stay at the first-login binding and a held retired tag is accepted
  (GDR-DIR-12); the tags of a bound person change by `saveTags`, those of a catalog entry by the application, because the library writes no catalog (GDR-DIR-11).
  Open: a version precondition for `PUT /me` (`saveTags` replaces the whole list and takes no version, so a second tab overwrites the first); the pointers `/tags/n` and
  `/persons/r/tags/n` with `MAX_ITEMS` (the library names the position as `tags[<index>]`). — [decided: _Handle-open 2026-12-25_, PLAN-12, deliverable 5]
- **Library requirements R6 and R7.** R6 has landed (its PLAN-23, #161, GDR-STORE-26); R7 is its PLAN-24, emitted and not started. ADR-0008 still says that
  neither is answered. R6 as built differs from the record: it judges the paths a commit changes, not the tree outside the path; an unsigned commit is only listed and
  holds nothing; version tags are not held; the repair restores each file and not the whole tree. — [decided: _Handle-open 2026-12-25_, PLAN-11 corrects the record] R7: part 1 of 2 of its PLAN-24 has landed (library #236, `a865e7b`); see the next entry.
- **The library's #236 (R7, part 1 of 2) reaches this repository through the snapshot.** Logical aliases are there (GDR-STORE-30), and the colon form of links and tags is dropped without a migration. Three things follow: (a) the mock, the
  web app and the pages still write links and tags in the colon form, how many is not counted; PLAN-12 works on the same data and is to be read against the new form before it is emitted, PLAN-06 and PLAN-10 as well; (b) the library
  refuses two entries of `repositories` with one remote and the alias `catalogs`, which the validation accepts (`landings/PLAN-17.md`, L3-2, L3-3); (c) parts 3 and 6 of ADR-0008 can be planned. — Put to the owner on 2026-12-25.
- **Web tests near their limit of 15 s** (landings of PLAN-04, PLAN-11 and PLAN-17). `persons.test.ts`, "takes at most 100 persons at once", takes 9 to 13 s in a green run and failed four full builds on the loaded machine; `transfer.test.ts` failed one.
  CI passes them. — Put to the owner on 2026-12-25.
- **The German SAMM texts** (`samm-model-v2.2.0.de.json` and the terms UX-19 listed). — [decided: 2026-12-25, retired as a condition of the release, see Decisions] An official upstream translation replaces them.
- **The owner's answers on the SAMM tailoring**: given for all five points. — [decided: _Handle-open 2026-12-25_, PLAN-13 to PLAN-16]
- **The owner's choice on AUN-IR-2**: the fields lie in the parts. — [decided: _Handle-open 2026-12-25_, PLAN-11, deliverable 4]
- **UX-08 (`tags-on-documents`)**. — [decided: 2026-12-25, closed, see Decisions]
- **Tooling, plan-marshall**: (a) `review-gate` does not count CodeRabbit's new review layout (handed over, landed there with
  cuioss/plan-marshall#2174; still wrong here: it counted 0 findings in the review bodies where there was 1 at #238, 2 at #239, 8 at #246, 2 at #252 and 2 at #256), and it does not see a
  follow-up in a resolved thread (#239); (b) it reads a phrase the reviewer quotes from its learnings as an open concern (#230); (c)
  `runbook_lane resolve --spec` does not see project skills. (b) and (c) are filed (2026-12-25, Decisions); both stand in the code at plan-marshall `01f18ff13`. Until all three are gone, read the review bodies and
  the resolved threads by hand at each landing. — Re-check at each landing.
- **The merge queue dropped rounds on HTTP 429** from `repo1.maven.org` in `build / quarkus-alignment`. — [decided: _Handle-open 2026-12-25_, retired: the check falls back to
  Google's mirror since cuioss-organization `85506a6`, in use here since #231]
- **Java 27 is back in CI** (#245). — [decided: 2026-12-25, retired: `build / build (27)` is green on `main` at `fd41d6e1`]
- **Violation codes without a text in the web app** (landing of PLAN-04). The server reports 14 codes for which the web app shows the general `form.error.invalid`: `UNKNOWN_PROPERTY`, `SYNTAX`, `CATEGORY_MISSING`,
  `UNKNOWN_MODULE`, `ID_PATTERN`, `RESERVED_ID`, `UNKNOWN_PART`, `PART_MISSING`, `PART_REQUIRED`, `ENTRY_MISSING`, `DUPLICATE_ENTRY`, `DUPLICATE_GROUP`, `ICON_UNKNOWN`, `FUNCTION_EMPTY`; the texts of
  `FILE_NOT_FOUND` and `ID_MISMATCH` no longer fit every use. `KIND_REQUIRED` is not built. — No request serves them yet. Settle before PLAN-07, the first save that shows them, is emitted.
- **Small behaviours of the lenses** (landing of UX-42): a lens shows one failure at a time; a retry that fails again with the same text says nothing new;
  `TagsUnread` finds its list by the DOM. — [decided: _Handle-open 2026-12-25_, PLAN-05, deliverable 6]
- **Six documentation minors, M-1 to M-6, stay unplanned** by an earlier decision (`ui-extensibility/history.md:3896-3901`). — No trigger.

Folded into plans, from the watches of `ui-extensibility`: the validation of `content-language` and `ConfigurationAdminTest` against the model
variants (PLAN-04; the migration is not staged, see above); the incident contract of the register, `repository` and the year rows (PLAN-03),
`baseStatus` and `OVERTAKEN` (PLAN-07), `HEAD_NOT_APPLIED` (PLAN-09); the residue of UX-22 and UX-42 (PLAN-01).
<!-- end-condense-generation: 1 -->
<!-- condense-generation: 2 -->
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

- **Order.** Every plan of the web app or the mock changes the same data, so they run one after the other: PLAN-06 is next.
- **Parked** (owner, 2026-12-27): PLAN-07 to PLAN-09 until step 12 of `mock-becomes-the-server`, PLAN-14 to PLAN-16 until its step 7. Each builds or uses answers of the mock that the application gives then; their specs are read again against it before they are emitted.
- **PLAN-06** passes 100 files; its spec names the cut into parts. Nothing of the web app or the mock runs beside it.
- **PLAN-08** shows SAMM's tailoring read-only; editing it is WS-05 (PLAN-14 to PLAN-16, one after the other, after PLAN-08).
- **PLAN-10 and PLAN-13** are transferred to `mock-becomes-the-server`; their specs in `plans/archive/` hold the rules and the owner's answers.
- **Review bots.** A pull request that implements nothing (the ledger, documents, skills, CI settings) carries the label `skip-bot-review`; the pull request of a plan does not (operator, 2026-12-25).
- **Lane.** Every plan runs as `/land-spec <spec path>`, with no model and no effort named in the emit (operator, 2026-12-25), until further notice. The spec is read from `main`: the ledger is landed before a plan starts.

Work that is known and not staged, each with what it waits for:

| Work | Waits for |
|------|-----------|
| The scores, the record at the release and the requests of the SAMM tailoring on the server | the SAMM requests of the server, which are not built |
| ADR-0008 part 2: the server's repository handling and the rights per content element, with the configuration area and the migration that writes `content-language` | PLAN-04 (the map) and PLAN-02 (the rights) of `mock-becomes-the-server` |
| ADR-0008 part 4: the path-scoped signer and the frozen repository | part 2, and the owner's word on who holds the key without a path restriction (ADR-0008, _Open Points_) |
| ADR-0008 parts 5 and 6: the move and the rollover | parts 2 to 4; the library has built the rollover (GDR-STORE-31) |
| The server's side of `GET /api/v1/rail` and of the administration views | the rights per content element (part 2) and the session of Token Sheriff (ADR-0004); the rail is wanted before a release, see _Open Defects_ |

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

## Open Defects

- **The application does not answer `GET /api/v1/rail`** (landings/PLAN-05.md, L3-1; major before a release). The web app it serves shows a permanent notice on every page and no entry of a module or a document category. PLAN-03 of `mock-becomes-the-server` answers it, after the rights per content element in its PLAN-02.
  [keep: open_item — a staged plan of another epic carries it]

Before that, none without a plan or a hand-over. The two of the table before are in the watches _Tooling_ and _Screenshot critiques_ (history.md:115-122).

## Watches

Plan ids of `ui-extensibility` are written `UX-NN` here, so that they are not read as plans of this epic. Its entries are frozen in its `history.md`, in `.plan/archived-orchestrators/ui-extensibility/`.

Open, each with its trigger:

- **Tooling, plan-marshall.** (a) `review-gate` does not count CodeRabbit's new review layout and does not see a follow-up in a resolved thread; (b) it reads a quoted learning as an open concern; (c) `runbook_lane resolve --spec` does not see project skills. (a) was handed over, landed there (cuioss/plan-marshall#2174) and still miscounts here; (b) and (c) are filed.
  Until they are gone, read the review bodies and the resolved threads by hand at each landing. (history.md:150-154)
- **The German SAMM texts** wait for an official translation upstream; no condition of the release. (history.md:146-146)
- **Six documentation minors, M-1 to M-6, stay unplanned** by an earlier decision; no trigger. (history.md:163-163)
- **Slow web tests near the 15 s limit.** `transfer.test.ts` failed once on a loaded machine (history.md:144-145), and `configuration.test.ts` (*asks last, keeps the edit across the detour*) passed the limit under load. Look again when one fails a second time.
- **`QueryStringLogTest.closedByClient`** failed in CI a second time (run 52012830891, 2026-12-26, the orderly close, 2 records instead of 1), and once in a local gate. `FailureHandler` has no guard against a second call for one request (landings/PLAN-18.md, L3-1; the cause is inferred). Its trigger, a second failure, has come: PLAN-01 of `mock-becomes-the-server` fixes it.
  [keep: open_item — the double call is not fixed]
- **A step-up after the view was left.** `ReleaseFlow` and `AssessmentSheet` can still send the browser to the identity provider (landings/PLAN-03.md, L3-2). It belongs to Token Sheriff's step-up (ADR-0004).
  [keep: owed_outside — Token Sheriff's step-up]
- **Signing out can end at the login.** #274 holds the login back while the app logs out, as a stopgap until Token Sheriff's logout (ADR-0004). Two rare cases are left: a logout that fails after a parallel read got `401`, and a `401` within 15 s after the person stayed on the page (landings/PLAN-05.md, L3-5).
  [keep: owed_outside — Token Sheriff's logout]
- **The group id `registers` is not reserved** (landings/PLAN-05.md, L3-2). A configured rail group of that id has the key of the shell's own last group. It is decided that it is; PLAN-07 carries it here.
  [keep: open_item — PLAN-07 carries it]
- **The library's rules after a rollover.** Since its #256 an earlier repository has to be closed before the later one gives numbers, and the listing names collections no index reads (GDR-STORE-31 and its `git-forms.adoc`, read at `23bd5ef`). Read them when ADR-0008 parts 5 and 6 are planned.
- **The library's protection rules.** Since its #248 and #249 the library requires that the Git server protects `main`, the version tags, the checkpoint tags and the anchor notes (GDR-STORE-5, -6 and -16, read at `aa9d3b9`). The operator's documentation has to say so with ADR-0008 part 2.
- **A missing catalog file.** Since the library's #250 a configured catalog without its file is unreadable, not empty, and an empty one is written `entries: []` (`git-directory.adoc`, read at `5e1fbbf`). The part of the server that writes catalogs has to follow it; look when that part is planned.
- **A user changes the name and the memberships of the own entry** (owner, 2026-12-26), as AUN-DIR-3 and `PUT /api/v1/directory/me` say. The library has no write for it: GDR-DIR-2 keeps both fixed once the entry is bound. The requirement is filed in the inbox of the library's epic `libraries-iteration-2` (`audit-notary-configurable-content-implementation-001`); the server waits for it before it answers the request.
  [keep: owed_outside — a write of the library]

Carried by a staged plan, to be closed by its landing:

- **Screenshot critiques owed**, five parts: PLAN-08, deliverable 6. (history.md:129-129)
- **The library's R7**: PLAN-06 (links to documents). The catalog entries and the tags are done (PLAN-19), the paths and dates of the placement map as well (PLAN-04 of `mock-becomes-the-server`, #286). (history.md:138-143)
- **Violation codes without a text**: PLAN-07, deliverable 6; `KIND_REQUIRED`: PLAN-09, deliverable 5. (history.md:158-160)

Closed: the small behaviours of the lenses (PLAN-05; history.md:161-162), the mark of a person field (PLAN-20), the library's keyword, the provisional rows and the two points on tags (PLAN-12), `persons.test.ts` near its limit and the library's R7 in the validation (PLAN-18), the owner's answers on the SAMM tailoring and on AUN-IR-2, `tags-on-documents`, HTTP 429 in the merge queue, Java 27 in CI, and the folded watches of `ui-extensibility` (history.md:147-149, 155-157, 165-167).
<!-- end-condense-generation: 2 -->
<!-- condense-generation: 3 -->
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

- **Order.** Every plan of the web app or the mock changes the same data, so they run one after the other. PLAN-21 is the only staged plan; it never runs beside PLAN-03 of `mock-becomes-the-server`.
- **Parked** (owner, 2026-12-27): PLAN-07 to PLAN-09 until step 12 of `mock-becomes-the-server`, PLAN-14 to PLAN-16 until its step 7. Each builds or uses answers of the mock that the application gives then; their specs are read again against it before they are emitted.
- **PLAN-08** shows SAMM's tailoring read-only; editing it is WS-05 (PLAN-14 to PLAN-16, one after the other, after PLAN-08).
- **PLAN-10 and PLAN-13** are transferred to `mock-becomes-the-server`; their specs in `plans/archive/` hold the rules and the owner's answers.
- **Review bots.** A pull request that implements nothing (the ledger, documents, skills, CI settings) carries the label `skip-bot-review`; the pull request of a plan does not (operator, 2026-12-25).
- **Lane.** Every plan runs as `/land-spec <spec path>`, with no model and no effort named in the emit (operator, 2026-12-25), until further notice. The spec is read from `main`: the ledger is landed before a plan starts.

Work that is known and not staged, each with what it waits for:

| Work | Waits for |
|------|-----------|
| The scores, the record at the release and the requests of the SAMM tailoring on the server | the SAMM requests of the server, which are not built |
| ADR-0008, the rest of part 2: the reading paths with their filter by element, the configuration area at a path, and the migration that writes `content-language` | the steps of `mock-becomes-the-server` that move the areas; the map (#286) and the rights per content element (#297) are built |
| ADR-0008 part 4: the path-scoped signer and the frozen repository | part 2, and the owner's word on who holds the key without a path restriction (ADR-0008, _Open Points_) |
| ADR-0008 parts 5 and 6: the move and the rollover | parts 2 to 4; the library has built the rollover (GDR-STORE-31) |
| The server's side of `GET /api/v1/rail` and of the administration views | the rights per content element (part 2) and the session of Token Sheriff (ADR-0004); the rail is wanted before a release, see _Open Defects_ |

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

## Open Defects

- **The application does not answer `GET /api/v1/rail`** (landings/PLAN-05.md, L3-1; major before a release). The web app it serves shows a permanent notice on every page and no entry of a module or a document category. PLAN-03 of `mock-becomes-the-server` answers it, after the rights per content element in its PLAN-02. (history.md:306-307)
  [keep: open_item — a staged plan of another epic carries it]

Before that, none without a plan or a hand-over. The two of the table before are in the watches _Tooling_ and _Screenshot critiques_ (history.md:115-122).

## Watches

Plan ids of `ui-extensibility` are written `UX-NN` here, so that they are not read as plans of this epic. Its entries are frozen in its `history.md`, in `.plan/archived-orchestrators/ui-extensibility/`.

Open, each with its trigger:

- **Tooling, plan-marshall.** (a) `review-gate` does not count CodeRabbit's new review layout and does not see a follow-up in a resolved thread; (b) it reads a quoted learning as an open concern; (c) `runbook_lane resolve --spec` does not see project skills. (a) was handed over, landed there (cuioss/plan-marshall#2174) and still miscounts here; (b) and (c) are filed. (history.md:317-318)
  Until they are gone, read the review bodies and the resolved threads by hand at each landing. (history.md:150-154)
- **The German SAMM texts** wait for an official translation upstream; no condition of the release. (history.md:146-146)
- **Six documentation minors, M-1 to M-6, stay unplanned** by an earlier decision; no trigger. (history.md:163-163)
- **Slow web tests near the 15 s limit.** `transfer.test.ts` failed once on a loaded machine (history.md:144-145), and `configuration.test.ts` (*asks last, keeps the edit across the detour*) passed the limit under load. Look again when one fails a second time.
- **A step-up after the view was left.** `ReleaseFlow` and `AssessmentSheet` can still send the browser to the identity provider (landings/PLAN-03.md, L3-2). It belongs to Token Sheriff's step-up (ADR-0004). (history.md:324-325)
  [keep: owed_outside — Token Sheriff's step-up]
- **Signing out can end at the login.** #274 holds the login back while the app logs out, as a stopgap until Token Sheriff's logout (ADR-0004). Two rare cases are left: a logout that fails after a parallel read got `401`, and a `401` within 15 s after the person stayed on the page (landings/PLAN-05.md, L3-5). (history.md:326-327)
  [keep: owed_outside — Token Sheriff's logout]
- **The group id `registers` is not reserved** (landings/PLAN-05.md, L3-2). A configured rail group of that id has the key of the shell's own last group. It is decided that it is; PLAN-07 carries it here. (history.md:328-329)
  [keep: open_item — PLAN-07 carries it]
- **The library's rules after a rollover.** Since its #256 an earlier repository has to be closed before the later one gives numbers, and the listing names collections no index reads (GDR-STORE-31 and its `git-forms.adoc`, read at `23bd5ef`). Read them when ADR-0008 parts 5 and 6 are planned. (history.md:330-330)
- **The library's protection rules.** Since its #248 and #249 the library requires that the Git server protects `main`, the version tags, the checkpoint tags and the anchor notes (GDR-STORE-5, -6 and -16, read at `aa9d3b9`). The operator's documentation has to say so with ADR-0008 part 2. (history.md:331-331)
- **A missing catalog file.** Since the library's #250 a configured catalog without its file is unreadable, not empty, and an empty one is written `entries: []` (`git-directory.adoc`, read at `5e1fbbf`). The part of the server that writes catalogs has to follow it; look when that part is planned. (history.md:332-332)
- **The session does not say who is a configuration administrator.** The application lists the rights of the mapping only; `administer-configuration` comes from the start settings, and the register names it for the scripted answers alone (read at `1af61934`). The configuration page and the views of PLAN-07 to PLAN-09 need it. PLAN-07 settles the member in the register; the application's answer belongs to step 12 of `mock-becomes-the-server`.
  [keep: open_item — PLAN-07 carries it]

Carried by a staged plan, to be closed by its landing:

- **Screenshot critiques owed**, five parts: PLAN-08, deliverable 6. (history.md:129-129)
- **Violation codes without a text**: PLAN-07, deliverable 6; `KIND_REQUIRED`: PLAN-09, deliverable 5. (history.md:158-160)

Closed: the library's R7 (the catalog entries and tags with PLAN-19, the placement map with #286, the links to documents with PLAN-06; history.md:138-143), the write of a user's own name and memberships (the library's #275, `saveNameAndMemberships`; step 4 of `mock-becomes-the-server` uses it; history.md:333-334), the small behaviours of the lenses (PLAN-05; history.md:161-162), the mark of a person field (PLAN-20), the library's keyword, the provisional rows and the two points on tags (PLAN-12), `persons.test.ts` near its limit and the library's R7 in the validation (PLAN-18), the owner's answers on the SAMM tailoring and on AUN-IR-2, `tags-on-documents`, HTTP 429 in the merge queue, Java 27 in CI, and the folded watches of `ui-extensibility` (history.md:147-149, 155-157, 165-167), and `QueryStringLogTest.closedByClient`: #289 (`b8dc4c32`) lets `FailureHandler` log one closed connection once and reads through a `JacksonIOException` (history.md:322-323).
<!-- end-condense-generation: 3 -->
<!-- condense-generation: 4 -->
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

- **Order.** Every plan of the web app or the mock changes the same data, so they run one after the other. PLAN-22, documents only, is the one staged plan and may run now; everything else is parked.
- **Parked** (owner, 2026-12-27): PLAN-07 to PLAN-09 until step 12 of `mock-becomes-the-server`, PLAN-14 to PLAN-16 until its step 7. Each builds or uses answers of the mock that the application gives then; their specs are read again against it before they are emitted.
- **PLAN-08** shows SAMM's tailoring read-only; editing it is WS-05 (PLAN-14 to PLAN-16, one after the other, after PLAN-08).
- **PLAN-10 and PLAN-13** are transferred to `mock-becomes-the-server`; their specs in `plans/archive/` hold the rules and the owner's answers.
- **Review bots.** A pull request that implements nothing (the ledger, documents, skills, CI settings) carries the label `skip-bot-review`; the pull request of a plan does not (operator, 2026-12-25).
- **Lane.** Every plan runs as `/land-spec <spec path>`, with no model and no effort named in the emit (operator, 2026-12-25), until further notice. The spec is read from `main`: the ledger is landed before a plan starts.

Work that is known and not staged, each with what it waits for:

| Work | Waits for |
|------|-----------|
| The scores, the record at the release and the requests of the SAMM tailoring on the server | the SAMM requests of the server, which are not built |
| ADR-0008, the rest of part 2: the reading paths with their filter by element, the configuration area at a path, and the migration that writes `content-language` | the steps of `mock-becomes-the-server` that move the areas; the map (#286) and the rights per content element (#297) are built |
| ADR-0008 part 4: the path-scoped signer and the frozen repository | part 2, and PLAN-22, which corrects the text it is built from |
| ADR-0008 parts 5 and 6: the move and the rollover | parts 2 to 4; the library has built the rollover (GDR-STORE-31) |
| The server's side of the administration views | step 12 of `mock-becomes-the-server` and the session of Token Sheriff (ADR-0004) |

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

## Open Defects

- **The application does not answer `GET /api/v1/rail`**, so the web app it serves shows no module and no category; major before a release. PLAN-03 of `mock-becomes-the-server` answers it. (history.md:488-489)
  [keep: open_item — a staged plan of another epic carries it]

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
- **The creation of a category and the rules of its ids disagree** (landings/PLAN-21.md, L1-1 and L3-1). A type id derived from a long category id passes the limit of 64 characters, and the refusals of the request name no reserved id. Look when step 12 of `mock-becomes-the-server` or PLAN-09 is prepared: the application does not answer the request yet.
  [keep: open_item — nothing carries it yet]
- **The library's rules after a rollover** (GDR-STORE-31): read them when ADR-0008 parts 5 and 6 are planned. (history.md:510-510)
- **The library's protection rules** (GDR-STORE-5, -6, -16): the operator's documentation names them with ADR-0008 part 2. (history.md:511-511)
- **A missing catalog file** is unreadable for the library, not empty: look when the server's writing of catalogs is planned. (history.md:512-512)
- **The session does not say who is a configuration administrator.** PLAN-07 settles the member in the register; the answer belongs to step 12 of `mock-becomes-the-server`. (history.md:513-514)
  [keep: open_item — PLAN-07 carries it]

Carried by a parked plan, to be closed by its landing:

- **Screenshot critiques owed**, five parts: PLAN-08, deliverable 6. (history.md:518-518)
- **Violation codes without a text**: PLAN-07, deliverable 6; `KIND_REQUIRED`: PLAN-09, deliverable 5. (history.md:519-519)

Closed: the tooling of plan-marshall (Decisions, 2026-12-30; history.md:499-500). Earlier closed entries: history.md:521.
<!-- end-condense-generation: 4 -->
