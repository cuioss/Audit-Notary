# Landing Analysis: PLAN-06 — One form for every web address: `<element>/<type>/<id>`, read by one parser

epic: configurable-content-implementation
workstream: WS-03
pr: 17 parts through the merge queue, 2026-12-29 to 2026-12-30: #296 `273c71f6`, #299 `346ad20e`, #300 `f167d57a`, #301 `91d81ae0`, #302 `332e35dd`, #304 `255c21d9`, #306 `50529e2c`, #308 `951e752f`, #311 `6fc56634`, #313 `e7ba1d75`, #320 `f5c8cd1f`, #321 `eb742820`, #322 `5c7ba699`, #324 `508a76a8`, #325 `40a816f2`, #327 `49d1ddb5`, #329 `86f40a9b`

> Landing record for one shipped plan (`/land-spec`, lane `runbook`). Written by the `analyze` verb from the inbox message
> `rb-06-one-form-for-addresses-001.md`, checked against the merge commits, GitHub, the result files of CI, the lane's progress file
> (`.plan/temp/rb-06-one-form-for-addresses/progress.md`) and the spec. All line numbers are those of `86f40a9b`.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The rule and the parser | shipped-as-specified | `canonical-addresses.json` with the member `rule`; `routes.ts`, `ReturnAddresses.java` and the mock's `CanonicalAddresses.java` read it and share `web-app/src/test/return-cases.json` |
| 2. The modules' addresses | shipped-as-specified | `web-app/src/lib/modules/grammars.json`, `registry.ts` |
| 3. The document categories' addresses | shipped-as-specified | the category grammar, `DocumentsView`, `DocumentReleaseView` |
| 4. The mock's addresses | shipped-modified | the addresses moved; the drift test does not read those of a document category with their grammar (L2-1) |
| 5. The tests and the pages | shipped-modified | the pages describe the return check of a query wrongly (L3-1); the old form of a threat model stands in seven comments (L2-2); the row of ADR-0008 is removed instead of kept, because deliverable 6 built what it named |
| 6. The links to documents | shipped-as-specified | `isGdrLink` in `validate.ts` refuses the colon form; `ServedReferencesTest` walks the served answers |

The landing says 16 pull requests; its table and GitHub have 17. #323 (`f29bdc15`), one line that repaired `main` after a new snapshot of the library, is outside the plan, by the owner's decision.

## Three-Layer Analysis

Read on three layers by one read-only leaf; the orchestrator re-read the points marked "re-read" at their file and line. The reading
is **by reading, no build, no test run, no write**.

- **Dispatch:** one read-only leaf for this landing — reason: 17 merge commits with about 1,000 changed files, and a check of the login among them.
- **Verdict:** layer 1 findings (the spec contradicted itself twice); layer 2 findings (minors); layer 3 findings (minors, no blocker, no major). The check of the login is clean.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | "The return check refuses every address outside the form, the old forms among them", and "an address of the old form is not accepted" | checked | refutes | A check of the form that knows no types cannot refuse an old address that has the form. `/incidents/2026/<id>` and `/samm/payments/2026-q4` are accepted (`return-cases.json:550`, `:570`, re-read) and end on the not-found view. The owner answered "form only" to the run's question (progress file, line 15, re-read), so the condition is **superseded by that answer**, not met. The landing reports it as met. |
| L1-2 | "`canonical-addresses.json` names no type of a module" | checked | refutes | `queries.origin` (`:14`, re-read) spells the links of SAMM and of a threat model, because the value of `origin` is such a link. The parser itself knows no types. |
| L1-3 | HYPOTHESIS: the grammar of an incident's address follows from the specification of the incident reports | checked | confirms | `category-incident-reports.adoc:13` puts the year of awareness into the addresses and `rest-api.adoc:8676-8682` keeps it fixed (re-read). The exact pair `year/<year>/incident/<id>` follows from the general rule, not from that page. |

**Layer 1 verdict:** findings — 2 (L1-1, L1-2), no work follows from either

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | the three readers | `returnCases.test.ts`, two `ReturnCasesTest` | none | checked |
| 2 | `grammars.json`, `registry.ts` | `routes.test.ts`, `router-coverage.test.ts` | none | checked |
| 3 | the category grammar, the views | `lens.test.ts`, `release.test.ts` | none | checked |
| 4 | the mock's data and answers | `ServedAddressesTest` | L2-1 | checked |
| 5 | the pages, the end-to-end tests | the tests themselves | L2-2, L3-1 | checked |
| 6 | `validate.ts`, `reference.ts`, `RiskDraft.java` | `validate.test.ts`, `ServedReferencesTest` | none | checked |

