# Landing Analysis: PLAN-01 — The leftovers of `ui-extensibility`

epic: configurable-content-implementation
workstream: WS-01
pr: #239, merged through the merge queue as `176e9c59` on 2026-12-24 (21:03:21Z), 60 files

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-opus-5-6`, effort not named). Written by the
> `analyze` verb from the inbox message `rb-01-leftovers-of-ui-extensibility-002.md`, checked against the merge commit, GitHub, CI,
> Sonar, the progress file and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The ADRs and the pages that cite them, (a) to (e) | shipped | `configuration.adoc`, ADR-0002, 0005, 0006, 0008, 0009; the pages name Quarkus 4.0.2.1 |
| 2. The specifications and concepts, (a) to (l) | shipped | each item traced to its changed line in the diff |
| 3. The tooling of the sweeps, the release and the landing, (a) to (e) | shipped | `/release` Step 0 ends with an error for a result other than `passed`; `web-e2e/scripts/shard-output.js`; the workflow changed in comments only |
| 4. A refused object is named by its id; a SAMM address that does not exist | shipped, wider than asked | the three lenses and `SammView.svelte`; also the failure notice and the focus after a refused retry |
| 5. The end-to-end tests wait for what they read | shipped, wider than asked | the three named reads, the same pattern in nine specs, and the clipped cell at 320 px |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read
  L3-1 to L3-4 and L3-6 at their lines; the other infos are the leaf's.
- **Verdict:** layer 1 clean; layer 2 clean; layer 3 findings: three minors and infos, no blocker and no major. By reading only: no build, no test run.

### Layer 1 — Specified

The three hypotheses hold. The estimate of 45 files was low (60); each further file is explained.

### Layer 2 — Implemented

Every item traces to the diff, and the unit tests can fail. **Not shown by reading:** the clipped-cell check has no negative control in the
suite (the run says that it saw each case fail), and the claims about Elytron were not read in the sources of 4.0.2.1.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `SammView.svelte:205` | the scope is loaded; its re-read for an unlisted assessment fails (503); the person goes to a valid address of the same scope | the failure notice stays, and an unknown practice is not said as not found, until a read of the scope succeeds or the scope is left | minor |
| L3-2 | `SammView.svelte:109` | — | the comment promises a retry beside a failed read of the scope; the notice (`:436`) has none | minor |
| L3-3 | `doc/use-cases/04-samm.adoc:66, 281, 290, 299, 303`, `rest-api.adoc:2696` | — | the pages still put the version pins in `samm.yaml`, and UC-SAMM-7 gives the act to `edit` on `samm-assessments`; AUN-SAMM-1 puts them in `modules/samm.yaml` of the configuration area | minor |
| L3-4 | `DocumentsView.svelte:446` | the read of the categories fails at `/categories/<c>/<document>` | the crumb stays "Loading…", although `visual-design.adoc:681-683` states the rule for every lens. Older than this change | info |
| L3-5 | `configurable-content.adoc:41` | — | the list of what is built leaves out the switches of `categories`, which the mock and the configuration editor have | info |
| L3-6 | `application-architecture.adoc:188-189` | — | "an unsigned one never" lacks the "by itself" of ADR-0007 | info |
| L3-7 | `rest-api.adoc:9325` | — | a duration without its commit and conditions | info |
| L3-8 | `IncidentsView.svelte:121` | two loads have failed, and the retry of one is refused | the focus moves although the button stays, as the retry of the other load | info |

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Conventions | no dependency, `project.yml` untouched by #239, no history in the documents, names of `terms.adoc` | conforms | the diff; the documented search at the merge commit |
| Spec, Standing Constraints | at most 100 files; the workflow changes in comments only; no identifier or point number changes | conforms | 60 files; the diff |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | two full reviews, 8 threads resolved, two body findings answered in a comment |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 5 of 5 |
| CI at `176e9c59` | Maven Build, Integration Tests and Scorecard succeeded; the merge group as well |
| E2E Sweeps, run 51666568613 | `sweeps` `passed` 1300 of 1300; `default` `passed` 1083 of 1083; flaky 0 |
| Sonar | 0 open issues, 0 hotspots to review, read at the provider's API for the analysis of the final head `3be75d07`; the script answers `undecidable` for a merged pull request |
| Tokens | unknown; `landing-check` `complete: false` for this key alone |

- **`review-gate` counted 0 findings in the review bodies and there were 2**; it also said `all_handled` while a follow-up stood in a resolved
  thread. The run found and handled both by hand.
- **#240** (`ea9db591`), on the owner's word: Java 27 is out of `java-versions`, because Adoptium's API is offline. The Release run it started
  was skipped by its guard. The merged head of #239 was not built on Java 27.
- The commits `9033253b` and `3be75d07` were seen by no full review; `AGENTS.md` step 6 allows it.
- The run used Opus 5.6, not Fable as the hand-off says.

## Reconciliation Actions

- Row `queue/PLAN-01.json`: `running` to `shipped`, stamped with `pr` and `landing`, archived with its spec and the charter of WS-01.
- `epic.md`: the major defect of the two pages closed; the watches on `review-gate` and on Java 27 updated.
- PLAN-04: the constraint on the order of the edits is gone, because #239 is on `main`; its pages name the list _Built of this page_.
- PLAN-03: lines corrected; its tests of the mock are named one by one, so it shares `ConfigurationAdminTest` alone with PLAN-04.
- PLAN-06: one line corrected.

## Follow-Ups

Routing by the plan profile `default`, _Handling leftovers_: L3-1 to L3-8 stay in this record. Nothing is staged.

The run names three gaps of the runbook `/land-spec`, which nothing carries yet: replies in resolved threads are not read; there is no path for a
required check that an outage outside the project keeps red; the port 8081, which another process can hold, fails `RuntimeEndpointsTest`.
