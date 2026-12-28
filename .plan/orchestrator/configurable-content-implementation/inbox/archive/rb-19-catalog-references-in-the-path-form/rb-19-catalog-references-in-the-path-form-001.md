envelope_version=1
sender_type=plan
sender_id=rb-19-catalog-references-in-the-path-form
epic=configurable-content-implementation
kind=landing
created=2026-12-28T03:00:32Z

```landing-facts
schema=landing-facts/1
plan_id=rb-19-catalog-references-in-the-path-form
epic=configurable-content-implementation
pr=#293
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2351
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=9
review_body_findings_handled=9
sonar_open_new_issues=0
```

## Deliverables

All four are met. The plan landed in five pull requests, each through every gate:

| Part | Pull request | Merge commit | Content |
|---|---|---|---|
| 1 | #285 | `e8905268` | D1 and D3: the one reader and writer in the web app (`web-app/src/lib/catalogs/reference.ts`), `isGdrLink` and `isGdrTag` on the table of `TypedLinkTest`, the mock's code, the unit and end-to-end tests, four scenario files |
| 2 | #287 | `c7d3c51b` | D4: the pages of `doc/` and `web-mock/README.adoc`, ADR-0008 on R7, 43 fixtures, and the owner of a content element in `audit-notary` (`DescriptorReader`) |
| 3 | #290 | `a8932e83` | D2: 89 fixtures of the ISMS and of the incident reports |
| 4 | #292 | `786bffa3` | D2: 91 fixtures of the documents, the risks and the incident lists; one wait of `configuration.spec.js` |
| 5 | #293 | `3e5820ea` | D2: 19 fixtures of the threat models, `ServedReferencesTest` (the walk), the end of the reading at load; five waits of `navigation.spec.js` |

"Done when":

- `team:payments` and `company:gip` are refused as link and as tag, the path forms accepted:
  `web-app/src/lib/forms/validate.test.ts`.
- The walk fails at `1ba07ff6` (the commit before part 1) with the test file added: 17 tests, 2 failed, the static walk
  with 3180 findings and the served walk with 1826. It passes at the merge commit of part 5.
- No page of `doc/` names `<catalog>:<id>`, none says R7 is not answered. The one hit of a search is
  `doc/concepts/local-mcp-gateway.adoc`, `scopes: [service:read]`, an OAuth scope.
- The end-to-end tests of the pickers and of the tag filter passed in part 1 with the form as their only change.
- The default end-to-end target and the sweeps: see Findings.
- Sonar: 0 open and quality gate `OK` at the head of each of the five pull requests.

## Hypotheses

- Refuted: that the mock and the tests could take both forms part by part without help. References are compared as
  texts (the tag filter, the directory, the pickers), so a part that converted the code and not yet every fixture
  would have broken the rest. Corrected by a reading of either form at load (`ColonReferences` in the mock, `inPathForm`
  in `scenarioFetch.ts`), added in part 1 and removed in part 5.
- Refuted: "no file of `audit-notary` holds such a reference". `DescriptorReader` checked the owner of a content element
  as `team:<id>` or `role:<id>`; it now requires `catalogs/team/<id>` or `catalogs/role/<id>` and refuses the reserved
  ids `new` and `schema` (part 2, with `ContentRulesTest`).
- Confirmed: the library has built R7. Read at `342a1c1` of its `main`: GDR-STORE-28, -30, -31, GDR-FORMS-8, -10, -23,
  -24 and its ADR-0018.

## Findings

`e2e-sweeps.yml` on `main`, both targets, at each merge commit:

| Part | Run | Commit | Sweeps | Default |
|---|---|---|---|---|
| 1 | 52131205079 | `e8905268` | `passed`, 1310 of 1310, flaky 0 | `passed`, 1102 of 1102, flaky 0 |
| 2 | 52160723616 | `c7d3c51b` | `passed`, 1310 of 1310, flaky 0 | `passed`, 1102 of 1102, flaky 0 |
| 3 | 52173609655 | `a8932e83` | `passed`, 1310 of 1310, flaky 0 | `passed`, 1102 of 1102, flaky 0 |
| 4 | 52190584004 | `786bffa3` | `passed`, 1310 of 1310, flaky 0 | `passed`, 1102 of 1102, flaky 0 |
| 5 | 52209282844 | `3e5820ea` | `passed`, 1310 of 1310, flaky 0 | `passed`, 1102 of 1102, flaky 0 |

