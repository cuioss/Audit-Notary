# PLAN-14: The SAMM model in German as well as English, shown in the installation's content language; no other mixed texts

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
(`web-app/src/lib/api/client.ts:741-742`; `doc/specification/rest-api.adoc:560` and from line 2289). The German interface
therefore shows English model texts beside German labels. **There is no official German model to retrieve:** the
OWASP SAMM organisation publishes its translations as repositories `i18n-*` (Dutch, French, Italian, Czech, Russian,
Brazilian Portuguese, Spanish, Traditional Chinese; read through the GitHub API, `orgs/owaspsamm/repos`, on 2026-12-08),
none German; the core repository's `crowdin.yml` sources the translations from `/model/**/*.yml`.

**Owner decision (2026-12-08):** an own German translation of the model texts, as a separate file, marked as an
unofficial translation and licensed CC BY-SA 4.0 like the original; the model request gets a language, as the threat
recipes already have (`?lang=`, `api/client.ts:894-903`, `rest-api.adoc` from line 3391). After this plan the German
interface shows the SAMM model in German and the English one in English, and a sweep of every lens in both languages
finds no other reference text in the wrong language.

**Owner decision (2026-12-09), changing the above** (`epic.md` § Decisions (l)): "we need to differentiate (configure)
between user language and content language. Although a user is English speaking, the actual rules must be presented in
the judicial language, e.g. German in a German company." So the SAMM model is not served in the interface's language:
it is a *binding text* (PLAN-15's term) and is shown in the installation's *content language*, a setting of structure
in the `configuration` repository (decision (i)), whatever the *user language* is. The interface around it (headings,
buttons, help) stays in the user language. After this plan an English-speaking user of a German installation reads the
SAMM questions, answer options and quality criteria in German inside an English interface, and a German-speaking user
of an English installation the reverse.

## Deliverables

1. **The content language and the model request.**
   - **The setting.** `audit-notary.yaml` gains the content language as a language code (owner, 2026-12-09, decision (ae): `en` or `de` for now; the
     validation checks it against the variants that exist, so a further language later needs no change of the key; a
     language with a variant of every binding text in use is a deferred extension; the key's name is the plan's) in
     `doc/specification/configuration.adoc` (AUN-CONF-1) and its schema. It is structure (no hidden default): this plan adds the key
     to the specification, the schema and the mock's configuration fixtures, with its default, and states that the
     migration PLAN-15's ADR decides writes it; the migration itself is built by the configuration-format plan cut
     from PLAN-03, not here (owner, 2026-12-09, decision (u)). The key is shown and edited on the configuration page
     and checked by the validation (a language no pinned model version has a variant in is refused). The default is
     the plan's to propose; the pull request names it for the owner.
   - **The request.** `GET /api/v1/samm/models/{version}` answers in the content language and names the language of
     its texts in the response; the interface's language does not change it. The row in `rest-api.adoc` is updated
     (`PROVISIONAL`) BEFORE the mock and the app use it. A parameter to read another variant (a reading aid for a user
     of another language) is NOT added: the owner deferred it (2026-12-09, decision (ae)), and the specification lists
     it as a deferred extension.
   - **The app** reads the model once per content language (`getSammModel`, the SAMM store `samm/store.ts`) and no
     longer re-reads it when the user changes the interface language; the stored answers are ids and do not change.
     Every element that shows a binding text carries the content language as its `lang` attribute when it differs from
     the interface's, so that assistive technology reads it in the right language (WCAG 2.2, Success Criterion 3.1.2
     _Language of Parts_; the plan cites the page it read).
   - **Where the variants live.** `doc/specification/category-samm.adoc` states where the language variants of a
     pinned model version live (AUN-SAMM-1: `samm.yaml` pins the versions): as structure, in the configuration
     beside `samm.yaml` (owner, 2026-12-09, decision (i)); the release carries them only as the default the SAMM
     module writes when it is switched on (decision (m)), and the installation's copy is the one in use. It also states that a
     variant must carry exactly the ids of the original, and that the model is shown in the content language.
     **Who may change them** (owner, 2026-12-09, decision (ab)): the official original is read-only, and the
     validation checks the installation's copy against the release's; a translation may be edited, and the validation
     refuses an edit that changes its ids or its structure (the rule of deliverable 3). This plan specifies the rule;
     the configuration's validation of it is built by the configuration-format plan cut from PLAN-03.
   - Skills: pm-dev-frontend:javascript, pm-dev-java:java-core
   - Persona: implementer
