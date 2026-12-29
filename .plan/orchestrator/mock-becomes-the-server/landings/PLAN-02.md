# Landing Analysis: PLAN-02 — The rights per content element in the application

epic: mock-becomes-the-server
workstream: WS-01
pr: #297 (https://github.com/cuioss/Audit-Notary/pull/297), merged as `177ffe22`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-02-placement-and-rights-on-the-server-001.md`, after its claims were checked against git, the pull request, the
> result files of CI and the merged code.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The rights | shipped-as-specified | `config/PolicyReader.java:183-232`, `config/RightSettings.java:46`, `security/RightsMapper.java:54-66`, `service/ContentAccess.java:56-58`; `ConfigurationLoaderTest`, `ContentAccessTest`, `SecurityTest` |
| 2. The session | shipped-as-specified | `web/SessionResource.java:50`, `testserver/ScriptedAnswers.java:147-154`; `WebApiTest`, `TestServerTest`, `WebLoginIT` |
| 3. The seed's configuration | shipped-modified | every element is placed in the repository its scripted answers name; the grant is one per group, so it differs from what several scenarios script (L1-1, L3-1) |
| 4. The tests and the pages | shipped-modified | `ContentAccessTest.sharedRepository`; the named pages say what is built, but passages on eight pages still describe the rights per repository (L2-1 to L2-8) |

The merge commit `177ffe22` (first parent `273c71f6`, 2026-12-29T02:05:10Z) changes 32 files, as the message says. Outside
the declared surface: `audit-notary/README.adoc`, `integration-tests/README.adoc`,
`integration-tests/scripts/verify-invalid-config-fails.sh` and `doc/concepts/data-protection-and-repository-layout.adoc`,
each explained by deliverable 4.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf, and the orchestrator re-read the points named below before
writing them here. The reading is by reading only: no build, no test run, no write.

- **Dispatch:** one read-only leaf per landing — reason: the landing decides who may read what, and it is the only landing of this drain.
- **Verdict:** layer 1 findings; layer 2 findings; layer 3 findings — no blocker and no major on any layer.

Re-read by the orchestrator at `177ffe22`: L1-1, L2-1 to L2-8 (each still so on `main` at `332e35dd`), L2-9, L3-1 to L3-4.
Not re-read, recorded as leads: that no test accepts a right on a document category that is no module (L2-10), and the
reader `SammReleaseView.svelte:60`.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | One grant per group can keep the scripted answers true. It cannot: scenarios script other rights for one group | checked | refutes | `test-server/config/audit-notary.yaml:51-75`; `test-server/README.adoc:185-186` states the limit |
| L1-2 | The web app can ignore the rights per element until its areas move | checked | confirms | its readers compare `right.repository`; `web-app/src/lib/access/access.ts:32` reads only whether the list is empty |
| L1-3 | The groups of the scenarios' users suffice to grant the rights per element | checked | confirms | every group is granted but `visitors`, on purpose; the limit is L1-1 |

**L1-1 in numbers**, compared by the orchestrator at `332e35dd`, with each scripted repository mapped to its element: the right
to read is the same in 4 of the 13 scenarios (`degraded`, `first-login`, `local`, `no-rights`). The seed grants more in
`catalog-admin`, `config-admin`, `empty`, `login-trouble`, `new-installation` and `release`. It grants no document category that
is no module, so `workshop`, `read-only` and `category-admin` lack `test-notes` or `meeting-minutes`. PLAN-03 filters the rail by this right.

**Layer 1 verdict:** findings — 1

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `PolicyReader.java:183-232`, `RightSettings.java:46`, `ContentAccess.java:56-58` | `ConfigurationLoaderTest.java:141-152`, `ContentAccessTest.java:65`, `SecurityTest.java:154` | none | checked |
| 2 | `SessionResource.java:50`, `ScriptedAnswers.java:147-154` | `WebApiTest.java:94`, `TestServerTest.java:166-177`, `WebLoginIT.java:61-77` | none | checked |
| 3 | both `audit-notary.yaml` | `TestServerTest.java:166-169`, `WebLoginIT`, `HealthIT` | `ReturnAddressIT.java` belongs to no deliverable: the test fix for #296, which the message discloses | checked |
| 4 | the pages | — | L2-1 to L2-8 | checked |

Pages that still describe the rights per repository:

| Finding | Place | What it says |
|---------|-------|--------------|
| L2-1 | ADR-0008:524-526 | the rights are "not built yet" |
| L2-2 | ADR-0008:578 | "The layout the application is built on, with rights per repository" |
| L2-3 | `doc/specification/mcp-server.adoc:147` | "the user's rights on the target repository" |
| L2-4 | `doc/concepts/application-architecture.adoc:259-263` | "under the reserved alias `configuration`", "a right per group and repository" |
| L2-5 | ADR-0001:35 | "mapped per repository" |
| L2-6 | ADR-0006:27 | "who may do what in which of them" |
| L2-7 | `doc/concepts/authentication-and-identity.adoc:172-174`, `doc/concepts/mcp-server.adoc:63`, `:80` | groups mapped to repositories; the message names both pages |
| L2-8 | `doc/concepts/category-isms.adoc:116` | "Coarse per repository" |

