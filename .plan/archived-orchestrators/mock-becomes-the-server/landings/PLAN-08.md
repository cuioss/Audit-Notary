# Landing Analysis: PLAN-08 — The scripted answers and the tests use the pseudonyms of the library

epic: mock-becomes-the-server
workstream: WS-02
pr: #340 (https://github.com/cuioss/Audit-Notary/pull/340), merged as `619e1ace`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-08-pseudonyms-of-the-library-001.md`, after its claims were checked against git, the pull request, the runs of CI
> and the merged code.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The mock serves the form of the library | shipped-as-specified | `Pseudonyms.expand`, called for every file `ScenarioRegistry` reads; the data files are unchanged |
| 2. The unit tests of the web app read the same form | shipped-as-specified | `expandPseudonyms` and `readData` in `scenarioFetch.ts`, by the same rule |
| 3. The end-to-end tests and the tests of the mock | shipped-as-specified | `person-ids.js`, `PersonIds`, `personIds.ts`; `PSEUDONYM` matches 26 characters |
| 4. The pages | shipped-as-specified | `web-mock/README.adoc`, _The Pseudonyms of the Persons_; the row of `PUT /directory/me` in `rest-api.adoc` |

72 files, +1234 −437.

## Three-Layer Analysis

- **Dispatch:** inline; the production code of the mock, the reader of the web tests, the pages and one walk were read whole.
- **Verdict:** layer 1 clean; layer 2 clean; layer 3 clean. No finding.

### Layer 1 — Specified

| Finding | Claim | Verdict | Evidence |
|---------|-------|---------|----------|
| L1-1 | the rule of the spec, taken literally | corrected by the plan | it would have renamed `directory-person-p-2b7f10-former.json` in a `body_file`; a short form inside a longer name is left |
| L1-2 | 152 short ids in the data | corrected: 151 | the further match is no pseudonym |

### Layer 2 — Implemented

At `619e1ace` the short form stands only in the files of the mock, in the page that explains it and in the tests of the rule itself.

### Layer 3 — Correct

Two persons never share a pseudonym, and the order is kept: the expansion is a fixed prefix and the digits in upper case. Every result is valid Crockford base32, which has the digits and A to F.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict |
|-------------|------|---------|
| AGENTS.md | nothing for tests in `audit-notary` | conforms: no file of the module is changed |
| AGENTS.md | at most 100 files; no history in the documents; no dependency | conforms |

## Minors kept here (no deliverable)

- A full local end-to-end run beside other builds fails about one test, each time another one that waits for a view. `threat-models.spec.js:1060` waits with the default of 5 s after a full load, where `helpers/login.js` has `FULL_LOAD_TIMEOUT`. CI had no flaky test.
- Findings on the lane, for its own maintainers: the runbook does not name the manual dispatch of `e2e-sweeps.yml` on a branch; `sweep-result.json` says `infrastructure_error` for a failed unit test of a module built before the suite.

## Metrics and Anomalies

- Tokens: `unknown`; the landing message is incomplete in that one key.
- Duration: merged 2027-01-02T02:41Z, landing sent 03:40Z.

## Routing and Merge Behavior

- Review: 3 threads (Sourcery 2, CodeRabbit 1), all resolved.
- End-to-end on `main` at `619e1ace` (run 53237273082): default 1106 of 1106 in 1222 s, sweeps 1318 of 1318 in 2860 s. No flaky test.
- Native integration tests at `619e1ace` (run 53237273390): `success`.
- Sonar: 0 open findings, as the landing message states it.

## Reconciliation Actions

- [x] row `status` → `shipped`, `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] `epic.md` and WS-02 reconciled
- [x] message archived, then the row and the spec archived

## Follow-Ups

None.
