# Landing Analysis: PLAN-20 — The schemas mark a person field with the library's format

epic: configurable-content-implementation
workstream: WS-07
pr: #272, merged through the merge queue as `12da3afd` on 2026-12-26 (19:11:49Z), 25 files, 189 lines added, 93 removed

> Landing record for one shipped plan (`/land-spec`, lane `runbook`). Written by the `analyze` verb from the inbox message
> `rb-20-person-format-of-the-library-001.md`, checked against the merge commit, GitHub, CI, SonarCloud and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The schemas and the form kit | shipped | the 31 places with `x-person` before are the 31 with `gdr-person` after, compared by script; `schema.ts`, `referenceKind` |
| 2. The tests | shipped | `SchemaKeywordsTest.java`, `schema.test.ts` |
| 3. The pages | shipped, with another code than the spec names (L1-1) | the seven pages; `data-protection.adoc`, AUN-DP-5 |

## Three-Layer Analysis

- **Dispatch:** none; the orchestrator read the whole diff itself, because it is small.
- **Verdict:** layer 1 sound with one refuted hypothesis; layer 2 complete; layer 3 without a defect in the change. By reading only; no test was run again.

### Layer 1 — Specified

Five claims hold. The hypothesis is refuted: the register, the web app and the mock had the code `PSEUDONYM_UNKNOWN` for a refused person already (`rest-api.adoc:822`, `:1670`, `:2088` at the parent).
L1-1: the spec asked for `REFERENCE_NOT_FOUND`. The orchestrator's probe had searched for `x-person` and "current member" and missed the code. The run found it and kept the existing one, which is right.

### Layer 2 — Implemented

Every deliverable is met. `x-person` is left only in the two tests that refuse it. That the new rule failed on the old schemas is the run's statement.

### Layer 3 — Correct

No defect found in the change. The form reads `gdr-person` on the items of a list only, as it does for links and tags; stated in `web-app.adoc`, and no served schema has the other form.

One older defect, found by the run: signing out can end on `/` instead of `/signed-out`. `ApiClient.logout()` ends the session at the server; a read still in flight is then answered with `401`, and `refusal()` (`client.ts:1480-1484`)
navigates to the login. Seen once in a local end-to-end run under high load; the code allows it. Severity minor.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Project | the documents link into the library only to its concepts and specifications | R-1, minor | `data-protection.adoc`, AUN-DP-5, links to `git-forms/doc/design.adoc`; PLAN-12 left four such links |
| `AGENTS.md`, Conventions | no dependency, no history, terms | conforms | the merge diff |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | CodeRabbit's summary comment names a review of `6e4c242c`, the merged head, without an actionable finding; no thread |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 3 of 3 |
| CI at `12da3afd` | Maven Build, Integration Tests and Scorecard succeeded; E2E Sweeps run 51995153680: default 1086 of 1086, sweeps 1304 of 1304, no flaky |
| Sonar | 0 open issues on the pull request |
| Tokens | unknown; not reported by the lane |

## Reconciliation Actions

- Row `queue/PLAN-20.json`: `running` to `shipped`, stamped, archived with its spec.
- `epic.md`: the item on the person field closes; the race at signing out becomes a watch.

## Follow-Ups

- The race is a watch. R-1 stays in this record.
