# Landing Analysis: PLAN-17 — The validation of a module file leaves no gap and reports no false error

epic: configurable-content-implementation
workstream: WS-02
pr: #256, merged through the merge queue as `b0d1c128` on 2026-12-25 (19:16:29Z), 18 files, 323 lines added, 96 removed

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-opus-5-6`, effort not named). Written by the
> `analyze` verb from the inbox message `rb-17-module-files-leave-no-gap-001.md`, checked against the merge commit, GitHub, CI, the library at `a865e7b` and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The labels are complete | shipped | `ModuleDeclaration.labels`, `ModuleRegistry`, `ModuleFileReader.labels`; a test for each code |
| 2. No error about a list that could not be read | shipped, widened | also `parts`, `tailoring`, the catalogs, `rail`, `rights` and the directories `categories/` and `modules/` |
| 3. The tests | shipped, one gap (L2-1) | `ContentRulesTest`; `ModuleRegistryTest` writes out the catalogs and the labels |
| 4. The sources and the pages | shipped | the two comments cite Jackson; one row in each of the two pages |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read L2-1 and L3-1 to L3-3 at their lines in `b0d1c128` and in the library at `a865e7b`.
  The rest is the leaf's.
- **Verdict:** layer 1 sound; layer 2 one minor; layer 3 three minors. No blocker, no major, and no new way found for a bad module file to pass. By reading only.

### Layer 1 — Specified

The premises hold. Registry, concept examples, module files and the mock's schemas name the same fields and values. `configuration.adoc` (_Module Files_, _Validation_) does not state the new rules: the spec left it to
PLAN-11, which did not know them.

### Layer 2 — Implemented

| Finding | File:line | What | Severity |
|---------|-----------|------|----------|
| L2-1 | `ModuleFileReader.java:188`, `:223` | no test sets `functions` or `practices` to something that is no list | minor |

The repair of `RepositoryService` belongs to no deliverable; it was needed to compile (see below).

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `CategoryDefinitionReader.java:43` | a directory `categories/<id>/` without the permission to search it | two violations "the file is missing" in place of one that says it cannot be read; the validation still fails | minor |
| L3-2 | `RepositoryService.java:88` | two entries of `repositories` with one remote | the validation accepts it, and the library (since its #236) refuses it, so the start fails with an exception | minor |
| L3-3 | `RepositoryService.java:88` | a repository with the alias `catalogs` | the same: reserved by the library since its #236 | minor |

L3-2 and L3-3 come from the library's snapshot, not from this diff. Info: the violations across label fields come in no fixed order; the older false reports the landing names (`SESSION_LIFETIME`, `FUNCTION_EMPTY`).

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Project | a comment on an external product cites a source that says it | deviates, minor | `ConfigurationFiles.java:81`: the Javadoc of `checkAccess` says less than the comment (the leaf's reading) |
| `AGENTS.md`, Conventions | no dependency, `project.yml` untouched, Javadoc, no history, terms | conforms | the merge diff |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | reviews at `2674bff1` and `3013752b`, 1 of 1 thread resolved |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 4 of 4 |
| CI at `b0d1c128` | Maven Build and Integration Tests succeeded in the merge group, Integration Tests and Scorecard on `main`; the Maven Build on `main` was still running when this was written |
| Sonar | 0 open findings by the landing message; `build / sonar-build` succeeded, the count was not re-read |
| Tokens | unknown; `landing-check` `complete: false` for this key alone |

- **A changed library snapshot broke the compilation of every branch.** `git-document-repository` #236 removed `RepositoryRegistry.find(String)`; #256 repairs it. A local build does not see it while `~/.m2` holds the older snapshot.
- `review-gate` counted 0 findings in the review body; the run counted 2.
- `persons.test.ts` passed its limit of 15 s once more on the loaded machine.

## Reconciliation Actions

- Row `queue/PLAN-17.json`: `running` to `shipped`, stamped, archived with its spec.
- `epic.md`: a watch on the library's #236 and on the web tests near their limit; the watches on R7 and on `review-gate` updated.

## Follow-Ups

- L3-2 and L3-3, with the new form of links, are in the watch on the library's #236 and are put to the owner.
- L2-1, L3-1, the comment and the sentences missing in `configuration.adoc` stay in this record.
