# PLAN-10: The placement map in the mock: two repositories and rights per content element

epic: configurable-content-implementation
workstream: WS-06

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

ADR-0008 places the data by a map: by default one repository for the persons and one for everything else, with rights per content element. Its first
part is the mock (_Implementation Order_, part 1), so that the web app is built against the target before the server is. The mock still has a
`directory` and twelve document repositories, with rights per repository.

## Deliverables

1. **The map in the configuration.** `placement` in the value and the schema of every configuration the mock serves, with the default layout; `rights` per content element, for `configuration` and for
   `catalogs`; the validation of the map (unknown alias, a missing element, overlapping paths, the files of `persons`) with the codes of the register. The rules on paths and on a further entry with a date are those the library has built (GDR-STORE-30, GDR-STORE-31).
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The repositories of the fixtures.** The default scenario has `persons` and `content`; every answer that names a repository names one of them. One further scenario keeps an element in a repository of its own,
   and one keeps an incident year in an earlier repository after a rollover.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **The rights of the session.** The session and every list filter by content element: a user who may read one element of a shared repository sees nothing of another, in the
   lists, the search, the Due items, the events and the rail.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
4. **The web app follows.** What it derives from a repository's alias today (the rights of a lens, the match of an event, the configuration page's rights and repositories) it takes from the content element or from the answer. The configuration page edits
   the map and says that an erased entry stays in the history when `persons` shares a repository.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
5. **The tests and the pages.** The tests of the four parts above; `testing.adoc`, `web-mock/README.adoc` and the rows of `rest-api.adoc` with a right or an alias; part 1 leaves ADR-0008's
   list of pages and its _Implementation Order_ says what is built.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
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
- The mock keeps the drift tests between its fixtures; a fixture that is generated is changed at its source.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** far above 100 files (440 files of `web-mock`, `web-app/src` and `web-e2e` name an alias of the old layout). The cut, each part green: (1) the map, the rights and their validation, with the old layout written as an explicit map; (2) one part per element that moves to `content` (SAMM, threat models, ISMS, incident reports, the document categories); (3) the persons and the catalogs; (4) the web app's configuration page.

## Owner's Choices

1. The default layout and the rights per element are the owner's decisions of 2026-12-09 ((o), (x), (y) in the closed epic `ui-extensibility`), written in ADR-0008.
2. ADR-0008 is _Accepted_ (2026-12-25), so its part 1 is built as the record states it.

## Done when

- The default scenario names the repositories `persons` and `content` only.
- A test per list, search, event stream and Due shows that a user with one element of a shared repository sees no document of another element.
- `git grep -E 'isms-core|isms-register|isms-incidents|samm-assessments' -- web-app/src web-e2e` finds nothing outside the scenario with a repository of its own.
- Each violation of the map has a state of the mock and a test.
- The default end-to-end target passes after each part, and both targets of `e2e-sweeps.yml` are `passed` at the last merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: 440 files of `web-mock`, `web-app/src` and `web-e2e` name an alias of the old layout, read at `fe938f4f`.
  - verdict: corroborated | checked_at: 9cebf7fd5153917ee0dbec2d604acb72772ebc2f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: 55 files with a narrower pattern, 56 at 12da3afd with the same one, so nothing moved since the claim was last held; the count depends on the pattern
- OBSERVED: the value of `admin-configuration.json` holds `repositories` and `rights` and no `placement`.
  - verdict: corroborated | checked_at: 9cebf7fd5153917ee0dbec2d604acb72772ebc2f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: value holds repositories and rights; none of the 48 admin-configuration*.json has placement
- HYPOTHESIS: the event stream and the session can carry the content element beside the repository — the rows of `rest-api.adoc` for `GET /api/v1/auth/session` and the events say it before the mock does.
  - verdict: unverifiable | checked_at: 9cebf7fd5153917ee0dbec2d604acb72772ebc2f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: a design question the run settles in rest-api.adoc first

## Expected Surface

- OBSERVED: `web-mock/`
- OBSERVED: `web-app/src/`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/adr/`
- OBSERVED: `doc/specification/`
- OBSERVED: `doc/concepts/`

## Dependencies and Sequencing

- Depends on: PLAN-06, PLAN-09
- Overlaps with: every plan of the mock and the web app; it runs last.
- Adjacent to: the server's repository handling and rights (part 2), the links (part 3, PLAN-19 and PLAN-06), the path-scoped signer (part 4), the move and the rollover (parts 5 and 6).

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-10-placement-map-in-the-mock.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
