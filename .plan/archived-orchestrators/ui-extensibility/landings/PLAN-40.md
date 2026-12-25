# Landing Analysis: PLAN-40 — Close the specification

epic: ui-extensibility
workstream: WS-11
pr: #212 (https://github.com/cuioss/Audit-Notary/pull/212), merged through the merge queue as `53096a99` on 2026-12-22

> Landing record for one shipped plan, the first run of `/land-spec` in this epic (lane `runbook`, model
> `claude-fable-5-2`, effort `high`). Written by the `analyze` verb from the inbox message
> `rb-40-close-the-specification-001.md`, checked against the merge commit, GitHub, CI, the progress file and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. A carrier for the warnings and the owner; the one-line fixes | shipped | `rest-api.adoc:6892-6913`, `web-app.adoc:974-976` (per the leaf); all six fixes in the diff |
| 2. Mock statements, library plan numbers, capture records | shipped | `testing.adoc:141-156` and `rest-api.adoc:312-319` (re-read); PLAN-19 and PLAN-20 in the rows; five "Not seen" rows in `screenshot-critique.adoc:185-231` |
| 3. Configuration endpoint, overtaken save, incident report | shipped | one rule in `rest-api.adoc`, the others refer; `configurable-content.adoc:1000-1041` (per the leaf) |
| 4. Configuration list, catalog declarations, logged address | shipped in the pages named; one sentence of `web-mock/README.adoc` left (L2-1); the logging measures miss one source (L3-1) | `rest-api.adoc:6013-6018`, `data-protection.adoc:233-264` (re-read) |
| 5. `land-pr.sh` refuses a pull request without a CodeRabbit review | shipped | `land-pr.sh:53-112` (re-read): failed reads refuse, an earlier head counts, label and flag as asked |

33 files, all documentation but `land-pr.sh` and its `SKILL.md`. About 11 pages are named by no deliverable: their library
links moved to `doc/requirements/`, a widening the landing message states.

## Three-Layer Analysis

One read-only `execution-context-level-3` leaf read the merge. It reported 3 majors, 9 minors and 18 infos. The
orchestrator re-read the three majors and the points marked *re-read*, kept two majors and lowered the third (L3-2). By
reading only: no build, no run of the script, no AsciiDoc validation.

**Verdict line.** Layer 1: infos only. Layer 2: one major (L2-1), one minor. Layer 3: one major (L3-1), minors. No blocker.

### Layer 1 — Specified

- Info: the Done-when counts five one-line fixes, the deliverable lists six; all six are made. The spec settles the rule
  on category entries in the pages while the mock follows with PLAN-41, so the pages run ahead until then (L3-2).

### Layer 2 — Implemented

- **L2-1 (major, re-read).** The Done-when "no page says that a category without an entry is off" is not met:
  `web-mock/README.adoc:2506` says "`enabled` is whether the configuration lists it". The line is older than the change and
  was missed. PLAN-41's prepared patch for its deliverable 5 does not touch that file.
- **L2-2 (minor, re-read).** `rest-api.adoc:312` gives `workshop`, `read-only` and `catalog-admin` for "all fourteen" and
  its "checked against" list leaves their three files out.

### Layer 3 — Correct

- **L3-1 (major, re-read). The measures against logging a query string miss Quarkus's error handler.**
  `data-protection.adoc:250-264` covers the application's own log lines, the access log and the proxy. Quarkus logs
  `HTTP Request to {uri} failed` for an unhandled exception, with `event.request().uri()`, which holds the query
  (`QuarkusErrorHandler.java:174-178`, sources of `quarkus-vertx-http` 3.40.1; which Quarkus version the project resolves
  was not determined). `audit-notary/src/main` has no exception mapper or failure handler. Trigger, once the persons
  endpoint exists: an unhandled exception on `GET /api/v1/directory/persons?q=Jane`. Effect: the typed name stands in an
  ERROR record with the access log off. No personal data is logged today, because the endpoint is not built.
- **L3-2 (leaf: major; kept as minor, re-read).** `rest-api.adoc:7041-7045` and `:6013` state the rule that every category
  has an entry; `admin-configuration.json` lists five of seven and `CategoryOverview.svelte:14-15` reads an unlisted
  category as off. This is the planned order: PLAN-41 deliverable 5 supplies both and is prepared.
- **L3-3 (minor, re-read).** `land-pr.sh:73-74` counts any CodeRabbit comment that contains the verdict sentence, also one
  that quotes it; `:99-100` reads the first 100 review threads only (older than the change).
- **L3-4 (minor, re-read).** ADR-0007 `:94-96` leaves the name and description of an organisation catalog with its
  entries, and `:99` still lists "every display descriptor (label and description per language …)" as configuration.
- **L3-5 (minor, per the leaf).** `rest-api.adoc:41-46` says the mock answers every row the server does not serve; the
  configuration content reads are answered by neither. `configuration.adoc:100-104` states GDR-DIR-9 as present, the library
  marks it as not met. `architecture-and-modules.adoc:352-355` calls the metric's `category` a document category while it
  also counts modules.
- **Info.** Point 172 twice in `rest-api.adoc`; a broken xref at `visual-design.adoc:512` (`_incident_report_requests`);
  the sentences "not built" on the add label go stale when PLAN-41 lands; the landing's remark on AUN-WEB-13.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec Done-when | the pages agree on the category entry | deviates | L2-1 |
| spec Done-when | Sonar open findings `0` | **not met as written: `unknown`** | CI skips `sonar-build` for a change without sources; the message records that the operator chose "Merge with Sonar unknown" |
| `AGENTS.md` step 6 | `coderabbit` reviewed at least once, no open thread | conforms | review at `38e68439`; `38007270` (the fix of its two findings) was seen by no reviewer |
| spec Standing Constraints | no code, mock data, message file, dependency or `project.yml` | conforms | the file list |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 5 of 5 |
| Tokens | unknown (the runbook lane measured none) |
| `landing-check` | `complete: false`: `total_tokens` and `sonar_open_new_issues` are `unknown`, both true values here |
| Review at analysis | 0 unresolved threads; the review body repeats the two inline findings (per the landing; the gate's `0` is no proof, see landings/PLAN-08.md) |
| CI at `53096a99` | green; the sweep run 51083487367 was in progress at the analysis |

The run stopped twice for the operator: the executor skew at the setup, and Sonar `unknown`. `/land-spec` has no path for a
change without sources, so PLAN-22, which is documentation only, will stop at the same point.

## Reconciliation Actions

- Row `queue/PLAN-40.json`: `staged` to `shipped` (the start was never recorded); `pr` 212, `landing`, plan id stamped.
- `epic.md`: three Open Defects and three Watches closed, two Watches and one Open Defect reduced, L3-1 and L2-1 added.
- The inbox message archived after the writes, then the pair.

## Follow-Ups

Recorded; the operator said yes to the proposals on 2026-12-22 (epic.md, Decisions):

1. L2-1 goes to PLAN-41 deliverable 5 (one sentence of `web-mock/README.adoc`), handed to that session by the operator.
2. L3-1: the sentence in `data-protection.adoc` is folded into PLAN-22 deliverable 3; with the server, an exception handler that logs the path; the code
   belongs to the successor epic beside the test that no query string is logged.
3. The sentences on the add label: PLAN-41 took them up on its own (`f17eabf2` on its branch).
4. L2-2, L3-3 to L3-5 stay in this record.