2. **The German model.** `samm-model-v2.2.0.de.json` (the name is the plan's) beside the English file, with the same
   structure and ids, every text in German: functions, practices, streams, activities, questions, answer options,
   quality criteria, maturity levels. A glossary of the key terms is fixed first and used throughout — the app's own
   German terms where it has them (Reifegrad, Praxis, Bereich, Bewertung, Strang — the plan reads
   `messages_de.properties` and keeps one term per concept), and the glossary is in the pull request for the owner to
   read. Its NOTICE says: an unofficial German translation by the Audit Notary project of the OWASP SAMM core model
   v2.2.0, changed from the original by translation, licensed CC BY-SA 4.0, with the attribution of the original — the
   plan reads the licence's legal code (sections 3(a) attribution and 3(b) ShareAlike) and writes what it requires,
   citing it. The licence of the repository does not apply to the file (as for the English one).
   - Skills: pm-documents:ref-documentation
   - Persona: implementer
3. **A structural check of the variants.** A web-mock JUnit test: the German file has exactly the ids and the structure
   of the English one, every text field is non-empty, and no text is left equal to the English one unless it is on a
   named list of terms that stay (product names, abbreviations). This is a data check, not an integration test. It is the
   same rule the configuration's validation applies to an edited translation (decision (ab)), so the plan states the rule once in
   `category-samm.adoc` and the test and the later validation both follow that statement.
   - Skills: pm-dev-java:junit-core
   - Persona: module-tester
4. **The sweep for other mixed texts, with the browser.** With the scenario mock running, the plan walks every lens and
   its main sheets in German and in English through the browser MCP (Claude in Chrome; the owner's "verify using MCP")
   and lists every text in the wrong language, in both content languages: with the content language German, the
   binding texts are German in both interfaces and the rest follows the interface; with English, the reverse. Each
   reference text is first classified as *binding* or *interface* by PLAN-15's test, and the table records the class.
   Each mixed text is then classified: reference data the app ships (the SAMM model, the
   threat recipes, the delivered categories' texts and messages, the mock's catalog and category fixtures) is fixed in
   its data in both languages; a text a user wrote (a title, a note, an incident) stays as written; the incident report
   follows the content language by the owner's decision (t) of 2026-12-09, built by PLAN-19, not here (the table
   lists its texts and leaves them unchanged); catalog entry names per language are WS-02's (PLAN-05) and
   are named, not fixed here. Screenshots of the SAMM practice sheet and assessment in both languages, before and after,
   are in the pull request, with the sweep's table.
   - Skills: pm-documents:ref-documentation
   - Persona: implementer
5. **Documentation.** `doc/specification/category-samm.adoc` (the language variants), the REST row and the section from
   line 2289 of `rest-api.adoc`, `web-mock/README.adoc` (the two model files and their notices), and the third-party
   notices the repository keeps for bundled data if there is such a list (the plan finds it).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- **Re-grounded 2026-12-13 at `e44322c` (cleanup, after PLAN-18):** say "configuration area" where this spec says "configuration repository": the area is a path in the repository the `configuration` entry of the placement map names (`configuration.adoc:7-10,18-25`, `terms.adoc`). The top-level key table of AUN-CONF-1 is now `configuration.adoc:91-185` and has gained `placement` and `rights`; the content-language key joins it. Saving the language can also end in `409 REPOSITORY_FROZEN` (`rest-api.adoc:76-82`, PROVISIONAL). PLAN-03 rewrites the repository references of `category-samm.adoc` (ADR-0008:432-472), so this plan edits that page for the language only.
- **No integration test** (owner, 2026-12-08); verification is the browser sweep through the MCP and the structural
  data check of deliverable 3. Unit tests that the app reads the model in the content language, does not re-read it
  when the interface language changes, and sets `lang` on binding texts are code tests and are written.
- **Licence:** both model files stay CC BY-SA 4.0 with their notices; nothing of the model text is copied into a file
  under the repository's own licence (no model text in `messages_*.properties`).
- Every statement about OWASP SAMM, its licence and its translations cites the page it was read at.
- German written for readers, one term per concept (the glossary), the app's tone (the design skill's copy rules) where
  the model's wording leaves room; the meaning of a question or an answer option is never changed — when in doubt the
  English sense wins, and the place is listed for the owner.
- **Design skill** (`/audit-notary-design`) for the content-language field on the configuration page (its rules, the
  checklist and the screenshot critique), and for any SAMM view that changes beyond reading the language; the SAMM
  views' texts that are the app's own stay in the catalogues.
- **The terms are PLAN-15's** (user language, content language, binding text) and its test for a binding text; this
  plan applies them and adds none.
- No dependency. At most 100 files in the pull request. Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; the plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- With the content language German, the SAMM lens shows the model in German in the German AND the English interface;
  with English, in English in both; the interface around it follows the user language (the browser sweep's screenshots
  of the four combinations and its table in the pull request).
- The content language is in `audit-notary.yaml`, its schema, `configuration.adoc` and the mock's configuration
  fixtures with its default (the migration that writes it is specified, built later), editable on the configuration
  page, and a language without a model variant is refused.
- The structural check of deliverable 3 passes; the app's content-language tests fail at the plan's base (the model
  follows no content language) and pass at the head.
