# Landing: PLAN-21, the leftovers of the one form for addresses

epic: configurable-content-implementation
plan: PLAN-21
lane: runbook (`21-leftovers-of-the-one-form`)
pull requests: #331 (`28fa768c`, 28 files, deliverables 1, 2 and 4), #333 (`620bb440`, 86 files, deliverable 3)
analyzed at: `620bb440`

## Verdict

Four of four deliverables are shipped, with no blocker and no major. The return check of the login accepts strictly less than before: `ReturnAddresses` is unchanged, and `q` and `mcp` joined the refused first segments. Three minors stay in this record.

## Deliverable Fidelity

| Deliverable | Verdict | Evidence |
|-------------|---------|----------|
| 1. Ids of a category and a type; `q` and `mcp` reserved | shipped; one page lags (L3-1) | `CategoryDefinitionReader.java:39`, `:53`, `:77-78`; `ModuleRegistry.java:115-116`; `canonical-addresses.json:49`; `ContentRulesTest.java:394-423`; `return-cases.json:175`, `:180` |
| 2. The drift test | shipped | `ServedAddressesTest.java:234`, `:351`, `:381` |
| 3. ULIDs of the other SAMM scopes | shipped in data, answers and links; one unit test lags (L2-1) | `SammIds.java`, `sammIds.ts`, `samm-ids.js`; the guard is in `ServedReferencesTest` |
| 4. Pages and comments | shipped | `web-app.adoc:96`, `:241-242`; `rest-api.adoc:3686`, `:4267`; ADR-0008; the seven comments |

The hypothesis "about 45 files" is refuted: deliverable 3 changed 85, so the cut of _Size_ was applied.

## Three-Layer Analysis

Read by one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. By reading: no build and no test ran. The orchestrator re-read L1-1, L2-1 and L3-1 at their lines.

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1: a type id has at most 64 characters now, but a blank category gets the type `<id>-document` and a copy `<id>-<type>`: an id of 60 characters, which the dialog accepts, gives a type the check refuses. A category id may have 128 characters for the check and 64 for the dialog and the page | minor | `rest-api.adoc:6337-6345`, `categories/model.ts:13`, `CategoryDefinitionReader.java:53`, `:77` |
| L3-1: the refusals of a new category and the codes of a draft name no reserved id, so a draft `q` or `mcp` would be created and refused later only | minor | `rest-api.adoc:6343-6345`, `:6383-6392` |
| L2-1: made-up links and request keys of one unit test still name the scopes `organisation` and `shop` | minor | `RiskDraftTest.java:42`, `:44`, `:173`, `:209`, `:434` |
| L1-2, L1-3: no Done-when covered test literals; the size was estimated too low, and `web-app/README.adoc` and `testing.adoc` were not in the surface | info | the spec |
| L3-2: the branch for an entry with `"source": "category"` is reached by its own test only since #332 | info | `ServedAddressesTest.java:107-112` |
| L3-3: a category id with a dot gets `ID_PATTERN` and the advice to add a path, which does not help | info | `LibraryRepositoryRules.java:63-64` |
| L3-4: the text for `ID_PATTERN` names the characters, not the length or the first character | info | `messages_en.properties:2212`, and German |

## Metrics and Anomalies

- Tokens: `unknown`; the lane measures none. It is the one missing key of the completeness check.
- PLAN-03 of `mock-becomes-the-server` ran beside this plan, against the order the operator chose on 2026-12-30: #332 and #335 merged between #331 and #333. It cost the lane two merges of `main` with a round of the gates each. The state at `620bb440` is consistent.
- Three local end-to-end failures passed in the next run: `threat-model-wizard.spec.js:859`, `reports.spec.js:997`, `mobile.spec.js:620`.

## Routing and Merge Behavior

- Review: re-read with `review-gate` on 2026-12-31: 0 unresolved threads and 0 body findings on both; the landing says the same. Threads: 3 (#331), 7 (#333).
- CI: `integration-tests / test` succeeded in the runs 52863784684 and 52916851167. `e2e-sweeps.yml` runs 52863784333 and 52916850732, result files read: sweeps 1318 of 1318, default 1106 of 1106, flaky 0, in both.
- Sonar: 0 open issues and hotspots on both, read by the leaf on 2026-12-31.
- Halt answers: one, on the version of the executor, answered by the owner by the lane's record.

## Reconciliation Actions

- [x] row `status` → `shipped`; `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] the verdict of the spec's hypothesis stamped
- [x] epic.md reconciled: the order, the defect on the rail, the group id `registers`, the decisions
- [x] the message archived, then the pair of PLAN-21
- [x] resume anchor updated and `queue-view.md` regenerated

## Follow-Ups

- L1-1 and L3-1 are a watch of `epic.md`: they concern the request that creates a category, which the application does not answer yet.
- L2-1 and the infos stay here; none is planned.
