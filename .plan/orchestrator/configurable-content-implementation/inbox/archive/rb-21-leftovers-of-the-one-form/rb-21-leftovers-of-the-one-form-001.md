envelope_version=1
sender_type=plan
sender_id=rb-21-leftovers-of-the-one-form
epic=configurable-content-implementation
kind=landing
created=2026-12-31T07:26:44Z

```landing-facts
schema=landing-facts/1
plan_id=rb-21-leftovers-of-the-one-form
epic=configurable-content-implementation
pr=#333
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-fable-5-2,claude-opus-5-6
effort=not-named
plugin_version=0.1.2369
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=0
```

## Deliverables

Two pull requests, because the change passes 100 files as one:

- #331, merged as `28fa768c` (27 files): deliverables 1, 2 and 4.
- #333, merged as `620bb440` (86 files): deliverable 3.

1. Ids: a category id and a document type id that a link cannot name are refused with `ID_PATTERN`; `q` and `mcp` are
   reserved in `ModuleRegistry.RESERVED_IDS` and under `rule.reserved`. A padded type id (`"note "`) is refused too, and
   a missing or mistyped type id is reported once. `return-cases.json` holds `/q/note/x` and `/mcp/note/x`.
2. Drift test: `ServedAddressesTest` reads a category's address with the category grammar and fails for
   `/test-note/my-note`; an element without a grammar is a finding.
3. ULIDs: the scopes Web shop, identity, organisation and mobile and their assessments, in data, answers, links and
   tests. The two pages name no exception.
4. Pages and comments: as the spec lists them, ADR-0008 included.

## Hypotheses

- "About 45 files name one of the four scopes": refuted, too low. Deliverable 3 changed 85 files, 53 of them scenario
  files, so the cut of _Size_ was applied.

## Findings

- End-to-end and sweeps on `main`:
  - run 52863784333 at `28fa768c`: sweeps `passed` (1318 of 1318, 0 flaky), default `passed` (1106 of 1106, 0 flaky).
  - run 52916850732 at `620bb440`: sweeps `passed` (1318 of 1318, 0 flaky), default `passed` (1106 of 1106, 0 flaky).
- Native integration tests on `main`, job `integration-tests / test`: `success` in run 52863784684 at `28fa768c` and in
  run 52916851167 at `620bb440`.
- Local gates at the merged heads (`4767c7e3`, `ae7f765f`): `verify -Ppre-commit` green with nothing rewritten, the
  default end-to-end target 1106 passed at both.
- Local end-to-end runs that failed on the way, each passing in the next run:
  - at `3138772b` (#331) 1 of 1106, `threat-model-wizard.spec.js:859`: the wizard opened in German where English was
    expected.
  - at `5ce7a26f` (#333) 2 of 1106, `reports.spec.js:997` and `mobile.spec.js:620`, each on a wait of 5 seconds, in a
    run of 18 minutes where 13 to 16 are usual. The cause was not investigated; load on the machine is an assumption.
- Sonar: #331 had one finding (`java:S4144`), fixed; #333 had none. Both read 0 at the merged head, quality gate OK.
- CodeRabbit: 3 inline findings on #331, 7 on #333, none only in a review body. #331: one fixed, one withdrawn, one
  answered (see Residue). #333: all seven fixed.
- AsciiDoc: no changed page has more errors or warnings than on `main`, 0 broken links. The validator still reports
  findings `main` has as well, for example `rest-api.adoc` 2 errors, `web-mock/README.adoc` 2 errors and 7 warnings.

## Decisions taken without asking

- Deliverable 3 as a pull request of its own.
- The guard against readable SAMM ids stands in `ServedReferencesTest`, not in `ServedAddressesTest`: that walk reads
  every text, member name, route key and link. CodeRabbit's findings widened it to every place an id stands alone.
- `web-mock/README.adoc` names the three files that hold the ids and lists none in a table, so that it cannot drift.
- File names and state names of the scenarios keep readable names (`samm-scope-shop.json`, `shop-assessment-created`).
- No commit trailer and no attribution line: an instruction of the session.
- `ae7f765f`, the last commit of #333, had no full review of CodeRabbit; it verified that commit in the three threads
  the commit answers.

## Questions asked

1. The executor was at 0.1.2351 and the lane at 0.1.2369, a distance of 18. Answer: continue, it is regenerated in a
   parallel plan. At the end the executor is at 0.1.2369 and the lane at 0.1.2371.

## Residue

For a follow-up:

- `ModuleRegistry.RESERVED_IDS` stays a list written by hand, as the spec places it, with a test that ties it to
  `canonical-addresses.json`. CodeRabbit asked to derive it and did not mark the finding as addressed.
- `KEY_AS_PATH` of `LibraryRepositoryRules` is reported for a category id only beside `ID_PATTERN` now; its advice that
  the entry needs a path no longer helps there.
- `rest-api.adoc` checks a new category id with `[a-z0-9][a-z0-9-]{0,63}` (64 characters), the rule of the configuration
  allows 128. The difference was there before.
- Some made-up fixtures in `scenarioFetch.test.ts` and `views.test.ts` still use readable ids; they are no scenario data.
- Sourcery reviewed neither pull request, its allowance was used up.

For the runbook:

- A guard over data: list every place the value stands before writing the first version. Three reviews in a row named one
  more place each; each cost a round of the gates.
- `review-gate` held #333 for a finding that was declined with a reason CodeRabbit accepted, because the reviewer would
  not mark it as addressed. The runbook has no way out for that case; the finding was fixed instead.
- `main` moved twice under #333 (#332, #335), which cost two merges with a round of the gates each. The agreement to
  hold merges named 90 minutes and the run took longer: renew it before it ends.
- CodeRabbit's limit of one review per hour cost about 90 minutes and three triggers on #333.