Local end-to-end runs failed three times for the load of the machine, none for the change:

- Part 3, first run: `configuration.spec.js:1715`, a wait of the default 5 s for the start page after a login, at a load
  of about 40; the snapshot showed the page drawn. The second run passed with 1102.
- Part 4, first run: `navigation.spec.js:111` (`/reports/samm-trend`), the default 5 s after a reload at a load of 44,
  the page still loading. Second run: seven unit tests of the web app at their limit of 15 s at a load of 141, before
  any browser test. Other sessions were building (an end-to-end run of the worktree `01-test-server`, builds of
  `pm-mcp-core` and `pm-mcp-clients`).
- The eleven further waits of `configuration.spec.js` with the default time right after a full load (lines 619, 646,
  677, 704, 747, 979, 1630, 1674, 2036, 2051, 2058 at `65309a40`) have not failed and are unchanged.

## Decisions taken without asking

- Five parts instead of the four the spec names: the fixtures alone are 242 files, and each part stays below 100.
- The reading of either form at load, as a bridge between the parts (see Hypotheses).
- The pages of `doc/` went in part 2, before the fixtures were complete, with the "Done when" that waited named in each
  pull request body.
- The owner form in `audit-notary` (`DescriptorReader`), which the spec did not list.
- The default end-to-end target of parts 4 and 5 was measured in CI instead of locally: manual runs of
  `e2e-sweeps.yml` with target `default` on the branch (52186153819 at `79f27161`, 52195565180 at `6febe49f`,
  52203669601 at `d95f7f2d`), each `passed` with 1102 of 1102. The runs changed nothing on `main`: the concurrency
  group is per ref.
- Two test files outside the surface of the spec were changed for the flakes above: `configuration.spec.js` (one test
  takes the helper `loginToStart` and `FULL_LOAD_TIMEOUT`) and `navigation.spec.js` (five waits after a reload take
  `FULL_LOAD_TIMEOUT`). No assertion changed.
- The walk reads every text and every member name of an answer, a superset of the fields the spec names, and takes the
  catalogs from the served routes.
- Commits no reviewer saw: `58ea04ad` and `06d8257b` (#285), `3ba94cea` and the merge `fe16312f` (#287), the merge
  `79f27161` (#292, `main` only), `d95f7f2d` (#293; the reviewer read it for its reply and confirmed the fix, without a
  review of its own).
- Review findings kept with a reason, each accepted or withdrawn by the reviewer: #285 the password of a test account,
  `\u003a`, a compatibility path for the old tag filter, a corpus of references, the catalog list derived at load;
  #287 the row of `screenshot-critique.adoc` and the doubled team list of `directory-persons.json`; #292 a time limit
  for one test alone.
- Review-body findings, own count: #285 3, #287 3, #290 0, #292 1, #293 1 (the gate filed the last as `trivial`), plus
  one "Architecture context" of #285 answered in a thread: 9 in all.
- Sourcery did not review #285, #287, #292 and #293 (its monthly limit); it is optional.

## Questions asked

None.

## Residue

- The walk reads a route with a placeholder, the answer to a change and the owner a risk draft computes from an origin
  as the files hold them, not as the mock sends them. `GET /api/v1/messages` and the user of a scenario are not walked.
- The pattern of the walk lets a reference pass that is followed by `#` or `/`, preceded by `/`, `-`, `_` or an encoded
  separator, or whose colon is encoded twice. No file holds one.
- A link to a document keeps the colon form (`isms-register:risk/R-042`) until PLAN-06, as the spec says.
- `doc/specification/service-catalog.adoc`: the alignment of one comment column after the longer references.
- `directory-persons.json` holds the team list twice, as on `main` before the plan.
- The eleven waits of `configuration.spec.js` named under Findings.
- What the runbook missed: it has no way for the default end-to-end target when other sessions load the machine; a
  manual run of `e2e-sweeps.yml` on the branch gave the result in 25 minutes without the load.
