# Landing Analysis: PLAN-12 — The schemas use the library's keyword for a restricted link field

epic: configurable-content-implementation
workstream: WS-07
pr: #265, merged through the merge queue as `4d654a2c` on 2026-12-26 (14:46:13Z), 76 files, 1269 lines added, 546 removed

> Landing record for one shipped plan (`/land-spec`, lane `runbook`). Written by the `analyze` verb from the inbox message
> `rb-12-catalog-keyword-of-the-library-001.md`, checked against the merge commit, GitHub, CI, the library's source (`5e1fbbf`) and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The schemas | shipped | 88 link fields moved to `gdr-catalogs` with the same names, 18 tag fields kept `x-catalog` (the leaf compared parent and merge by script) |
| 2. The form kit | shipped | `web-app/src/lib/forms/schema.ts:264-273`; the array level is not read, see L3-4 |
| 3. The tests | shipped | `SchemaKeywordsTest.java`; the leaf's own walk reaches all 106 keyword places of the mock's data |
| 4. The rows | shipped, with L3-1 and L3-3 | `rest-api.adoc`; no row waits for the libraries' PLAN-19 or PLAN-20 |
| 5. The two open points of the tags | shipped | `rest-api.adoc:287`, `:440`, `:2693-2735` |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read L1-1, L3-1 to L3-4, R-1, R-2, the CI results and the review bodies. The rest is the leaf's.
- **Verdict:** layer 1 sound with a gap (L1-1); layer 2 complete; layer 3 four minors. No blocker, no major. By reading only; no test was run again.

### Layer 1 — Specified

The five claims hold. The first counted 54 link and 6 tag places; schemas held as text add 34 and 12. No harm, because the run converted all of them.
L1-1: the library's format for a field that names a person is `gdr-person` (`git-forms.adoc`, GDR-FORMS-13). The mock's schemas, the form kit (`schema.ts:342`) and the pages use `x-person`, which the library does not know.
It is the gap this plan closed for `x-catalog`; neither this spec nor another staged one names it.

### Layer 2 — Implemented

Every deliverable and every "Done when" is met. That the walk fails at `cd9ad125` was confirmed with a walk the leaf wrote, not with JUnit.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-app/src/lib/api/client.ts:804`, `doc/use-cases/03-catalogs.adoc:161-162` | — | both still say that prefilled persons are saved in one commit; `rest-api.adoc:434` says one commit each | minor |
| L3-2 | `PersonsView.svelte:523-527` | a search of more than 128 characters | the field has no limit and the mock refuses the request; the page asks to correct marked fields, and none is marked | minor |
| L3-3 | `rest-api.adoc:2731`, `ProfileView.svelte:294-295` | a tag refusal without a position | the row says that the notice shows the refusal; the notice is the general text without a reason | minor |
| L3-4 | `web-app.adoc:272` against `:186-190` | `gdr-link` with `gdr-catalogs` on the array itself | the form gives free text where a choice is meant; stated as a limit, and no served schema has it | minor |

Info (leaf): a `$ref` with `gdr-catalogs` beside it is merged; two blanks in a search match in the mock and not in the library; `directory.adoc:80` (AUN-DIR-3) says that the own entry can be changed at any time, which the library does not allow for the name and the memberships.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Project | the documents link into the library only to its concepts and specifications | R-1, minor | `rest-api.adoc:288`, `:473`, `:2734`, `category-samm.adoc:66` link to a module's `doc/design.adoc` |
| the spec's constraint | a picture that changes is a defect | R-2, minor, declared by the run | five persons of the state `large-directory` have three-letter initials, because the library keeps initials unique; no capture was looked at |
| `AGENTS.md`, Conventions | no dependency, no history, terms, Javadoc | conforms | the merge diff (leaf) |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | reviews at `723e09f`, `34698d4`, `0845b54` and `e1f8c55`; 3 of 3 threads resolved |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 5 of 5 |
| CI at `4d654a2c` | Maven Build, Integration Tests and Scorecard succeeded; E2E Sweeps run 51963281170: default 1086 of 1086, sweeps 1304 of 1304, no flaky |
| Tokens | unknown; not reported by the lane |

- The run's statement that the mock's resources are identical at `cd9ad125` is wrong: 21 files differ (#247). The result is the same.
- `review-gate` counted 0 findings in the review bodies; there are 7, read by hand.
- The run lost many hours to agreeing the build order between sessions by message.

## Reconciliation Actions

- Row `queue/PLAN-12.json`: `staged` to `shipped` (the operator reported no start), stamped, archived with its spec.
- `epic.md`: the watch on the keyword closes; `gdr-person` becomes an open defect.
- PLAN-19: the constraint on persons names `x-person`, and the spec depends on PLAN-05 as well, as the order says.

## Follow-Ups

- L1-1 waits for the owner's word on a plan. L3-1 to L3-4, R-1 and R-2 stay in this record.
- For the owner, from the run: a bound entry's name and memberships are fixed in the library (GDR-DIR-2), while `PUT /api/v1/directory/me` changes them; prefilled persons are saved one commit each, so a later failure leaves the earlier ones saved.
