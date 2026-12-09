# PLAN-14: The SAMM model in German as well as English, served in the user's language; no other mixed texts

epic: ui-extensibility
workstream: WS-08

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-14-samm-model-in-german.md` and is queued as one row file, `queue/PLAN-14.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "Content: currently there is a mixture of German and English in some areas, at least SAMM.
Retrieve the corresponding language variants (German and English), use them completely, verify using MCP (no need
for an integration test, this is a data issue)."

**What the orchestrator found at `9a4ceb5` and on 2026-12-08.** The app's SAMM texts (practices, streams, activities,
questions, answer sets, quality criteria) come from one fixture, the English OWASP SAMM core model v2.2.0
(`web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.json`, CC BY-SA 4.0, with
`samm-model-v2.2.0.NOTICE.txt`), served by `GET /api/v1/samm/models/{version}` without a language
(`web-app/src/lib/api/client.ts:741-742`; `doc/specification/rest-api.adoc:534` and from line 2219). The German interface
therefore shows English model texts beside German labels. **There is no official German model to retrieve:** the
OWASP SAMM organisation publishes its translations as repositories `i18n-*` (Dutch, French, Italian, Czech, Russian,
Brazilian Portuguese, Spanish, Traditional Chinese; read through the GitHub API, `orgs/owaspsamm/repos`, on 2026-12-08),
none German; the core repository's `crowdin.yml` sources the translations from `/model/**/*.yml`.

**Owner decision (2026-12-08):** an own German translation of the model texts, as a separate file, marked as an
unofficial translation and licensed CC BY-SA 4.0 like the original; the model request gets a language, as the threat
recipes already have (`?lang=`, `api/client.ts:894-903`, `rest-api.adoc` from line 3278). After this plan the German
interface shows the SAMM model in German and the English one in English, and a sweep of every lens in both languages
finds no other reference text in the wrong language.

## Deliverables

1. **The request learns the language.** `GET /api/v1/samm/models/{version}` takes `lang` (`en`, `de`; English when the
   model has no text in the language asked for, as the recipes do — `rest-api.adoc` around line 3314) — the row
   updated (`PROVISIONAL`) BEFORE the mock and the app use it; the app asks in the interface's language and reads the
   model again when the language changes (`getSammModel`, the SAMM store `samm/store.ts`); the stored answers are ids and
   do not change. `doc/specification/category-samm.adoc` states where the language variants of a pinned model version
   live (AUN-SAMM-1: `samm.yaml` pins the versions): as structure, in the `configuration` repository beside `samm.yaml`
   (owner, 2026-12-09, decision (i)), never in the release. It also states that a variant must carry exactly the ids of
   the original.
   - Skills: pm-dev-frontend:javascript, pm-dev-java:java-core
   - Persona: implementer