- The sweep table lists every mixed text found with its outcome; none of the reference-data rows is left open.
- The glossary and the NOTICE of the German file are in the pull request.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the declared
  end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: the model fixture's `attribution` reads "OWASP SAMM core model v2.2.0 by the OWASP SAMM project, converted
  from YAML to JSON without changes to the texts"; its licence field is CC BY-SA 4.0 — read at `9a4ceb5`.
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: cited files unchanged since fb315d6; earlier verdict stands; samm-model-v2.2.0.json:5-6
- OBSERVED: `getSammModel(version)` requests `/api/v1/samm/models/{version}` with no language (`client.ts:741-742`);
  `getThreatRecipes(lang)` sends `?lang=` (`:900-903`).
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: cited files unchanged since fb315d6; earlier verdict stands; client.ts:752-753 sends no lang
- OBSERVED (2026-12-08, GitHub API): the repositories of the `owaspsamm` organisation include `i18n-NL`, `i18n-FR`,
  `i18n-IT`, `i18n-CS`, `i18n-RU`, `i18n-pt-BR`, `i18n-es-ES`, `i18n-zh-TW` and no German one; `owaspsamm/core`
  `crowdin.yml` maps `/model/**/*.yml` to `/%two_letters_code%/%original_file_name%`.
  - verdict: unverifiable | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: web fact (GitHub API), not checkable from the repository
- OBSERVED: the interface language comes from `GET /api/v1/messages?lang=en|de`, cached per application version in
  `src/lib/i18n` (`doc/specification/web-app.adoc`, AUN-WEB-7, read at `790da05`); `audit-notary.yaml`'s top-level
  keys have no language (`doc/specification/configuration.adoc` from line 67, read at `790da05`).
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: configuration.adoc top-level key table :91-185 still has no language key (gained placement :114 and rights :119); AUN-WEB-7 unchanged
- HYPOTHESIS: the bundled schema `audit-notary.schema.json` that `configuration.adoc` names is not in the repository
  yet (a search at `790da05` found none) — the plan updates the specification and whatever the configuration page's
  model reads (`web-app/src/lib/configuration/model.ts`) (verify-at-outline).
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: configuration.adoc:91 names schema/audit-notary.schema.json as bundled; no such file in the tree
- HYPOTHESIS: the threat recipes and the delivered categories' message files already hold German texts, so the sweep
  finds the mix mainly in the SAMM model — confirm in the sweep (verify-at-outline).
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: cited files unchanged since fb315d6; earlier verdict stands; German recipe fixtures exist
- Verify-first clause: the plan re-checks for an official German SAMM translation at its start (an `i18n-DE` repository
  or a German Crowdin build); if one exists then, the plan stops and reports to the owner before translating.
  - verdict: unverifiable | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: instruction to the plan; needs a web check at the plan's start

## Expected Surface

- OBSERVED: `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.NOTICE.txt`
- HYPOTHESIS: `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.de.json`, `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.de.NOTICE.txt` (verify-at-outline: new files; the names are the plan's)
- OBSERVED: `web-mock/src/main/resources/scenarios/workshop.json`
- HYPOTHESIS: `web-mock/src/main/resources/scenarios/` (verify-at-outline: every scenario that answers the model request)
- HYPOTHESIS: `web-mock/src/test/java/de/cuioss/notary/audit/mock/SammModelVariantsTest.java` (verify-at-outline: new file)
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `web-app/src/lib/configuration/model.ts`
- OBSERVED: `web-app/src/lib/configuration/model.test.ts`
- HYPOTHESIS: `web-app/src/lib/views/configuration/ConfigurationView.svelte` (verify-at-outline: the section the field joins)
- OBSERVED: `web-mock/src/main/resources/scenarios/config-admin.json`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-app/src/lib/api/client.ts`
- OBSERVED: `web-app/src/lib/api/client.test.ts`
- OBSERVED: `web-app/src/lib/samm/store.ts`
- OBSERVED: `web-app/src/lib/samm/store.test.ts`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `web-mock/README.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-15
- Overlaps with: PLAN-05 (catalog names per language — named, not fixed here), PLAN-04 (`api/client.ts`,
  `client.test.ts`) — the gate decides.
- Adjacent to: the library requirement R2 (catalog entry names per language), sent 2026-12-08.
- Adjacent to: PLAN-15 (code and structure, the terms). This plan uses its terms *user language*, *content language*
  and *binding text*, its test for a binding text and its migration mechanism (no hidden default), so it runs after
  it. The pinned model versions and their language variants are structure of the SAMM module: `category-samm.adoc`
  states they live in the `configuration` repository beside `samm.yaml`, and the mock's two files stand for that
  repository's data.
- Adjacent to: PLAN-03 (the module settings). The content language is a setting of the installation, not of a module
  (decision (l)); PLAN-03's concept shows where it sits and does not repeat it. Not waited for.
- Adjacent to: PLAN-19 (the incident report in the content language, decision (t)) runs after this plan and uses its
  setting.
- Adjacent to: PLAN-16 (SAMM tailoring concept): touches `category-samm.adoc` after this plan; it does not change how
  the model's language is chosen.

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
