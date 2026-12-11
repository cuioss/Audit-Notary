# PLAN-09: Every "add risk" link answers with a risk form — test first

epic: ui-extensibility
workstream: WS-06

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-09-risk-draft-for-every-origin.md` and is queued as one row file, `queue/PLAN-09.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "every time I want to add a risk, I get a 404, e.g. `/samm/organisation` →
`/isms/risks/new?origin=samm-assessments%3Aassessment%2Forganisation-2026-h1%23sm`. Make here a TDD plan for fixing
(there seems to be a missing integration test at least)."

**Cause, read by the orchestrator at `9a4ceb5`.** The address parses: `origin` matches the pattern of
`canonical-addresses.json:21`. The new-risk view (`web-app/src/lib/views/isms/RisksView.svelte:239-273`) reads
`GET /api/v1/isms/risks/draft?origin=…` (`api/client.ts:1130-1135`) and shows "not found" on `404 NOT_FOUND`. The web
mock answers that request only from a fixed table of request lines in its scenario, and the table names 12 origins
(`web-mock/src/main/resources/scenarios/workshop.json`), while the gaps the mock offers in the same scenario name about
85 (`isms-gaps-payments.json`, `isms-gaps-shop.json`, `isms-gaps-organisation.json` and the three payments variants, 13
to 15 gaps each). Every gap link outside the table, `organisation-2026-h1#sm` among them, ends in the mock's 404. The
threat links of `views/threats/ThreatTable.svelte:466` follow the same path; the table answers six threats of one model.
No test checks that a link the app draws is one the mock answers: `ProfilesTest` and `IsmsStatesTest` assert the rows
that exist, and `web-e2e/tests/isms-risks.spec.js` drives the origins of the table. The integration tests
(`integration-tests/`) run against the server, which does not implement the request yet.

After this plan every origin the app offers as "add risk" answers with a draft (or with the refusal the specification
names for it: `ORIGIN_HAS_RISK`, `ORIGIN_NOT_RELEASED`, `ORIGIN_NOT_A_GAP`, `ORIGIN_NOT_TRANSFERABLE` — never 404 for an
origin that exists), and tests written FIRST pin it.

**Folded in on 2026-12-10 (owner's word, from PLAN-10's landing, `landings/PLAN-10.md`):** the two leftovers of the
mock's AsciiDoc renderer, deliverable 6. PLAN-10 (#134, `e5c4f14`) taught `runtime/AsciiDocPreview.java` tables and
description lists and wrote the rule into `doc/specification/testing.adoc` (the _Shared fixtures_ row): a fixture the
mock renders must render without AsciiDoc source, or the construct is added. The rule is broken at `e5c4f14`: the five
`document-test-note-n9*.json` fixtures (served through `body_file` in `workshop.json:506` and `read-only.json:509`)
hold ordered lists (`. ` lines), which fall to the paragraph branch (`AsciiDocPreview.java:153`) and show as source;
the Javadoc's _Not supported_ list (`AsciiDocPreview.java:55-58`) does not name them, and `RenderedFixturesTest` checks
the incident reports only. The phone cell-width fix PLAN-10's screenshot critique found was prepared and not committed.

## Deliverables

