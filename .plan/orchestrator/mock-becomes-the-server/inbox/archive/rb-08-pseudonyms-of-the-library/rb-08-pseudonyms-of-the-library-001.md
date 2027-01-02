envelope_version=1
sender_type=plan
sender_id=rb-08-pseudonyms-of-the-library
epic=mock-becomes-the-server
kind=landing
created=2027-01-02T03:40:38Z

```landing-facts
schema=landing-facts/1
plan_id=rb-08-pseudonyms-of-the-library
epic=mock-becomes-the-server
pr=#340
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2369
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=0
```

# PLAN-08: the pseudonyms of the library

Merged as 619e1acef2396eb3855cc631503b9c8900901da1 (#340, the only pull request of the plan).

## Deliverables

1. The mock serves the form of the library: `Pseudonyms.expand` in `web-mock`, called for every scenario and data file `ScenarioRegistry` reads, route keys included. The scenario and data files are unchanged. `ServedPseudonymsTest` (web-mock) and `PseudonymsTest` (test-server) walk the answers.
2. The unit tests of the web app read the same form (`loadScenario`, `bodyOf`, the new `readData`); persons from `personIds.ts`.
3. The end-to-end tests and the tests of the mock take the persons from `person-ids.js` and `PersonIds`; `PSEUDONYM` matches the form of the library and is asserted once against the session.
4. `rest-api.adoc` and `web-mock/README.adoc`; the row of `PUT /api/v1/directory/me` and the open question are corrected.

## Hypotheses

- Confirmed: every short id that occurs once stands in `directory-persons-large.json` as a `pseudonym`.
- Corrected: the data holds 151 distinct short ids, not 152. The further match, `web-app-999999…` in `start-menu.test.sh`, is no pseudonym.
- Confirmed in `git-document-repository` at 666e3a56: the form of a pseudonym, and `GitPersonDirectory.saveNameAndMemberships` (GDR-DIR-2).

## Findings

- The rule of the spec taken literally breaks the names in `body_file` (`directory-person-p-2b7f10-former.json`). A short form inside a longer name is therefore left as it is.
- `e2e-sweeps.yml` at the merge commit, run 53237273082: default `passed`, 1106 of 1106, 0 flaky; sweeps `passed`, 1318 of 1318, 0 flaky.
- `integration-tests / test` at the merge commit, run 53237273390: `success`.
- Gate 1 at the final head febcd9af rewrote nothing: 5058 Vitest tests, 739, 1911 and 147 Java tests (1 skipped). Sonar: 0 open, quality gate OK.
- The default end-to-end target at the final head ran on CI (run 53231836878): 1106 passed, 0 flaky. On the local machine, four runs of earlier heads beside other builds: one passed, three failed one test each, every time another one that waited for a view (`incidents.spec.js:2302`, `threat-models.spec.js:1060`, `categories.spec.js:335`). Local runs of 30 and 31 December without this change failed in the same way.
- A defect of this plan, found before the merge: both walks read the random `csrfToken` of a session as a pseudonym when it began with `p-`, which failed a build at random. They leave its value out now, with a control in each.
- AsciiDoc validation: no finding that `main` did not have (`rest-api.adoc` 2 errors; `web-mock/README.adoc` 2 errors, 7 warnings); 0 broken links.
- Three inline findings of the reviewers (Sourcery 2, CodeRabbit 1), all fixed. No finding in a review body, by own count and by `review-gate`.

## Decisions taken without asking

- The persons stand in `PersonIds`, `personIds.ts` and `person-ids.js`: a nested class `Persons` existed already.
- Nearly all literals were replaced, also those the spec allowed to stay.
- A walk in `test-server` besides the one in `web-mock`.
- A comment in `Chip.svelte` was changed; nothing else in the main sources of the web app.
- The executor was 0.1.2369 and the lane 0.1.2371 (allowed distance).
- Commits and the pull request carry no attribution line: the instructions of the session forbid it.
- #342 (PLAN-09) was let go first, by agreement with its session.
- The end-to-end gate at the final head was run on CI by a manual dispatch instead of on the busy local machine.

## Questions asked

None.

## Residue

- The end-to-end suite fails about one test in a full local run when other builds run beside it. `threat-models.spec.js:1060` waits with the default of 5 s after a full load, where `helpers/login.js` has `FULL_LOAD_TIMEOUT`; others may as well.
- The runbook asks for the local end-to-end run at the final head; it does not name the manual dispatch of `e2e-sweeps.yml` on the branch.
- `sweep-result.json` said `infrastructure_error` for a failed unit test of a module built before the suite; the log of Maven has to be read.
