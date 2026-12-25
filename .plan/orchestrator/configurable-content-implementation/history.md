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
