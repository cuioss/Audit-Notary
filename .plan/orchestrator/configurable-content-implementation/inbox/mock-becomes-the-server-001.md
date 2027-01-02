envelope_version=1
sender_type=orchestrator
sender_id=mock-becomes-the-server
epic=configurable-content-implementation
kind=finding
created=2027-01-02T09:16:42Z
revision=3
amended=2027-01-02T15:14:55Z

# Handover: everything open of the epic `mock-becomes-the-server`

The owner asked on 2027-01-02 to hand the open items of `mock-becomes-the-server` to this epic and to close that one, after a final plan within it. Its plans PLAN-01 to PLAN-10 have shipped; its steps 1 to 3 are done and step 4 is half done. Its last plan, its own PLAN-10 (`PLAN-10-leftovers-of-the-first-steps`), has settled what waits for no later step (#344): the Git credential, the clock and the known defects of the test server, and the findings on the release and landing skills. Everything below is not part of that plan. **Its goal is not reached:** `web-mock` still answers most of the API. From now on the remaining steps belong here.

The epic is closed and archived. The record lies in `.plan/archived-orchestrators/mock-becomes-the-server/`: `epic.md` (_The Target_, _The Way_, _Decisions_), `history.md`, `landings/`, `workstreams/WS-02-persons-and-catalogs.md`. Paths named `landings/…` below are of that epic. Its plan ids are its own; plans of the same number here are other plans.

## What changes for the rows of this epic

- PLAN-07 to PLAN-09 wait for step 12 and PLAN-14 to PLAN-16 for step 7 "of `mock-becomes-the-server`". The steps are now this epic's own; without them these plans never become free.
- PLAN-10 and PLAN-13 of this epic were transferred to that one. PLAN-10: the map is built in the server (#286, #297), and each area moves to the default layout with its step. PLAN-13, the tailored scores, is not built and belongs to step 7; its archived spec here holds the owner's answers to the points 172, 173 and 176 to 178.
- `epic.md`, the resume anchor and the specs of the parked plans name `mock-becomes-the-server` as the place of these steps and have to be corrected.

## 1. The question that waits for the owner (blocks the rest of step 4)

`Catalogs.attach` and `GitPersonDirectory.attach` of the library refuse an alias with a path (at `7dded25e` of `git-document-repository`), and an alias at the root shares its repository with no other. ADR-0008 and AUN-DIR-4 place the catalogs at a path, by default `catalogs` beside the configuration area and the documents, and leave the layout to the administrator.

1. The library learns the path (recommended by the orchestrator). The request goes to the library's epic `libraries-iteration-2`, and the catalogs wait for it. It has not been filed.
2. The catalogs and the persons each get a repository of their own. ADR-0008 and the specification change; the catalogs can be cut at once.

The owner was asked several times and has not answered.

## 2. The steps that are not built

| Step | Moves from the mock to the application | Waits for |
|------|----------------------------------------|-----------|
| 4, the rest | First the catalogs (read, write, retire, import), then the persons (own entry, first login, prefill, erasure, tags): 16 scripted rows of `answers.txt`, AUN-DIR-1 to AUN-DIR-9, AUN-DP-3 | the question above |
| 5 | The document categories: list, read, revisions, diff, draft, save, submit, release, search; the Maven module `categories` | 4 |
| 6 | The AsciiDoc preview and the generated output | 5; the owner's choice of a renderer |
| 7 | SAMM with scores and tailoring | 5 |
| 8 | Threat models | 5 |
| 9 | Incident reports | 5 |
| 10 | ISMS: documents, register, a risk from a gap or a threat | 7, 8 |
| 11 | *Due*, the reports and their figures | 7 to 10 |
| 12 | The configuration with its save, the views of the content elements, the editor of the categories | 5 |
| 13 | What is left: login pages, status; `web-mock`, its README and its scenario menu go | all |

Steps 7, 8, 9 and 12 can run beside each other. Most steps are more than one plan, and each is cut when the step before it has landed. How an area moves: `doc/specification/testing.adoc`, _How an Area Moves from the Scenarios to the Application_.

## 3. What the next plans have to take with them

- **The plan of the persons** corrects `RegistryEntries.path`, which gives the person entries the path `persons`; the library refuses it (`landings/PLAN-09.md`, L3-1). It also decides how the person directory gets the clock of the application: the public factory of the library takes the system's clock, and the test server needs a fixed one.
- **The plan of the catalogs** decides whether it creates the module `categories`, whose resources hold the catalog declarations by the specification. A membership is checked against the catalogs, so they come before the persons.
- **The first-login gate** is a handler of its own; `RequestGate` and `SessionStore` get no new capability (ADR-0004).
- **Step 5** registers the schedules of the anchoring and of the expiry of drafts; neither runs today.
- **Step 12** builds three rules on `placement`: the alias of a deleted repository, the placement history with a changed `catalogs` entry, and the path of the `configuration` entry.
- **Every step** takes its members out of what the test server hides: the scenario replaces `degraded`, `repositories`, `user.name`, `rights` and `firstLoginRequired`, so the suite does not test the application's values for them.
- **Every step** compares its durations with the baseline: default target 15m 52s locally, 1222 to 1697 s on `main` for 1106 tests; sweeps 1947 to 2860 s for 1318; the reset 168.8 ms at the median, limit 300 ms.

## 4. Before a release or an installation

- **`workflow-core`**: a release of Audit Notary needs a release of it, and its version in the root POM has to follow the parent of the Git libraries.
- **Step-up in production** waits for a release of Token Sheriff after 0.9.10 and for a plan that adopts its session layer.
- **A renderer for AsciiDoc** has to be chosen and approved by the owner before step 6; whether one runs in the native image is not checked.

## 5. Wishes to the library, not filed

A public check that the allowed signers list a key; a published list of the references a clone keeps alone; the native registrations in its own JARs; a public way to give `GitPersonDirectory` a `Clock`.

## 6. Minor defects, kept in the landing records without a plan

The next plan that changes the place takes them.

- `test-server/config/audit-notary.yaml`: the groups `isms-readers` and `incident-readers` may only read, while the scripted user of `workshop` edits and approves; the user loses both when the area moves (`landings/PLAN-02.md`, L3-1).
- The list of the fixed lenses in `RailService` is held against the web app by tests only (`landings/PLAN-03.md`, L3-3).
- Neither the start nor `--validate-config` checks that a key is listed in its file of allowed signers; no test reaches a writer that opens while the service closes, nor the 10 s wait of the close (`landings/PLAN-09.md`).
- Full local end-to-end runs beside other builds fail about one test that waits for a view; CI had none (`landings/PLAN-08.md`).
- Step 0 of `/release` does not check the form of a `next-version` a version bump leaves unchanged; Step 1a refuses it later (`landings/PLAN-10.md`).
- A state of a scenario that is entered by a link and has another route for the status sends no status event (`landings/PLAN-10.md`).
- `doc/concepts/deployment.adoc` names `javax.net.debug` as a duty of the operator and not `sun.net.http.captureRules`, which may make the JDK write raw HTTP traffic; not checked (`landings/PLAN-10.md`).

## 7. Decisions of the owner that stay in force

- The test login lives in a module of its own, never in the production artifact; error states come from real causes; the web unit tests read recorded answers.
- The ratchet: an area moves whole, its reads and writes in one plan, and that plan deletes its scenarios and handlers.
- `git-directory`, `git-forms`, `snakeyaml-engine`, `dev.harrel:json-schema` and `workflow-core` are approved. The renderer is not.
- A release requires the native integration tests. `/land-spec` reads them at its merge commit; they are no required check.
