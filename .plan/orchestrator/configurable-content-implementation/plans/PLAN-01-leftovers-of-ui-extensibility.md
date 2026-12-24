# PLAN-01: The leftovers of `ui-extensibility`: pages that contradict each other, three texts of the tooling, a crumb and three tests

epic: configurable-content-implementation
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The epic `ui-extensibility` closed with small findings no plan carried (its `landings/PLAN-22.md` and `landings/PLAN-42.md`). This plan
fixes them in one pull request, before the pages and the lenses are changed by the plans that follow. One finding is a major: two pages
cite ADR-0006 for the layout the application follows today, and the record states the layout that is not built yet.

## Deliverables

1. **The ADRs and the pages that cite them agree.** (a) `doc/specification/configuration.adoc:27-28` and
   `doc/concepts/data-protection-and-repository-layout.adoc:99-101` describe today's layout (a repository of its own for the configuration,
   rights per repository) without citing ADR-0006 for it, and ADR-0006, _The Configuration Repository_, says that the configuration area is
   not built yet and where that is tracked (ADR-0008). (b) ADR-0006 `:146-148` ("a push by anyone else takes no effect") agrees with ADR-0007,
   _Two Writers_: an unsigned commit has no effect by itself, and its changes can come in under the next valid signature. (c) ADR-0008 and
   ADR-0009, both _Proposed_, state in their text that the owner's review is open. (d) ADR-0002 `:29` states the key of the gateway's
   vault as `local-mcp-gateway.adoc:236` and `:250-251` do: generated on the first and on every updated launch. (e) The claims about Quarkus 3.40.1 in ADR-0005,
   `authentication-and-identity.adoc:125` and `authentication.adoc:291`, `:338`, `:392`, `:399` are checked against the version the build
   resolves, and the pages name that version.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **The specifications and concepts state what holds.** (a) `rest-api.adoc:4703-4704`: AUN-IR-2 names its paths at the root of
   `document.yaml`; the layout in parts is provisional (`[#_decided_incidents]`, point 1). The difference is said, not settled. (b) `:9311` and
   `:9301-9302`: no test count and no duration without its commit and conditions; the register links `doc/development/README.adoc`. (c)
   `:6778` names no key `directory.persons.repository`, which ADR-0008 `:119-120` excludes. (d) `:7695` ("the mock ignores `q`") says
   what the mock does. (e) `configurable-content.adoc:27-30` lists what is built: also the read-only module catalog of the Catalogs lens
   (`EntryListColumn.svelte:127-135`) and the `element` query of the configuration history and difference (`config-admin.json:282-324`); it
   says of the key `rail` what the mock really serves. (f) `category-samm.adoc` (concept) `:38` shows the pinned versions in `modules/samm.yaml`,
   as `:176` and the specification do. (g) `authentication.adoc`, AUN-AUTH-2, says that rights per content element are the target of ADR-0008
   and rights per repository the state. (h) `doc/development/README.adoc`: one listing of the end-to-end suite, and the limit of 20 s of the
   measured runs (`:401`, `:555`) is explained beside today's 15 s. (i) `visual-design.adoc:812-813` and `:884-885` give the reason of the save
   key once: it is the owner's requirement. (j) `terms.adoc:276` names the exception of its own row _kind_. (k) `09-categories.adoc`, _Open
   Points_ 1, 3 and 7: a settled rule is marked as settled; no number changes. (l) `image-provenance.adoc:11-12`, `rest-api.adoc:6955` and
   `web-mock/README.adoc:2142` state the present, and the search of _No History in the Documents_ finds "as before"; its table still lists
   every line it returns. `ConfigurationAdminTest` asserts the words "who saves as before": the test follows the sentence.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
3. **The tooling of the sweeps, the release and the landing says and does one thing.** (a) The header of `.github/workflows/e2e-sweeps.yml:8-21` says that a
   release reads both results and that the three skills read both artifacts; no step of the workflow changes. (b) The shell block of
   `.claude/skills/release/SKILL.md`, Step 0, prints the results of both targets and then ends with an error when one
   `status` is not `passed`; the run of PLAN-42 declined this in its review, and with this spec it is decided. (c)
   `.claude/skills/land-spec/SKILL.md`, gate 5: the file list is read with `git -C <worktree> diff --no-renames --name-only
   origin/main...HEAD`, and an empty list does not meet the condition. (d) `/e2e-sweep-findings` says one thing about a broken run. (e)
   `web-e2e/scripts/run-shards.js` merges no report that an earlier local run with more shards left behind.
   - Skills: none
   - Persona: implementer
4. **An object the person may not read is named by its id in the crumb.** In `IsmsView.svelte`, `RisksView.svelte` and `IncidentsView.svelte` a
   refused object keeps "Loading…" as its crumb, because a refusal is no entry of `failures`; it gets its id, as an object whose read failed
   does, and is not `pending`. `visual-design.adoc:681-686` states the one rule without the exception. An assessment or a practice of a SAMM
   address that does not exist is announced as not found and does not stay `pending` (`SammView.svelte:337-349`). The comments that cite
   headings of the register by their earlier words ("Decided Provisionally with …", "part B of the lens") name today's headings.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: implementer
