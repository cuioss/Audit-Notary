# PLAN-06: Every hard-coded choice moves to a delivered catalog or to the document type's workflow states

epic: ui-extensibility
workstream: WS-02

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-06-choices-from-catalogs.md` and is queued as one row file, `queue/PLAN-06.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "It must be not plain text in the application but either a state or a catalog." And later
the same day: "If it is a fixed set that is usually the same it can stay an enum, especially for numbers and such." So a
choice is a workflow state, a catalog reference, or an `enum` of the category's schema with translated labels — never
a list in the application's code. PLAN-02's concept holds the rule and the inventory (read it
first, as merged); PLAN-05 made catalogs declared. This plan applies the rule to every row of the inventory as PLAN-02 decided it: the
constants `THREAT_TREATMENTS`, `STRIDE_CATEGORIES`, `MITIGATION_STATUSES` and `WORKFLOW_STATES` of
`web-app/src/lib/api/types.ts` disappear (the views read the options from the schema's `enum` or from the catalog, never
from code); every `enum` PLAN-02 turned into a catalog becomes a catalog reference (`gdr-link` with `x-catalog`); every
`enum` that stays gets its labels in both languages from the configuration — the module's complete configuration
for a module's values, the category's own files for a document category, never a message file of the release
(decision (i); the spec review's correction of 2026-12-09); the generic documents lens
filters by the states of the document type it shows; and a guard keeps literal option lists from coming back.

In a module (SAMM, threat models, incident reporting, ISMS; owner, 2026-12-09, decision (h)), the values the module's
logic turns on keep ids fixed by the module, and the code compares against those ids. Only the sets PLAN-02 marked as
*tailored by the installation* become editable catalogs. The ids are code; every label is structure (PLAN-15) and is
served from the configuration data, in the mock from its configuration-repository fixtures, never from a constant or a
message file of the release.

## Deliverables

1. **Delivered catalogs and the schemas, in the mock.** One delivered catalog per value set PLAN-02's inventory makes a
   catalog, and translated labels for every `enum` it keeps (in the mock's configuration fixtures, in the format of
   PLAN-03's configuration-format plan, never in `messages_*.properties`) — the candidates at `9a4ceb5`: threat treatment, mitigation status, STRIDE kinds and component type (threat models); triage
   categories, severity, privacy risk, response action kind, notification channel and root-cause category (incident
   reports); finding severity, risk rating and risk treatment (ISMS); service lifecycle and the protection-need level
   (service catalog); the SAMM scope subject kinds — each with the descriptor PLAN-02 defines (names and descriptions
   in en and de) and read-only where PLAN-02's concept says the method fixes it. The category schemas
   (`web-mock/src/main/resources/scenarios/data/categories-*-schema.json`, `catalog-schema-service.json`) replace each
   `enum` that became a catalog by a reference field, and every fixture document carries references there. The REST rows
   PLAN-02 wrote are implemented; a row it left out is added as `PROVISIONAL` before the mock uses it.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
2. **The views off the constants.** `views/threats/ThreatTable.svelte`, `views/threats/CountermeasureEditor.svelte`,
   `threats/model.ts`, `isms/risks.ts`, `views/isms/RiskListColumn.svelte`, `views/samm/NewScopeSheet.svelte` and every
   other user the plan's search finds read their options from the catalogs (through the form kit's pickers or the
   catalog service), compare against catalog ids where logic turns on a value (an untreated threat is
   `threat-treatment:open`, or however PLAN-02 names it), and show the descriptor; the constants are removed from
   `api/types.ts`. The countermeasure's issue ids (free text) are treated as PLAN-02's concept decides.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **States from the workflow.** `views/documents/DocumentListColumn.svelte` filters by the states of the document type
   it lists (from the request PLAN-02 specified), with their labels, instead of `WORKFLOW_STATES`; every other place
   that offers a state as a choice does the same.
   - Skills: pm-dev-frontend:javascript
   - Persona: implementer
4. **The guard and the tests.** A test (or a lint rule of the existing text-literal lint) that fails when a view, a
   form or a template offers options from a literal array in code — the plan designs it so it holds for `Select`,
   `ChoiceGroup`, `CheckboxGroup`, `SegmentedControl` and `Combobox`, names its exemptions (numeric scales, if PLAN-02
   keeps them as `enum`) and shows it red against the plan's base. The existing view, report and evaluation tests move
   to references; the reports and evaluations that count by a value (threat evaluation, risk register, incident
   figures) still compute the same figures from the mock (a test per figure that held before holds after). The
   end-to-end specs that pick or read these values are updated.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. **Documentation.** The category specifications (`doc/specification/category-*.adoc`) and the service catalog
   (`doc/specification/directory.adoc`, AUN-DIR-5) state the catalogs instead of the value lists where PLAN-02 did not
   already; `doc/specification/rest-api.adoc` examples carry references; an agreement read for any page that still lists
   a value set as plain values.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- **Re-grounded 2026-12-13 at `e44322c` (cleanup, after PLAN-18):** "the configuration repository" in the Objective means the configuration area (`configuration.adoc:8-10,76-87`); the mock fixtures stand for that area. ADR-0008 assigns the rewrite of the category specifications' repository references to PLAN-03 and the later epic (ADR-0008:432-472); AUN-DIR-4 changed (`directory.adoc:98-109`), AUN-DIR-5 did not.
- **PLAN-02's concept is the authority**, and its inventory is the scope; where this spec and the concept differ, the
  concept wins and the pull request names the difference. A value set whose stored format belongs to an external
  standard (OTM for the threat model) is changed only as the concept decided, citing the page.
- **Design skill first** (`/audit-notary-design` with its lenses) before any `.svelte` edit; the screenshot critique
  runs for the threat table and editors, the incident and ISMS forms, the documents filter.
- Every visible text is a catalogue key in both languages; data texts come from the catalogs.
- Every `/api/v1` request is a row of `rest-api.adoc` before the mock or the screen uses it.
- No dependency. **Size:** this plan likely exceeds 100 files — split into stacked pull requests by layer: the REST rows
  and the mock first, then the views, then the documentation (owner's rule of 2026-11-25); each passes lint, tests and
  coverage on its own. Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; each pull request goes to the merge
  queue only when its checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS MERGED, read at
  the provider; otherwise the plan stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- `THREAT_TREATMENTS`, `STRIDE_CATEGORIES`, `MITIGATION_STATUSES` and `WORKFLOW_STATES` no longer exist in
  `web-app/src`; a JSON walk of the mock's schemas finds no string `enum` that PLAN-02 made a catalog, and every `enum`
  that stays has a label in both languages in the configuration fixtures (a test over the schemas and the
  configuration), and no module value label is left in `messages_*.properties`.
- The guard of deliverable 4 fails at the plan's base and passes at the head; every figure test that held at the base
  holds at the head.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the declared
  end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: the four constants are used by `api/types.ts`, `isms/risks.ts`, `threats/model.ts`,
  `views/documents/DocumentListColumn.svelte`, `views/isms/RiskListColumn.svelte`,
  `views/threats/CountermeasureEditor.svelte` and `views/threats/ThreatTable.svelte` (a search at `9a4ceb5`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: All 7 named files still use the four constants (types.ts:490,1256,1262,1272; risks.ts:17,159; model.ts:19,184; DocumentListColumn.svelte:43; RiskListColumn.svelte:196; CountermeasureEditor.svelte:494; ThreatTable.svelte); one user the claim omits: test/scenarioFetch.ts:4,633 [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: the mock's category schemas hold about 20 string `enum`s (listed in PLAN-02's Claim Labels, read by a JSON
  walk at `9a4ceb5`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: 24 string enums in web-mock categories-*-schema.json, 20 in the three real categories; catalog-schema-service.json has 4 more; no change since #166 [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: `NewScopeSheet.svelte` offers the subject kinds team, service and organisation as a literal list (read by
  the decompose leaf at `9a4ceb5`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: views/samm/NewScopeSheet.svelte:47 SubjectKind team|service|organisation; literal option list :245-247 [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- HYPOTHESIS (re-grounded 2026-12-12 at `fb315d6`, cleanup: partly borne out. The mock's Java serves static JSON fixtures
  for the reports, but `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/RiskDraft.java:70` holds the threat
  treatments (`open`, `mitigated`, `accepted`) as a literal `Set.of`, used at `:252-255`; the earlier refutation of
  2026-12-11 held only for the report fixtures, and the tests `ReportsLensTest.java:156,784` use rating literals):
  the reports and evaluations count threats, risks and incidents by these literal values in the mock's Java
  (`web-mock/src/main/java/...`) as well as in the app — confirm at the mock's report fixtures and `ReportsLensTest`
  (verify-at-outline).
  - verdict: contradicted | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: yes | evidence: As a hypothesis false: the mock Java holds one literal set, RiskDraft.java:70 (re-read, used :252-255); the plan must move RiskDraft.java:70 and web-app test/scenarioFetch.ts:633 off the literals; the concept (choices-and-catalogs.adoc:353-354) says the threat-model module delivers no catalog [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- Verify-first clause: the plan re-grounds against PLAN-02's merged inventory and PLAN-05's merged catalogs before
  scoping; a row added or dropped there is followed.
  - verdict: unverifiable | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan; its premises are merged (PLAN-02 choices-and-catalogs.adoc, PLAN-05 DeclaredCatalog types.ts:172) [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]

## Expected Surface

- OBSERVED: `web-app/src/lib/api/types.ts`
- OBSERVED: `web-app/src/lib/threats/model.ts`
- OBSERVED: `web-app/src/lib/isms/risks.ts`
- OBSERVED: `web-app/src/lib/views/threats/ThreatTable.svelte`
- OBSERVED: `web-app/src/lib/views/threats/CountermeasureEditor.svelte`
- OBSERVED: `web-app/src/lib/views/threats/editors.test.ts`
- OBSERVED: `web-app/src/lib/views/isms/RiskListColumn.svelte`
- OBSERVED: `web-app/src/lib/views/samm/NewScopeSheet.svelte`
- OBSERVED: `web-app/src/lib/views/documents/DocumentListColumn.svelte`
- OBSERVED: `web-app/src/lib/views/documents/lens.test.ts`
- OBSERVED: `web-app/src/lib/test/scenarioFetch.ts`
- OBSERVED: `web-app/src/lib/threats/model.test.ts`
- OBSERVED: `web-app/src/lib/isms/risks.test.ts`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/RiskDraft.java`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/catalog-schema-service.json`
- HYPOTHESIS: `web-app/src/lib/views/threats/`, `web-app/src/lib/views/isms/`, `web-app/src/lib/views/incidents/`, `web-app/src/lib/views/reports/` (verify-at-outline: the further users of the values)
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/`
- HYPOTHESIS: `web-e2e/tests/` (verify-at-outline: the specs that pick or read these values)
- OBSERVED: `doc/specification/category-threat-models.adoc`
- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/specification/category-isms.adoc`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-05, PLAN-03
- Waits as well for the configuration-format plan cut from PLAN-03 (its implementation order's first item, decision
  (v)); the orchestrator adds that plan's id to the line above when it is staged. A module's catalogs and value labels
  are part of the module's complete configuration (decision (m)), whose format that plan builds.
- Overlaps with: PLAN-01 (`ThreatTable.svelte`, `CountermeasureEditor.svelte`, `editors.test.ts`); PLAN-08
  (`DocumentListColumn.svelte`, the mock's category schemas) — PLAN-08 runs after this plan.
- Adjacent to: the OTM format of the threat-model file (`doc/specification/category-threat-models.adoc`, AUN-TM-2) —
  changed only as PLAN-02 decided.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-06-choices-from-catalogs.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
