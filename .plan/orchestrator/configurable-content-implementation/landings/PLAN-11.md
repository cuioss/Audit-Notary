# Landing Analysis: PLAN-11 — The placement record is accepted, and the incident requirements name the parts

epic: configurable-content-implementation
workstream: WS-06
pr: #252, merged through the merge queue as `8a6f1862` on 2026-12-25 (18:32:55Z), 13 files, 335 lines added, 230 removed

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-opus-5-6`, effort not named). Written by the
> `analyze` verb from the inbox message `rb-11-placement-record-and-incident-fields-001.md`, checked against the merge commit, GitHub, CI,
> the library's GDR-STORE-26 at `1f8415a` and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. ADR-0008 accepted, follows R6 as built | shipped, small faults (L3-1 to L3-5) | the section on the path-scoped signer and the frozen repository; status _Accepted_, also in `doc/README.adoc` |
| 2. The accepted risk | shipped | _Risks_: an unsigned commit is only listed, and what it changed is read |
| 3. The pages that repeat the rule | shipped, one unevenness (L3-3) | `configuration.adoc`, `rest-api.adoc`, ADR-0007, `architecture-and-modules.adoc`, and three concept pages the spec did not know |
| 4. The incident fields lie in the parts | shipped | 48 field paths of AUN-IR-1 to -3, none missing in the mock's schema (the leaf's comparison) |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read L3-1 to L3-7 at their lines in `8a6f1862` and
  against GDR-STORE-26. The rest is the leaf's.
- **Verdict:** layer 1 sound; layer 2 implemented; layer 3 minors and infos. No blocker, no major. By reading only.

### Layer 1 — Specified

The premises agree with GDR-STORE-26. The hypothesis "no further page repeats the rule" is refuted; the run found and corrected the pages. The Done-when "the AsciiDoc validation passes" is not met as written: the validator answers
`non_compliant` for some changed pages, as before the change (the run's statement, not re-run).

### Layer 2 — Implemented

Every file is explained by a deliverable or by the refuted hypothesis.

### Layer 3 — Correct

| Defect | File:line | What | Severity |
|--------|-----------|------|----------|
| L3-1 | ADR-0008:312, `configuration.adoc:872` | "reads of every element serve the last commit before the held one": the library holds branches only, a version tag on the offending commit is still read | minor |
| L3-2 | ADR-0008:293, `configuration.adoc:766` | "a root commit changes every file" of GDR-STORE-26 is missing | minor |
| L3-3 | `configuration.adoc:765`, `:873`, ADR-0007:350 | name saves, or saves and releases, as refused; `rest-api.adoc:80` and `architecture-and-modules.adoc` name the transition into review and the request of a release as well | minor |
| L3-4 | ADR-0008:332 | "A repository that holds no configuration area knows no human signer": the allowed signers hold for every repository, so a commit with the restricted key freezes that one too (by reading) | minor |
| L3-5 | ADR-0008:579 | "the path-scoped signer limits human writes to the configuration's path" beside the accepted risk of _Risks_, which an unsigned commit is | minor |
| L3-6 | `rest-api.adoc:8242` | "This point is decided and not provisional" stands in the list headed _Decided provisionally_ | minor |
| L3-7 | `deployment.adoc:124` | the library says this of narrowing by validity periods; the qualifier is lost | minor |

Info: "restricted key" without "valid" (an expired key holds nothing); no page says that the library creates no checkpoint while a branch is held, or what a hold on another branch than `main` means for the application.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Conventions | no history, terms, library links by absolute address, no dependency, `project.yml` untouched | conforms | the merge diff |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | one review at `8a206c18`, 4 of 4 threads resolved |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 4 of 4 |
| CI at `8a6f1862` | Maven Build, Integration Tests, Scorecard succeeded |
| Sonar | not measured: documents only, `sonar-build` skipped |
| Tokens | unknown; `landing-check` `complete: false` for this key alone |

- `review-gate` counted 0 findings in the review body; the run counted and handled 2.
- Three full builds failed on the 15 s limit of one web test each while the machine was loaded (`persons.test.ts` twice, `transfer.test.ts` once).

## Reconciliation Actions

- Row `queue/PLAN-11.json`: `running` to `shipped`, stamped, archived with its spec.
- `epic.md`: a watch on the web tests near their limit; the watch on `review-gate` updated.

## Follow-Ups

- L3-1 to L3-7 stay in this record (plan profile `default`, _Handling leftovers_), put to the owner because part 4 of ADR-0008 is built from this text.
