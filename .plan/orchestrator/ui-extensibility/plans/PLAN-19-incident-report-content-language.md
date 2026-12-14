# PLAN-19: The incident report in the content language — the generated report follows the installation's binding language, not English only

epic: ui-extensibility
workstream: WS-08

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-19-incident-report-content-language.md` and is queued as one row file, `queue/PLAN-19.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-09, decision (l)): "Although a user is English speaking, the actual rules must be presented in the
judicial language, e.g. German in a German company." In the spec review of the same day (decision (t)) the owner
applied it to the incident report: the generated report follows the installation's *content language* (PLAN-15's
term), because a notification to an authority is binding text in the sense of decision (l).

Today the report is "read on demand, by section, in English only" (`doc/concepts/category-incident-reports.adoc:263`),
a provisional decision the concept lists for the owner as open point (25) ("a generated report in English only and its
render limit", `:249`), and the server writes the prefill of a risk drawn from an incident as "English text written by
the server, as the report of an incident" (`doc/specification/rest-api.adoc:5188`). The request
`GET /api/v1/incidents/{year}/{incident}/report` (`rest-api.adoc:835`) answers the AsciiDoc of the report; the mock
answers it from 14 fixtures `incident-*-report.json` whose `adoc` is English (read at `790da05`).

After this plan the report — its headings, its fixed labels and the generated sentences — is in the content language
the installation sets (PLAN-14 adds the setting), the request says which language it answers in, and open point (25)
is answered.

## Deliverables

1. **The rule and the record.**
   - `doc/concepts/category-incident-reports.adoc`: open point (25) answered with the owner's decision (t) — the
     generated report follows the content language — and the render limit, which (25) also names, left open with its
     reason.
   - `doc/specification/category-incident-reports.adoc` (AUN-IR-1, the generated `report.adoc`): the report is generated
     in the content language. Because AUN-IR-1 requires the generation to be reproducible ("a CI check must fail when
     the committed `report.adoc` differs from a fresh generation"), the plan states which language a regeneration uses
     when the content language has changed since, as the owner decided (2026-12-09, decision (af)): the language is
     recorded with the incident when its report is first generated, a regeneration uses the recorded language, and a
     released report keeps it.
   - Texts a user wrote (titles, narrative fragments, notes) stay as written; only the generated parts follow the
     content language. A value of a module catalog or `enum` is shown with its label in the content language (the
     labels are structure, PLAN-02 / PLAN-06); where PLAN-06 has not landed yet, the plan names the raw values the
     report still shows and leaves them to PLAN-06.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The request.** The row of `GET /api/v1/incidents/{year}/{incident}/report` (`PROVISIONAL`) names the language of
   the answer; the risk prefill of `rest-api.adoc:5188` follows the same rule. The rows are updated BEFORE the mock and
   the app use them.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **The mock and the app.** The mock answers the report request in the content language its configuration fixture
   sets (PLAN-14's key): German report fixtures beside the English ones for the scenarios that show a report, or a
   generator in the mock where the plan finds one cheaper — the plan chooses and says why. The German text follows the
   app's German terms (`messages_de.properties`) and the legal terms of the sources the incident concept cites; a term
   the plan is unsure of is listed for the owner. `views/incidents/ReportPreview.svelte` marks each section with the
   report's language instead of the fixed `lang="en"`, and its notice "the report is English" (`report-english`,
   message `incidents.report.english`) names the report's language instead, in both message files (WCAG 2.2 SC
   3.1.2 _Language of Parts_, as PLAN-14 does for the SAMM model).
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core, pm-dev-frontend:javascript
   - Persona: implementer
4. **Tests.** A web-mock test that every report fixture exists in both languages with the same sections, or that the
   generator's output in German contains no English fixed label; an app test that the preview's sections carry the report's
   language and its notice names it; the browser check with the scenario mock in both content languages
   (screenshots in the pull request).
   - Skills: pm-dev-java:junit-core, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. The three incident vocabularies the concept closed are closed in the register and in the incident concept (residue of PLAN-02's landing, layer 3 major, re-read at f1013f4)
6. The web-mock README answers one question about a blank origin once (decision (ak), false claim, re-read at c5a2e85)

## Standing Constraints

- **Re-grounded 2026-12-13 at `e44322c` (cleanup):** the line cites of `rest-api.adoc` above were moved by PLAN-18 (report request row `:835`, prefill text `:5188`). ADR-0008 takes `isms-incidents-<year>` out of the default layout and replaces it by the rollover; this plan is unaffected, it changes the language of the report, not where a report lives.
- **Design skill first** (`/audit-notary-design`) before any `.svelte` edit.
- **The terms are PLAN-15's** (content language, binding text) and the setting is PLAN-14's; this plan adds neither.
- Every statement about a law or an authority's reporting form cites the page it was read at; the plan adds no legal
  statement the incident concept does not already source.
- Every `/api/v1` request is a row of `rest-api.adoc` before the mock or the screen uses it.
- No dependency. At most 100 files in the pull request (the plan changes about 25). Builds through the registered build
  server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- Open point (25) is answered in the concept; AUN-IR-1 states the content language and the language of a
  regeneration as the owner answered it.
- With the content language German, the report preview shows German generated text in both interface languages; with
  English, English; the request names its language.
- The tests of deliverable 4 pass at the head; the preview's language test fails at the plan's base (the preview fixes
  `lang="en"` and says the report is English) and passes at the head.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the declared
  end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; doc/concepts/choices-and-catalogs.adoc (lines 160-177 and 490-497) records the owner's answers of 2026-12-14: the severity of an incident and the kind of a response action are module catalogs tailored by the installation, the kind of an external party is an organisation catalog; yet the register of rest-api.adoc still lists the severity and the kind of an action among 'The lists of values are provisional' (point 22, :7599) and keeps the severity scale as an open owner question (:7750), and doc/concepts/category-incident-reports.adoc:248 repeats the open question; after the plan none of the three places lists these vocabularies as provisional or open, each names the catalog the answer fixed, and a search of the three places for the phrase 'severity scale' finds no open question; web-mock/README.adoc says in its lines 2294-2296 that a request without origin, or with an origin of blanks only, answers 422 VALIDATION with /origin REQUIRED (the handler RiskDraft.java:30 and :117 do the same), while its lines 2660-2662 give GET /api/v1/isms/risks/draft?origin= (an empty, hence blank, origin) as the example of an origin that has no key and 'is drafted from the answers of the scenario, not answered 422 REQUIRED'; after the plan the example at 2660 names an origin that no key lists and that is not blank, a search of the README for the string '?origin=' followed by a space or a backtick finds no example that claims a drafted answer, and the two sections say the same about a blank origin

## Claim Labels

- OBSERVED: "the report is read on demand, by section, in English only" (`doc/concepts/category-incident-reports.adoc:263`)
  and open point (25) "a generated report in English only and its render limit" (`:249`), read at `790da05`.
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: category-incident-reports.adoc:264 'in English only' (drifted +1), open point (25) at :249-250 (leaf read at 2bcc778)
- OBSERVED: AUN-IR-1 requires `report.adoc` to be generated reproducibly, checked in CI
  (`doc/specification/category-incident-reports.adoc:14-20`, read at `790da05`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: AUN-IR-1 at specification/category-incident-reports.adoc:13, 'generated reproducibly' :19-20 (leaf read at 2bcc778)
- OBSERVED: the mock holds 14 `incident-*-report.json` fixtures whose `adoc` is English, e.g.
  `incident-card-data-report.json` (`== Summary`, `|State |draft`), read at `790da05`.
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: 14 incident-*-report.json fixtures in web-mock scenarios/data (leaf read at 2bcc778)
- OBSERVED: `getIncidentReport` requests `/api/v1/incidents/{year}/{incident}/report` (`web-app/src/lib/api/client.ts:1021-1034`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: client.ts:1044-1049 getIncidentReport requests /api/v1/incidents/${year}/${incident}/report with optional ?at= (drifted, leaf read at 2bcc778)
- OBSERVED: `ReportPreview.svelte` states the report "is written in English whatever language the app shows" (`:17`),
  draws each section with a fixed `lang="en"` (`:72`) and shows the notice `incidents.report.english` (`:69`), read at
  `790da05`.
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: ReportPreview.svelte:17 comment, :69 incidents.report.english notice, :72 section lang=en (leaf read at 2bcc778)
- Verify-first clause: the plan re-reads PLAN-14's merged setting and PLAN-06's state at its base.
  - verdict: unverifiable | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan; nothing at origin/main to read

## Expected Surface

- OBSERVED: `doc/concepts/category-incident-reports.adoc`
- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/views/incidents/ReportPreview.svelte`
- OBSERVED: `web-app/src/lib/views/incidents/sheet.test.ts` (verify-at-outline: the test file that covers the preview)
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`
- OBSERVED: `web-e2e/tests/incidents.spec.js`

## Dependencies and Sequencing

- Depends on: PLAN-14
- Overlaps with: PLAN-10 (`web-e2e/tests/incidents.spec.js`, `web-mock/README.adoc`, the renderer the preview uses)
  and PLAN-06 (the incident module's value labels) — the gate decides.
- Adjacent to: PLAN-15 (the terms) and PLAN-02 (labels of module values are structure).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-19-incident-report-content-language.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