1. **Red: the consistency test.** A web-mock JUnit test that walks every scenario, collects every origin an answer
   offers as the start of a risk (the `reference` of each gap without a `risk` in every `GET /api/v1/samm/{scope}/gaps`
   answer; the origin of each transferable threat in every threat-model answer, as `ThreatTable.svelte` builds it with
   `threatOrigin`), asks the mock for its draft in the same scenario and state, and asserts the outcome the
   specification names (`doc/specification/rest-api.adoc:1004-1010`, _ISMS Origin_ from line 5000): 200 with the gap's
   or threat's title, or the documented refusal — never 404. It fails at `9a4ceb5`, listing the unanswered origins. The
   test is written and committed red before any fix (the plan records the red run's output).
   - Skills: pm-dev-java:junit-core, pm-dev-java:java-core
   - Persona: module-tester
2. **Red: the path in a real browser.** A `web-e2e` check of the owner's path: open `/samm/organisation`, follow "add
   risk" on a gap that is not in today's table, and see the risk form prefilled from the gap — not the not-found view;
   the same for one threat of a model outside today's table. It fails at `9a4ceb5`. In
   `web-e2e/tests/isms-risks.spec.js` (or the spec the plan finds that owns the path), with the helpers of
   `web-e2e/tests/helpers/isms-risks.js`.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
3. **Green: the mock prepares the draft from its origin.** The fix the plan chooses and justifies, with the
   recommendation: a built-in handler of the mock (beside `render-asciidoc`,
   `web-mock/src/main/java/de/cuioss/notary/audit/mock/scenario/Handler.java:25`) that builds the draft from the gap or
   the threat the scenario already holds — title, description, owner and treatment as the specification's example shows —
   and keeps the explicit table rows as overrides for the refusals and the tested special cases. Completing the table by
   hand is the fallback, chosen only with a reason, because a new gap would break it again. Every scenario that offers
   gaps or threats is covered; the read-only and no-rights scenarios keep their `403`.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
4. **The same defect class elsewhere.** The plan searches for other links the app draws from an answer whose target
   request the mock answers only from a fixed table (for example the address of a gap's practice, the "open risk" of
   `ORIGIN_HAS_RISK`, the links of the Due lens, report rows that open an entry), extends the consistency test of
   deliverable 1 to each one it finds, or names each with the reason it is safe. The pull request lists what it checked.
   - Skills: pm-dev-java:junit-core
   - Persona: module-tester
5. **Documentation.** `web-mock/README.adoc` (the new built-in handler, its inputs, and that a scenario's explicit row
   overrides it), `doc/specification/testing.adoc` (the consistency test: every link the app draws from a mock answer is
   one the mock answers; and the server-side integration test of the draft request, named for the plan that builds the
   request on the server — the owner accepted the mock's test and the browser test in its place for now, 2026-12-09,
   decision (ag)), the row of the draft request in `doc/specification/rest-api.adoc` if the mock's behaviour adds
   anything to it.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
6. **The AsciiDoc renderer's leftovers from PLAN-10 — test first.** (a) Red: `AsciiDocPreviewTest` gains an ordered
   list case (`. ` items, the shape of the n9 bodies), and `RenderedFixturesTest` is widened from the incident reports
   to every AsciiDoc source the mock renders — every `body_file` fixture whose AsciiDoc field a view previews through
   `render-asciidoc`, the n9 test notes among them — and asserts no source construct survives (`|===`, `[cols=`, `::`,
   and a line starting with `. `); both fail at `e5c4f14`. (b) Green: `AsciiDocPreview` renders an ordered list as
   `<ol>` (citing the Asciidoctor page on ordered lists), still escaping the whole source first, and its TypeScript
   twin `web-app/src/lib/test/scenarioFetch.ts` follows with the same cases in `scenarioFetch.test.ts`. The Javadoc's
   _Not supported_ list and `web-mock/README.adoc` also name the two silent limits the landing found: text before the
   first `|` of a table row is dropped, and an escaped pipe `\|` splits the cell. (c) The phone cell width, through the
   design skill: in `web-app/src/lib/forms/RenderedHtml.svelte` the `th`/`td` keep `min-inline-size: 7ch` and an
   inline-end padding of `var(--space-2)` (instead of `--space-3`), so a short column such as a status is not shrunk to
   a letter on a 390 px page; check the padding is logical (`padding-block`/`padding-inline`), not the physical
   shorthand today's rule uses. The screenshot critique runs for one incident report preview at 390 px and 1024 px,
   light and dark.
   - Skills: pm-dev-java:junit-core, pm-dev-java:java-core, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer

## Standing Constraints

- **Test first.** Deliverables 1 and 2 are committed and shown red before deliverable 3; the pull request shows the
  red runs and the green ones.
- **Today's link format** (owner, 2026-12-09, decision (ai)): the fix works with the origins as the app draws them at
  the plan's base (`samm-assessments:assessment/…#…`); it does not wait for the REST-style form of decision (z), which
  the later topology epic builds.
- The specification is the authority for the answers (`rest-api.adoc`, the draft row and _ISMS Origin_); a mismatch the
  plan finds between the specification, the mock and the app is reported, not guessed.
- Design skill (`/audit-notary-design`) for deliverable 6 (c) and for any other view change; the risk-draft fix is
  expected to stay in the mock.
- **Size.** Six deliverables: the owner chose on 2026-12-10 to fold PLAN-10's leftovers in here rather than stage a
  plan of their own; deliverable 6 shares the module, the test style and the two documents with deliverables 1 to 5.
- No dependency. At most 100 files in the pull request. Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; the plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- The consistency test fails at `9a4ceb5` (it names `samm-assessments:assessment/organisation-2026-h1#sm` among the
  unanswered origins) and passes at the head; the end-to-end check fails at `9a4ceb5` and passes at the head.
- No origin offered by any scenario answers 404 (the consistency test's population is reported: scenarios, gap
  answers, threat answers, origins checked).
- The existing `ProfilesTest`, `IsmsStatesTest` and `isms-risks.spec.js` hold at the head.
- The web-mock tests and the declared end-to-end subset pass; the sweeps are left to CI after the merge, and the pull
  request says so.
- The ordered-list case and the widened fixture test fail at `e5c4f14` and pass at the head; the test-note document
  of the workshop scenario previews its list as a list; the hostile-source tests of `render-asciidoc` hold.
- A table in the incident report preview at 390 px keeps every column at least seven characters wide (screenshot in
  the pull request).
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `canonical-addresses.json:21` admits the owner's `origin`; `:58` admits `origin` on `/isms/risks/new`.
  - verdict: corroborated | checked_at: dd2c0b3 | by: ui-extensibility/analyze | rescoped: n/a | evidence: canonical-addresses.json:21 admits origin ids [A-Za-z0-9][A-Za-z0-9._-]{0,127}#...{0,63}; RiskDraft DOCUMENT/FRAGMENT and the TS twin carry the same patterns (read at dd2c0b3)
- OBSERVED: `workshop.json` answers the draft request for 12 origins; the gap answers of the same scenario offer about
  85 gap references without a risk — counted by a script over the scenario and the six `isms-gaps-*.json` files at
  `9a4ceb5`.
  - verdict: unverifiable | checked_at: dd2c0b3 | by: ui-extensibility/analyze | rescoped: n/a | evidence: the 12 keyed draft rows of workshop.json (4329-4445) and the static keyless 422 are read at the base; the 'about 85 gap references' count was not re-measured by reading
- OBSERVED: `ProfilesTest.java:1418-1419` asserts `ORIGIN_NOT_RELEASED` for `payments-2026-q4#sm` and
  `ORIGIN_NOT_A_GAP` for `organisation-2026-h1#sb`; no test walks the offered origins.
  - verdict: corroborated | checked_at: dd2c0b3 | by: ui-extensibility/analyze | rescoped: n/a | evidence: ProfilesTest.java:1418-1419 asserts ORIGIN_NOT_RELEASED for payments-2026-q4#sm and ORIGIN_NOT_A_GAP for organisation-2026-h1#sb, read at dd2c0b3
- OBSERVED: `integration-tests/` holds `CsrfIT`, `HealthIT`, `LogoutIT`, `ReturnAddressIT`, `WebAppServingIT`,
  `WebLoginIT`; neither `audit-notary/src` nor `integration-tests/src` names the draft request.
  - verdict: corroborated | checked_at: dd2c0b3 | by: ui-extensibility/analyze | rescoped: n/a | evidence: git grep for risks/draft finds nothing in integration-tests at the base or at dd2c0b3
- HYPOTHESIS: the threat-model answers offer transferable threats beyond the six of the table — confirm at the
  threat-model fixtures (verify-at-outline).
  - verdict: corroborated | checked_at: dd2c0b3 | by: ui-extensibility/analyze | rescoped: n/a | evidence: 14 transferable threats over the six threat models (payment T-01 T-02 T-09, identity T-01..T-03, portal T-01 T-02 T-06, db T-05, reporting T-04, notification T-01..T-03), more than the six keyed rows
- Verify-first clause: the plan re-reads the scenario files and the draft handling at its base; if the table was
  completed meanwhile, the tests are still written and the fix is re-scoped.

## Expected Surface

- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/scenario/Handler.java`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java`
- HYPOTHESIS: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/RiskDraft.java` (verify-at-outline: new file; the name is the plan's)
- OBSERVED: `web-mock/src/main/resources/scenarios/workshop.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/read-only.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/empty.json`
- HYPOTHESIS: `web-mock/src/test/java/de/cuioss/notary/audit/mock/RiskOriginsTest.java` (verify-at-outline: new file; the name is the plan's)
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/IsmsStatesTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/ProfilesTest.java`
- OBSERVED: `web-e2e/tests/isms-risks.spec.js`
- OBSERVED: `web-e2e/tests/helpers/isms-risks.js`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/specification/rest-api.adoc` [append]
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreview.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreviewTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/RenderedFixturesTest.java`
- OBSERVED: `web-app/src/lib/test/scenarioFetch.ts`
- OBSERVED: `web-app/src/lib/test/scenarioFetch.test.ts`
- OBSERVED: `web-app/src/lib/forms/RenderedHtml.svelte`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-06 (the threat and ISMS fixtures of the mock) — the gate decides. Deliverable 6 adds
  `RenderedHtml.svelte` and `scenarioFetch.ts`, which other web-app plans may touch — the gate decides.
- Adjacent to: the server's implementation of the draft request (not built); the integration test of the server comes
  with it.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-09-risk-draft-for-every-origin.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