**Layer 2 verdict:** findings — 3 (L2-1 to L2-3, all minor)

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-app.adoc:269-271`, `rest-api.adoc:3680`, `:4261-4262`, `:5450` (re-read) | `/isms/policy/<id>?from=v1` as the `return` of a login | The pages say that a query the route does not have is refused there. All three readers accept each of the six names of the rule on every address of the form, as `return-cases.json` and _Allowed Queries of an Address_ say. The query is ignored after the login. The pages contradict each other. | minor |
| L3-2 | `CategoryDefinitionReader.java:54-68`, `:40` (re-read) | a document type with the id `Note_v2`, a category with the id `supplier.assessment` | The validation accepts both. The address of the first cannot be written (`DocumentSheet.svelte:112-119` derives it with `formatAddress`), and a link to a document of the second is refused (`reference.ts:14`). Latent: the application serves no documents yet. Whether the library refuses such a type is not read. | minor |
| L3-3 | `ModuleRegistry.java:115-116`, `canonical-addresses.json` `rule.reserved`, `RequestGate.java:135` (re-read) | a document category with the id `q` | Its addresses do not survive a reload, because the application answers `/q/…` itself (AUN-WEB-3). `mcp` collides with the endpoint `/mcp` when that is built. Neither id is reserved. Below `/categories/` neither could happen. | minor |

The check of the login, read for a redirect to another origin, a difference between the three readers and a slow pattern: none found. `ReturnAddresses` has no new task (ADR-0004).

**Layer 3 not shown by reading:** that every address of the end-to-end tests restores its view after a reload; the list of `navigation.spec.js` was not compared with the grammars entry by entry.

**Layer 3 verdict:** findings — 3 (minor)

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec, ADR-0004 | `ReturnAddresses` keeps its task | conforms | it checks the form only |
| spec | no dependency, `.github/project.yml` untouched | conforms | no pom, package or `.github` file in the 17 diffs |
| spec | at most 100 files per pull request | conforms | the largest has 94 (#301) |
| spec | `SharedNames` keeps working with the file | conforms | it reads `segment` and `outsideShell` |
| AGENTS.md | the documents state the current design | deviates | L3-1, L2-4 |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L2-1: the drift test lets every address of an element without a module grammar pass, so an address of a document category that no parser reads is not found | minor | `ServedAddressesTest.java:188-192` (re-read) |
| L2-2: seven comments name the old form `/threat-models/{service}/new` or `/{service}/{model}/release` | minor | `ThreatModelsView.svelte:42`, `ThreatModelReleaseView.svelte:45`, `NewModelSheet.svelte:13`, `RecipeChoice.svelte:18`, `web-e2e/tests/helpers/wizard.js:6`, `threat-model-wizard.spec.js:53`, `threat-models.spec.js:48` (re-read) |
| L2-3: owner's choice 2 asks for ULIDs and no slug in an address; the run gave them to the scope Payments only. `shop`, `identity`, `organisation` and `mobile` keep `/samm/scope/shop/assessment/2026-q4` in the mock. The pages say so | minor | `web-mock/README.adoc:1286`, `rest-api.adoc:2857` (re-read) |
| L2-4: "`persons`" is named as a first segment of a web address, but it is reserved and refused; and a risk of ADR-0008 still begins "Until the links to documents have the path form" | info | `web-app.adoc:95-96`, `configurable-content.adoc:818-819`, ADR-0008, _Risks_ (re-read) |
| The detector for the colon form misses an alias with an upper-case letter, `_` or `.` and exempts four words; no such link was found | info | `ServedReferencesTest.java:62` (re-read) |
| Two comments: `<alias>/<kind>/<id>` where the first segment is the element; a section cited under another title | info | `reference.ts:5`, `:55`; `RiskDraft.java:28` (re-read) |
| The rest of the lane's residue is no defect: it is specified, or follows from "form only" | info | the inbox message, _Residue_ |

## Metrics and Anomalies

- Tokens: `unknown`; the lane measures none. It is the one missing key of the completeness check.
- Duration: setup on 2026-12-28, last merge 2026-12-30 17:52 UTC. Model `claude-fable-5-2`, effort not named, plugin 0.1.2351.
- Local end-to-end runs failed under load in single tests that pass alone, `documents.spec.js:169` among them.

## Routing and Merge Behavior

- Review: re-read with `review-gate` on 2026-12-30 at about 18:35 UTC. Unresolved threads: 0 on all 17. Findings in review bodies: 3 (#299), 1 (#300), 1 (#321), 1 (#329), none elsewhere; the progress file names the same. The landing's 1 is that of #329 and agrees. Handled: by the progress file; the gate alone cannot see it.
- CI: `integration-tests` and `Maven Build` succeeded at the last merge commits. `e2e-sweeps.yml` run 52806810478 at `86f40a9b`, result files read: sweeps 1318 of 1318, default 1106 of 1106, flaky 0.
- Sonar: 0 at the head of each pull request with code, as the lane says; not re-read.
- Halt answers: two, both the owner's by the lane's record: the return check is form only; `main` is repaired in a pull request of its own.
- Commits no reviewer saw: the landing names ten.

## Reconciliation Actions

- [x] row `status` → `shipped`; `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] the verdict of the spec's hypothesis stamped at `86f40a9b`
- [x] epic.md reconciled: the order, the watch on R7, the decision
- [x] the message archived, then the pair of PLAN-06 archived
- [x] resume anchor updated and `queue-view.md` regenerated

## Follow-Ups

Routed by the profile `default` (`standards/plan-profiles/default.md`, _Handling leftovers_).

- L3-1, L3-2, L3-3, L2-1, L2-2, L2-3 and L2-4 are reported to the operator, with the proposal of one small plan; none is staged without their word.
- The link to a person and the server's reading of a link are not built; ADR-0008, _Implementation Order_, names them.
- `mock-becomes-the-server` waited for the end of this plan.