- L2-9 (info): the message gives the invalid fixture as evidence that the key `repository` is refused as `UNKNOWN_PROPERTY`. The script pins places, not codes; `ConfigurationLoaderTest.java:141` pins the code.
- L2-10 (info): no test accepts a right on a document category that is no module.

**Layer 2 verdict:** findings — 10

### Layer 3 — Correct

No case was found in which a right is granted that should not be: an unknown element, a misplaced or misspelt action and
the key `repository` are refused, and `ContentAccess` denies what no entry names.

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `test-server/config/audit-notary.yaml:66-68` | the user of `workshop`, whose group `isms-readers` may only read `isms` and `incident-reports` | the scenario scripts edit and approve there; the user loses both when the area moves | minor |
| L3-2 | `config/PolicyReader.java:188-193` | two entries of one group for one element | the actions are united without a word | info |
| L3-3 | `config/PolicyReader.java:198-232` | an unset placeholder as `element` or as an action | a second violation follows the first; the start is refused either way | info |
| L3-4 | `testserver/ScriptedAnswers.java:147-154` | a scenario switch without a new login | the session answer shows the rights of the new user, the session keeps the groups of the old one; nothing in the application asks yet | info |

**Layer 3 not shown by reading:** the 30 native integration tests, and that `rightsAfterSwitch` failed before its fix.

**Layer 3 verdict:** findings — 4

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md, Conventions | no dependency, `project.yml` untouched | conforms | no `pom.xml` and no `.github` file in the diff |
| ADR-0004 | no new capability in the login and session classes | conforms | none of the six classes is in the diff |
| AGENTS.md | nothing for tests in `audit-notary` | conforms | no profile, switch or route |
| AGENTS.md | a page is updated together with the pages that correspond | deviates | L2-1 to L2-8 |
| `architecture-and-modules.adoc` | null safety; `security` and `service` depend on `config`, not on each other | conforms | the union of the rights is `RightSettings.granted` |
| AGENTS.md | Javadoc, license header, no history in the documents | conforms | the changed classes and pages |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L2-9, L2-10 | info | `verify-invalid-config-fails.sh:54`, `ConfigurationLoaderTest.java:141` |
| L3-1 (edit and approve; the step that moves the area needs them) | minor | `test-server/config/audit-notary.yaml:66` |
| L3-2, L3-3 | info | `config/PolicyReader.java:188`, `:198` |
| L3-4 | info | `testserver/ScriptedAnswers.java:147` |

## Metrics and Anomalies

- Tokens: `unknown`; the harness measured none, so the landing check reports the message as incomplete in that one key.
- Duration: started on 2026-12-28 in the evening, merged 2026-12-29T02:05Z.
- Anomalies: #296 (PLAN-06 of the other epic) left `ReturnAddressIT` red on `main`. The native integration tests failed for it in the merge queue (run 52416744613) and on `main` (run 52417970636), but they are no required check, so it was merged; this run found it and took the fix.

## Routing and Merge Behavior

- Review: CodeRabbit reviewed `92f72e72` and verified the fixes in its threads; Sourcery did not review (quota used up). Re-read
  on 2026-12-29: `unresolved_review_threads` 0 and `review_body_findings_total` 4, both as the landing says.
  `review_body_findings_handled` 4 is **not re-verified**: the progress file has no `finding:` line. An answer to the four is on the pull request (2026-12-29T00:55:04Z).
- CI/merge: every required check green; merged through the merge queue beside PLAN-06, with a merge of `main` and no lost change.
- End-to-end at the merge commit, run 52430264775, read from both result files: default `passed` (1102 of 1102), sweeps `passed` (1310 of 1310).
- Halt-answer provenance: none.
- Sonar: the landing says `0`. The re-read is undecidable (`head_revision_unavailable`); the analysed revision is `30499adf`, the head the landing names. Not re-verified.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped `#297`
- [x] row `landing` stamped `landings/PLAN-02.md`
- [x] row `plan_marshall_plan_id` stamped `02-placement-and-rights-on-the-server`
- [x] claim verdicts of the spec persisted (claims 2 and 3 corroborated)
- [x] `epic.md` reconciled: the way, the queue annotations, the incomplete landing, watches
- [x] resume anchor updated, `queue-view.md` regenerated
- [x] message archived, then the row and the spec archived

## Follow-Ups

Routed by the profile `default` (`standards/plan-profiles/default.md`, _Handling leftovers_).

- **The right to read per scenario (L1-1)** — folded into PLAN-03, deliverable 3: the rail is filtered by it. No new surface.
- **The pages that still say "per repository" (L2-1 to L2-8)** — folded into PLAN-03, deliverable 6; its surface gains eight pages.
- **The remaining minors and infos** — kept here, no spec.
- **The native integration tests run and do not gate** — a watch, reported to the owner.
