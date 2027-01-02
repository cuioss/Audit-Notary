# Landing Analysis: PLAN-10 — The leftovers of the first steps, and the Git credential

epic: mock-becomes-the-server
workstream: WS-03
pr: #344 (https://github.com/cuioss/Audit-Notary/pull/344), merged as `4c7bf8c7`

> Landing record for one shipped plan, the last one of the epic. Written by the `analyze` verb from the inbox message
> `rb-10-leftovers-of-the-first-steps-001.md`, after its claims were checked against git, the pull request, the runs of
> CI and the merged code.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The Git credential | shipped-as-specified | `GitCredential`, `KeySettings.gitCredentialRef`; `credential-ref` of a repository is refused with `UNKNOWN_PROPERTY` |
| 2. The test server | shipped-as-specified | `MovableClock` with `/mock/clock`, `StreamResponse`, `report_ready` in `start.sh` |
| 3. The end-to-end waits | shipped-as-specified | nine waits in `threat-models.spec.js` take `FULL_LOAD_TIMEOUT` |
| 4. The skills and the workflow | shipped, Step 0 of `/release` stricter than asked | the version bump passes only upwards and while no Release run is under way |
| 5. The pages | shipped, one sentence corrected against the spec | ADR-0008, see L1-1 |

69 files, +1789 −224.

## Three-Layer Analysis

- **Dispatch:** inline; the production code, the skills and the pages were read by the orchestrator, the tests were not.
- **Verdict:** layer 1 one false premise of the spec, corrected by the run; layer 2 clean; layer 3 clean. No blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Evidence |
|---------|-------|---------|----------|
| L1-1 | spec, deliverable 5: the library enforces the rights per repository | false | the message cites `git-forms`, which never decides a right; ADR-0008 now gives the enforcement to the application |
| L1-2 | the timer overwrites a scripted status | confirmed | according to the message, the test failed before the fix |
| L1-3 | `start.sh` hangs with a closed output | refuted in this form | it ended with SIGPIPE, left a stale lock and ended the server; corrected |
| L1-4 | a remote that asks for a credential can be built without a new dependency | confirmed | `HttpsRemote`, `GitCredentialTransportTest` |

### Layer 2 — Implemented

The credential is read by the rules of the start and again when the repositories open; both refuse without the content and the path. The run also found that the HTTP client of the JDK logs the `Authorization` header at `DEBUG`, and keeps that logger at `INFO`.

### Layer 3 — Correct

No finding.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict |
|-------------|------|---------|
| AGENTS.md | nothing for tests in `audit-notary`; no dependency; `.github/project.yml` untouched | conforms |
| ADR-0004 | no new capability for the login and the session | conforms: no such class is changed |
| AGENTS.md | at most 100 files; no history in the documents | conforms |

## Minors kept here (no deliverable)

- Step 0 of `/release` does not check the form of a `next-version` the bump leaves unchanged; Step 1a refuses it before anything is released.
- A state of a scenario that is entered by a link and has another route for the status sends no event for it.
- `sun.net.http.captureRules` may make the JDK write raw HTTP traffic, by the reading of a review agent; `doc/concepts/deployment.adoc` names `javax.net.debug` only.
- Findings on the lane, for its own maintainers: a block of a skill runs in zsh here, where `LINES` is reserved; `build_server cancel` refuses a job of a worktree from the main checkout; a change of a skill file alone costs a full round of gates.

## Metrics and Anomalies

- Tokens: `unknown`; the landing message is incomplete in that one key.
- Duration: merged 2027-01-02T13:50Z, landing sent 14:37Z.

## Routing and Merge Behavior

- Review: 14 threads (Sourcery 10, CodeRabbit 4), all resolved. The final head had no full review; the rule accepts a review of an earlier head.
- End-to-end on `main` at `4c7bf8c7` (run 53306271988): default 1106 of 1106 in 1396 s, sweeps 1318 of 1318 in 2287 s. No flaky test.
- Native integration tests at `4c7bf8c7` (run 53306272328): `success`.
- Sonar: 0 open findings, as the landing message states it.

## Reconciliation Actions

- [x] row `status` → `shipped`, `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] `epic.md` reconciled: three watches moved to `history.md`
- [x] message archived, then the row and the spec archived

## Follow-Ups

None in this epic. The minors went to `configurable-content-implementation` with the handover.
