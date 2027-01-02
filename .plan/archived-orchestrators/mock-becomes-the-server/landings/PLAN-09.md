# Landing Analysis: PLAN-09 — The application opens its repositories for writing

epic: mock-becomes-the-server
workstream: WS-02
pr: #342 (https://github.com/cuioss/Audit-Notary/pull/342), merged as `609c11e5`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-09-repositories-open-for-writing-001.md`, after its claims were checked against git, the pull request, the runs of
> CI, the merged code and the library at `7dded25e`.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The dependencies | shipped, with one more | `git-directory` and what it brings; `workflow-core` came with `git-forms`, approved by the owner in the run |
| 2. The settings | shipped-as-specified | `StoreReader`, `ServiceLevel`, `KeySettings`, `LibraryKeyRules`; `rfc3161` is refused as not built |
| 3. The writer | shipped-as-specified | `RepositoryService`: one `StoreWriter` per entry of the placement map over one clone per repository |
| 4. Real repositories in the test server | shipped-as-specified | `TestRepositories`, `TestKeys`, `SeedWriter`; a switch of the scenario puts every repository back |
| 5. The pages | shipped-as-specified | 11 pages; the spec named `doc/concepts/deployment.adoc`, the page is `doc/specification/deployment.adoc` |

63 files, +3093 −383.

## Three-Layer Analysis

- **Dispatch:** inline; the production code, the repositories of the test server and all pages were read by the orchestrator.
- **Verdict:** layer 1 clean; layer 2 clean; layer 3 one finding without an effect today. No blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Evidence |
|---------|-------|---------|----------|
| L1-1 | H1: the placement map becomes entries of the library's registry | confirmed | `RegistryEntries`; two writers over one clone save signed commits |
| L1-2 | H2: the native image takes the library without a registration | refuted | it needs `--initialize-at-run-time=de.cuioss.git.document` and the registration of `FileSigningKeySource` and `GitPersonDirectory` |

### Layer 2 — Implemented

Nothing is saved yet: no collection is declared, no anchoring runs and no draft expires. `configuration.adoc`, _State of the Bootstrap_, says so.

### Layer 3 — Correct

| Defect | Place | Effect | Severity |
|--------|-------|--------|----------|
| L3-1 | `RegistryEntries.path` gives the person entries the path `persons` | `GitPersonDirectory.attach` of the library refuses an alias with any path; nothing attaches it yet, so nothing fails today. The library keeps the entries in the directory `persons` of its own accord, so the path would also double it | minor now, blocks the plan of the persons |

With the empty path the library accepts the persons only in a repository that holds nothing else, because an alias at the root shares its repository with no other (ADR-0018 of the library, _Consequences_). The documented default has such a repository; the test server keeps the persons and the catalogs together in `directory`.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict |
|-------------|------|---------|
| AGENTS.md | no dependency without the owner's approval | conforms: `workflow-core` was asked for in the run |
| AGENTS.md | nothing for tests in `audit-notary` | conforms |
| AUN-GEN-4 | the application does not use JGit directly | one named exception, `NoGitCredential`, with its reason in the specification |
| AGENTS.md | at most 100 files; no history in the documents | conforms |

## Minors kept here (no deliverable)

- The Git credential of AUN-AUTH-5 is not built, as before: only a remote that asks for none can be used. `configuration.adoc` says so.
- The root POM manages the version of `workflow-core`, because OpenRewrite does not find the parent of the Git libraries; the version has to follow that parent.
- Neither the start nor `--validate-config` checks that a key is listed in its file of allowed signers.
- No test reaches a writer that opens while the service closes, nor the 10 s wait of the close.
- Wishes to the library: a public check that the allowed signers list a key; a published list of the references a clone keeps alone; the native registrations in its own JARs; a public way to give `GitPersonDirectory` a `Clock`.
- Findings on the lane, for its own maintainers: the worktree must stay untouched while a build is queued; a new library calls for an early native image and an early `-Ppre-commit`; a pull request opened early uses the wait.

## Metrics and Anomalies

- Tokens: `unknown`; the landing message is incomplete in that one key.
- Reset of real Git data: 168.8 ms at the median of 21 (limit 300 ms; PLAN-01 had 192.7 ms), as the landing message states it.
- Duration: merged 2027-01-02T01:34Z, landing sent 02:13Z.

## Routing and Merge Behavior

- Review: 4 threads of CodeRabbit, all resolved; 2 findings in a review body, handled according to the message. Sourcery refused the size.
- End-to-end on `main` at `609c11e5` (run 53230257786): default 1106 of 1106 in 1697 s, sweeps 1318 of 1318 in 2060 s. No flaky test.
- Native integration tests at `609c11e5` (run 53230257900): `success`.
- Sonar: 0 open findings, as the landing message states it.

## Reconciliation Actions

- [x] row `status` → `shipped`, `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] `epic.md` and WS-02 reconciled
- [x] message archived, then the row and the spec archived

## Follow-Ups

- **L3-1** — the plan of the persons, after the owner's answer on the path (`epic.md`, _Open Defects_).
- **`workflow-core`** — a release of Audit Notary needs a release of it (`epic.md`, _Watches_).
- **The Git credential** — before the first installation with a remote that asks for one (`epic.md`, _Watches_).
