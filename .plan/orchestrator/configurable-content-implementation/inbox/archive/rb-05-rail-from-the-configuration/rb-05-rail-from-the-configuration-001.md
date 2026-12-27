envelope_version=1
sender_type=plan
sender_id=rb-05-rail-from-the-configuration
epic=configurable-content-implementation
kind=landing
created=2026-12-27T04:44:05Z

```landing-facts
schema=landing-facts/1
plan_id=rb-05-rail-from-the-configuration
epic=configurable-content-implementation
pr=#276
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=18
review_body_findings_handled=18
sonar_open_new_issues=0
```

## Deliverables

Three pull requests, because the plan passes 100 files:

| Part | Pull request | Merge commit | Deliverables |
|---|---|---|---|
| 1 | #271 | `9b6f84cfd9499337c3e451fe5e4ffbe17815e67f` | 6, the failures of a lens |
| 2 | #274 | `9b12ec12183b4ee243f2c3cc1bd6bb5a68897413` | 1, the mock serves the rail |
| 3 | #276 | `9cebf7fd5153917ee0dbec2d604acb72772ebc2f` | 2 to 5: module registry, one list with four readers, tests, pages |

One limit of deliverable 2: the registry holds id, addresses, view, parts and settings of each module. A configuration view per module is not built; it belongs to later steps of the concept's order, and the pages say so.

Done when:

- Threat models switched off: in none of the four places, their addresses answer as unknown (`rail.spec.js`, state `rail-module-off`).
- Each generic document category has its own entry; the entry *Documents* is gone.
- `LENSES` is `due`, `catalogs`, `reports`, `settings`; `RAIL_GROUPS` no longer exists.
- After `configuration-applied` the four places show the new order without a reload (`rail.spec.js`, state `rail-reordered`).
- The three lines on failed reads: met by #271.
- Default end-to-end target: 1102 of 1102 at `77aec94a`, the last head. Both targets of `e2e-sweeps.yml` at the merge commit: see Findings.
- Sonar: 0 open at the head of each part, quality gate OK, coverage of new code 97.7 %, 99.2 % and 98.4 %.

## Hypotheses

- `web-app/src/lib/modules/` is new: confirmed. It did not exist at the base `4d654a2c`; it holds `registry.ts`, its test and one component per module.

## Findings

- Run 52054899853 of `e2e-sweeps.yml` at the merge commit `9cebf7fd` (push): sweeps `passed` 1310/1310, default `passed` 1102/1102, flaky 0 in both.
- Runs at the merge commits of the earlier parts: 52008259865 (`9b6f84cf`) and 52034796756 (`9b12ec12`), each with default `passed` 1086/1086, sweeps `passed` 1304/1304, flaky 0.
- A real defect, found by `access.spec.js:287` under load and fixed in #274: a read still under way at the sign-out got `401`, and the client followed it to the login, which signed the person in again.
- Flaky tests outside the change: `QueryStringLogTest.closedByClient` (expected 1 log line, was 2) failed one local gate and one CI build on Java 27; `forms/pickers.test.ts` failed one local gate at a load of 59.
- `review-gate` counted 0 findings in the review bodies of #274 and #276. My own count is 3, 9 and 6 for the three parts, all answered.
- AsciiDoc: no changed page has more errors or warnings than on `main`, and there is no broken link. The errors and warnings the validator reports for these pages are those of `main`.
- Executor 0.1.2304, lane 0.1.2312: a skew within the allowed distance.

## Decisions taken without asking

- **Commits no reviewer saw in full:** `8b3d11df` (#271, seen in one thread only), `f4e08277` and the merge `9410930d` (#274), `77aec94a` (#276: the reviewer marked four of its fixes as addressed and withdrew the fifth finding; the repeated review met the rate limit). Sourcery refused the size, or its monthly limit; it is optional.
- A module switched off while its page is open takes the page away at once, without a question about unsaved changes (now in AUN-WEB-3).
- The lens *Due* lists nothing of a module or a document category without an entry in the rail, by UC-KND-5.
- The rail is also read again after a break of the event stream, because `configuration-applied` can have been lost in it.
- An address of a module waits while the first read of the rail runs. When that read fails, the view opens and the server decides.
- `/categories` keeps its page without a rail entry; category administrators reach it from *Settings*.
- `rail` lists switched-on elements only, so a commit that switches one on or off changes `/rail` too. A session without a right gets the fixed lenses.
- The fallback name of the module SAMM in the catalogue is "SAMM", as its descriptor has it (it was "OWASP SAMM").
- *More* in the phone bar is drawn only while an entry stands behind it. The tooltip of an entry stands beside the rail.
- `IsmsView` also tells a failed read of the risk register, and no lens shows *Loading…* for a read that failed.
- The logout fix in `api/client.ts` is minimal and marked to be replaced by Token Sheriff.
- `registry.test.ts` compares the web app's registry with `ModuleRegistry.java`, instead of generating it.
- No attribution lines in commits or pull requests; no build order agreed by message with other sessions (owner's rule).

## Questions asked

One: whether to go on editing after two denied shell calls. The user said to continue.

## Residue

- **The application does not answer `GET /api/v1/rail` yet.** Until it does, the web app served by the application shows the fixed lenses and the notice that the navigation could not be read; the modules open by their addresses only. This matters before a release.
- In the collapsed rail an entry whose icon is outside the set is an empty target with a tooltip. The concept decides this; a visible fallback, such as the first letter, would be a change for the owner.
- The configuration view of a module, the one form of the addresses and the lens id `incidents` remain, the last two for PLAN-06.
- `QueryStringLogTest.closedByClient` needs a look of its own.
- The runbook: #276 stood at exactly 100 files, so a review fix could not have added a file. The split rule could ask for some room below the limit.