5. **Three end-to-end tests wait for what they read.** The one-shot reads in `web-e2e/tests/theme-readability.spec.js` (the release to be checked
   again), `web-e2e/tests/threat-models.spec.js:227` and `web-e2e/tests/navigation.spec.js:322` race the page under load; each waits with a
   retrying assertion (`expect.poll` or an assertion of the locator). No assertion becomes weaker. The 320 px test
   (`mobile.spec.js:3065-3070`) also fails when a cell inside a scroll container is clipped.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request. When the count passes it, the cut is the one _Size_ names, one part merged after the other.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every change to the look or the interaction goes through `/audit-notary-design`: its rules, its accessibility checklist and its
  screenshot critique, recorded in `doc/development/screenshot-critique.adoc`. Every text exists in English and German.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- No requirement identifier and no point number of the register changes. The workflow file changes in comments only.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 45 files; one pull request.

## Owner's Choices

1. A refused object is named by its id. The id stands in the address already, so the crumb tells nothing new, and the notice says that the
   object cannot be opened (decided with this spec).
2. Where the deadline paths of AUN-IR-2 lie stays the owner's open decision; this plan states the difference only.

## Done when

- No page cites ADR-0006 for a repository of its own for the configuration, and ADR-0006 says that the configuration area is not built yet.
- Every item (a) to (e) of deliverable 1 and (a) to (l) of deliverable 2 is met, and the pull request names the changed line of each.
- The search of `doc/development/README.adoc`, _No History in the Documents_, finds "as before" and returns only lines of the kinds its table lists.
- The block of `/release`, Step 0, run on a `sweep-result.json` with the status `failed`, and on one with `infrastructure_error`, ends with a code other than 0; with `passed` it ends with 0.
- A unit test per lens asserts that a refused object has its id as the crumb and is not `pending`.
- The changed end-to-end tests pass in the default target, and the run of `e2e-sweeps.yml` at the merge commit is `passed` for both targets.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: the lines named in deliverables 1 to 4 were read at `31463abf`; the documents, the web app and the skills are the same at `fe938f4f`, which adds the ledger only.
- OBSERVED: `ConfigurationAdminTest` reads `rest-api.adoc` and asserts the words "who saves as before" — landing of PLAN-22 of `ui-extensibility`.
- HYPOTHESIS: the mock filters the persons list by `q` — confirm at `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java:410`.
- HYPOTHESIS: `run-shards.js` can merge the report of a shard directory that this run did not use (`:261-262` clear only the directories of the run) — confirm at the merge step of the script.
- HYPOTHESIS: the three end-to-end reads are one-shot reads — confirm at the lines named in deliverable 5.

## Expected Surface

- OBSERVED: `doc/adr/`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/concepts/data-protection-and-repository-layout.adoc`
- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/concepts/terms.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/authentication.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/resources/brand/image-provenance.adoc`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/ConfigurationAdminTest.java`
- OBSERVED: `.github/workflows/e2e-sweeps.yml`
- OBSERVED: `.claude/skills/release/SKILL.md`
- OBSERVED: `.claude/skills/land-spec/SKILL.md`
- OBSERVED: `.claude/skills/e2e-sweep-findings/SKILL.md`
- OBSERVED: `web-e2e/scripts/run-shards.js`
- OBSERVED: `doc/concepts/authentication-and-identity.adoc`
- OBSERVED: `web-app/src/lib/views/isms/`
- OBSERVED: `web-app/src/lib/views/incidents/IncidentsView.svelte`
- OBSERVED: `web-app/src/lib/views/samm/`
- OBSERVED: `web-app/src/lib/api/types.ts`
- OBSERVED: `web-app/src/lib/catalogs/catalogs.ts`
- OBSERVED: `web-app/src/lib/forms/schema.ts`
- OBSERVED: `web-app/src/lib/shell/ConfirmationNotice.svelte`
- OBSERVED: `web-app/src/lib/views/catalogs/EntrySheet.svelte`
- OBSERVED: `web-app/src/lib/incidents/model.ts`
- OBSERVED: `web-e2e/tests/theme-readability.spec.js`
- OBSERVED: `web-e2e/tests/threat-models.spec.js`
- OBSERVED: `web-e2e/tests/navigation.spec.js`
- OBSERVED: `web-e2e/tests/mobile.spec.js`
- OBSERVED: `web-e2e/tests/incidents.spec.js`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-03, PLAN-05 and later in `rest-api.adoc`, the lenses and the end-to-end tests; it runs before them.
- Adjacent to: PLAN-02, which changes the server and `data-protection.adoc` only: the two may run at the same time.

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-01-leftovers-of-ui-extensibility.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