2. **The German model.** `samm-model-v2.2.0.de.json` (the name is the plan's) beside the English file, with the same
   structure and ids, every text in German: functions, practices, streams, activities, questions, answer options,
   quality criteria, maturity levels. A glossary of the key terms is fixed first and used throughout — the app's own
   German terms where it has them (Reifegrad, Praxis, Bereich, Bewertung, Strom/Stream — the plan reads
   `messages_de.properties` and keeps one term per concept), and the glossary is in the pull request for the owner to
   read. Its NOTICE says: an unofficial German translation by the Audit Notary project of the OWASP SAMM core model
   v2.2.0, changed from the original by translation, licensed CC BY-SA 4.0, with the attribution of the original — the
   plan reads the licence's legal code (sections 3(a) attribution and 3(b) ShareAlike) and writes what it requires,
   citing it. The licence of the repository does not apply to the file (as for the English one).
   - Skills: pm-documents:ref-documentation
   - Persona: implementer
3. **A structural check of the variants.** A web-mock JUnit test: the German file has exactly the ids and the structure
   of the English one, every text field is non-empty, and no text is left equal to the English one unless it is on a
   named list of terms that stay (product names, abbreviations). This is a data check, not an integration test.
   - Skills: pm-dev-java:junit-core
   - Persona: module-tester
4. **The sweep for other mixed texts, with the browser.** With the scenario mock running, the plan walks every lens and
   its main sheets in German and in English through the browser MCP (Claude in Chrome; the owner's "verify using MCP")
   and lists every text in the wrong language. Each is classified: reference data the app ships (the SAMM model, the
   threat recipes, the delivered categories' texts and messages, the mock's catalog and category fixtures) is fixed in
   its data in both languages; a text a user wrote (a title, a note, an incident) stays as written; the incident report
   stays English (owner's earlier decision, said on the page); catalog entry names per language are WS-02's (PLAN-05) and
   are named, not fixed here. Screenshots of the SAMM practice sheet and assessment in both languages, before and after,
   are in the pull request, with the sweep's table.
   - Skills: pm-documents:ref-documentation
   - Persona: implementer
5. **Documentation.** `doc/specification/category-samm.adoc` (the language variants), the REST row and the section from
   line 2219 of `rest-api.adoc`, `web-mock/README.adoc` (the two model files and their notices), and the third-party
   notices the repository keeps for bundled data if there is such a list (the plan finds it).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- **No integration test** (owner, 2026-12-08); verification is the browser sweep through the MCP and the structural
  data check of deliverable 3. Unit tests that the app asks with `lang` and re-reads on a language change are code
  tests and are written.
- **Licence:** both model files stay CC BY-SA 4.0 with their notices; nothing of the model text is copied into a file
  under the repository's own licence (no model text in `messages_*.properties`).
- Every statement about OWASP SAMM, its licence and its translations cites the page it was read at.
- German written for readers, one term per concept (the glossary), the app's tone (the design skill's copy rules) where
  the model's wording leaves room; the meaning of a question or an answer option is never changed — when in doubt the
  English sense wins, and the place is listed for the owner.
- **Design skill** (`/audit-notary-design`) only if a view changes beyond reading the language; the SAMM views' texts
  that are the app's own stay in the catalogues.
- No dependency. At most 100 files in the pull request. Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; the plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- In the German interface the SAMM lens shows no English model text, and in the English one no German (the browser
  sweep's screenshots and table in the pull request).
- The structural check of deliverable 3 passes; the app's `lang` tests fail at `9a4ceb5` (the request has no language)
  and pass at the head.
- The sweep table lists every mixed text found with its outcome; none of the reference-data rows is left open.
- The glossary and the NOTICE of the German file are in the pull request.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the declared
  end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: the model fixture's `attribution` reads "OWASP SAMM core model v2.2.0 by the OWASP SAMM project, converted
  from YAML to JSON without changes to the texts"; its licence field is CC BY-SA 4.0 — read at `9a4ceb5`.
- OBSERVED: `getSammModel(version)` requests `/api/v1/samm/models/{version}` with no language (`client.ts:741-742`);
  `getThreatRecipes(lang)` sends `?lang=` (`:900-903`).
- OBSERVED (2026-12-08, GitHub API): the repositories of the `owaspsamm` organisation include `i18n-NL`, `i18n-FR`,
  `i18n-IT`, `i18n-CS`, `i18n-RU`, `i18n-pt-BR`, `i18n-es-ES`, `i18n-zh-TW` and no German one; `owaspsamm/core`
  `crowdin.yml` maps `/model/**/*.yml` to `/%two_letters_code%/%original_file_name%`.
- HYPOTHESIS: the threat recipes and the delivered categories' message files already hold German texts, so the sweep
  finds the mix mainly in the SAMM model — confirm in the sweep (verify-at-outline).
- Verify-first clause: the plan re-checks for an official German SAMM translation at its start (an `i18n-DE` repository
  or a German Crowdin build); if one exists then, the plan stops and reports to the owner before translating.

## Expected Surface

- OBSERVED: `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.NOTICE.txt`
- HYPOTHESIS: `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.de.json`, `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.de.NOTICE.txt` (verify-at-outline: new files; the names are the plan's)
- OBSERVED: `web-mock/src/main/resources/scenarios/workshop.json`
- HYPOTHESIS: `web-mock/src/main/resources/scenarios/` (verify-at-outline: every scenario that answers the model request)
- HYPOTHESIS: `web-mock/src/test/java/de/cuioss/notary/audit/mock/SammModelVariantsTest.java` (verify-at-outline: new file)
- OBSERVED: `web-app/src/lib/api/client.ts`
- OBSERVED: `web-app/src/lib/api/client.test.ts`
- OBSERVED: `web-app/src/lib/samm/store.ts`
- OBSERVED: `web-app/src/lib/samm/store.test.ts`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `web-mock/README.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-05 (catalog names per language — named, not fixed here), PLAN-04 (`api/client.ts`,
  `client.test.ts`) — the gate decides.
- Adjacent to: the library requirement R2 (catalog entry names per language), sent 2026-12-08.
- Adjacent to: PLAN-03 (the SAMM module's settings; the model's language may become one). Not waited for: this plan
  serves both languages, and PLAN-03's concept decides whether an installation chooses among them.
- Adjacent to: PLAN-15 (code and structure). The pinned model versions and their language variants are structure of
  the SAMM module: `category-samm.adoc` states they live in the `configuration` repository beside `samm.yaml`, and the
  mock's two files stand for that repository's data. Not waited for: the statement follows decision (i) of
  2026-12-09, and PLAN-15 cites it.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-14-samm-model-in-german.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
