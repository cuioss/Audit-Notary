# Landing Analysis: PLAN-04 — The server reads and validates the content elements

epic: configurable-content-implementation
workstream: WS-02
pr: #246, merged through the merge queue as `fd41d6e1` on 2026-12-25 (13:34:01Z), 64 files, 3,342 lines added, 491 removed

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-opus-5-6`, effort not named). Written by the
> `analyze` verb from the inbox message `rb-04-server-reads-the-configuration-format-001.md`, checked against the merge commit, GitHub, CI,
> Sonar, the result files of the sweeps and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The module registry | shipped | `config/ModuleRegistry.java`; parts, relations, settings and catalogs equal _Per Module_ of the concept |
| 2. `categories` and `content-language` | shipped | `ContentReader.java`; every refusal has a test with pointer and code |
| 3. `rail`, the module files, the warnings | shipped | `ContentReader`, `ModuleFileReader`, `DescriptorReader`, `CategoryDefinitionReader`; `Violation` has file, pointer, code and rule; `WARN` record 107 with its row |
| 4. The tests | shipped, one gap (L2-1) | `ContentRulesTest`, `EntryPointTest` (exit codes 0 and 1), the two tests of the mock |
| 5. The pages | shipped, three small faults (L2-2 to L2-4) | `configuration.adoc`, `configurable-content.adoc`, `rest-api.adoc` |
| 6. No query string in a metric | shipped | `web/QueryFreeMetrics.java`, `QueryStringMetricsTest`, AUN-DP-5 |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read L2-1 to L2-4 and L3-1 to L3-3
  at their lines in `fd41d6e1`. The infos not marked are the leaf's.
- **Verdict:** layer 1 clean; layer 2 four minors; layer 3 two minors and an info. No blocker, no major. By reading only: no build, no test run.

### Layer 1 — Specified

The premises hold. The Done-when "the 401 case fails without the change" holds for an address without a resource only: a 401 at `/api/v1/due` has its template by then and does not leak (the
landing's finding; which address leaks is not shown by reading).

### Layer 2 — Implemented

| Finding | File:line | What | Severity |
|---------|-----------|------|----------|
| L2-1 | `ModuleRegistry.java:68-73` | No test fails when an offered catalog entry (`post`, `third-party`) is dropped from the registry: `ModuleRegistryTest` asserts parts and document types only, and an extra entry in a module file is allowed. `ENTRY_MISSING` would then be silent for it | minor |
| L2-2 | `configurable-content.adoc:1059` | The defaults a module's file is written with moved from item 1 of _Implementation Order_ to the overview of content (PLAN-07). The landing says so; the spec did not ask for it | minor |
| L2-3 | `configuration.adoc:211` | "No schema file exists yet", and no step of _Implementation Order_ names the schema files any more: they have no planned home | minor |
| L2-4 | `audit-notary/README.adoc:109` | Names _Per Module_ as the place of the examples; they are in _The Complete Module Configuration_ | minor |

Info: _State of the Bootstrap_ names the member `requires` as unchecked and not the code `KIND_REQUIRED`. The texts of `FILE_NOT_FOUND` and `ID_MISMATCH` in the web app no longer fit every use of the code. The
native image with the valid configuration is not shown by reading; the integration tests at the merge commit succeeded.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `ModuleFileReader.java:244` | `labels: {}` or a misspelt field below `labels` | no violation, `--validate-config` ends with 0. _State of the Bootstrap_ does not name this as unchecked | minor |
| L3-2 | `CategoryDefinitionReader.java:55-70` | a `kinds.yaml` whose list cannot be read, together with `exclude-kinds` | beside `REQUIRED` or `TYPE` a false `UNKNOWN_KIND` for each excluded type; the Javadoc promises an empty answer | minor |
| L3-3 | `ModuleFileReader.java:127-131` | SAMM settings with `tailoring` and without `models` | the same kind of false second violation, `REFERENCE_NOT_FOUND` | info |

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Project | a comment on an external product cites its source | deviates, minor | `ConfigurationFiles.java:46` (the last key, the first document) and `:132` (an alias) |
| `AGENTS.md`, Conventions | no dependency, `project.yml` untouched, Javadoc, license header, no history | conforms | the merge diff |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | one review at `bacb8660`; the 8 findings of its body are answered in one comment |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 6 of 6 |
| CI at `fd41d6e1` | Maven Build, Integration Tests, Scorecard succeeded, `build (25)` and `build (27)` each |
| Sweeps at `fd41d6e1` (run 51793097037) | default `passed`, 1083 of 1083; sweeps `passed`, 1300 of 1300; read from both result files |
| Sonar | 0 open findings, 0 hotspots; the one finding (`java:S9068`) is `CLOSED`, `FIXED` |
| Tokens | unknown; `landing-check` `complete: false` for this key alone |

- **`review-gate` counted 0 findings in the review body and there were 8.** The run found and answered them by hand.
- `sonar read_open_issues` answers `undecidable` after the merge, because the branch is gone; the count above is from `search` and the state of the issue.
- Commits `336deb92` and `0274a499` were seen by no reviewer; `AGENTS.md` step 6 allows it.
- The diff went beyond the declared surface: `rest-api.adoc`, four category specifications, two use cases, `category-samm.adoc` and three files of `web-app`. It collided with nothing.
- Three web tests passed their limit of 15 s on the loaded machine and cost two runs; CI passes them.

## Reconciliation Actions

- Row `queue/PLAN-04.json`: `running` to `shipped`, stamped, archived with its spec.
- `epic.md`: the metrics defect closed; the watch on Java 27 retired; the watch on `review-gate` updated; a watch on the missing error texts added.

## Follow-Ups

Routing by the plan profile `default`, _Handling leftovers_:

- 14 codes have no text of their own in the web app and `KIND_REQUIRED` is not built: a watch in `epic.md`, put to the owner for PLAN-07 and PLAN-09.
- L2-1, L3-1 to L3-3 and the uncited comments: PLAN-17, on the owner's word of 2026-12-25.
- L2-2 to L2-4 stay in this record.
