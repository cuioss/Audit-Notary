envelope_version=1
sender_type=plan
sender_id=rb-12-catalog-keyword-of-the-library
epic=configurable-content-implementation
kind=landing
created=2026-12-26T15:28:24Z

```landing-facts
schema=landing-facts/1
plan_id=rb-12-catalog-keyword-of-the-library
epic=configurable-content-implementation
pr=#265
merge_state=merged
cleanup_owed=false
deliverables_total=5
deliverables_done=5
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=7
review_body_findings_handled=7
sonar_open_new_issues=0
```

# PLAN-12 landed: the schemas use the library's keyword for a restricted link field

One pull request, #265, merged as `4d654a2c` with 76 files.

## Deliverables

1. **The schemas**: done. Every link field of the mock that names catalogs carries `gdr-catalogs`; tag fields keep `x-catalog`.
2. **The form kit**: done. `schema.ts` reads `gdr-catalogs` for a link field and `x-catalog` for a tag field only. A `gdr-catalogs` the library refuses gives no usable catalog.
3. **The tests**: done. `SchemaKeywordsTest` walks every served schema, as a body and as the text of a schema file. Against the data of the base, 31 of 67 runs failed; the resources of the mock are identical at `cd9ad125`.
4. **The rows, read against the library**: done. No row of `rest-api.adoc` waits for the libraries' PLAN-19 or PLAN-20; the rows stay `PROVISIONAL`.
5. **The two open points of the tags**: done. The last save wins for the own entry, and the new section _The Refusals of a Tag_ maps each refusal to its pointer and code.

The pull request changes no file under `web-e2e`, so the expectations of the picker tests are unchanged.

## Hypotheses

The spec holds none; its claims are all OBSERVED, and none turned out false. The library was read at `ba4dcea`.

## Findings

- **Differences between the register and the library**, corrected in the register, the mock, its TypeScript twin and the web app:
  - `q` of the person search matches any part of the name or the initials, takes at most 128 characters, and folds letters such as `Ł`, `Ø` and `ß` as GDR-DIR-13 does;
  - initials are unique, so five persons of the mock's state `large-directory` now show three letters;
  - a second tag of a catalog of the cardinality `one` is refused at its own position;
  - `appliesTo` can name `entries`, which the list of catalogs now has a word for.
- **End-to-end on `main`**: run 51963281170, started by the merge, at `4d654a2c`: `default` passed, 1086 of 1086; `sweeps` passed, 1304 of 1304; `counts.flaky` 0 in both. Every "Done when" is met with it.
- **End-to-end before the merge**, started by hand on the branch with both targets: run 51956742987 at the final head `e1f8c555`, default 1086 of 1086 and sweeps 1304 of 1304, no flaky. In the first run, 51869347486 at `0323bb2b`, one test was flaky: `theme-readability.spec.js:1495`, the release page of a threat model in the dark theme, one timeout of 30 s. It did not come back in the three later complete runs on the branch.
- **Gate 1** at `e1f8c555`: green in 596 s, no file rewritten, 1529 tests of the mock and 381 of the application.
- **Sonar**: the first read listed two findings (`typescript:S7781`, `java:S5961`), both fixed; 0 open at the final head, quality gate met.
- **AsciiDoc**: no changed page has more errors or warnings than before the change. The validator still reports errors that are on `main` as well; 0 broken links.
- **Executor skew**: executor 0.1.2304, lane 0.1.2312, within the allowed distance.
- **`spec_differ: true`**: the two copies differ in one clause, that PLAN-03 may run beside this plan.

## Decisions taken without asking

- The default end-to-end target ran on GitHub (`workflow_dispatch` on the branch), not on this machine, whose build slot was shared by several sessions.
- A link field with `x-catalog` is not read any more, as the spec says; CodeRabbit asked for a transition, which was declined.
- Declined review findings, each answered on the pull request: deriving the reserved words and the letter table from the library (it publishes neither, and `web-mock` does not depend on it); another fixture for the refused tags; a stricter test helper (Residue).
- CodeRabbit reviewed the final head `e1f8c555`. Sourcery, optional, reviewed nothing: its monthly allowance is used up until 1 January 2027.
- `review-gate` counted 0 findings in review bodies; by my own count there were 7, of which 2 repeat earlier ones. All are answered.

## Questions asked

One, after the merge: whether the landing file may be written and sent, because the tool call that wrote it was refused without a reason. The user authorized it.

## Residue

For the owner, both also in the register's list of questions:

- The library keeps the name and the memberships of a bound entry fixed (GDR-DIR-2), while `PUT /api/v1/directory/me` lets a user change them.
- The library saves prefilled persons one commit each, so a later failure leaves the earlier ones saved.

Left for a follow-up:

- The helpers `listed()` and `found()` of `DocumentLifecycleTest` read a missing list as an empty one.
- A format `gdr-link` or `gdr-tag` on the array itself, not on its items, is not read by the form kit; `web-app.adoc` states this limit.
- The library names only the first refused tag of a person, so the application cannot show several at once.
- The schema of a SAMM scope in the mock does not name its catalogs yet; `category-samm.adoc` says so.

What the runbook missed:

- **The build order between sessions cost the most.** About eight hours passed overnight because no session reported that the machine was free, and several more the next day. A shared queue or lock for heavy builds would replace the messages.
- **End-to-end on GitHub**: `gh workflow run e2e-sweeps.yml --ref <branch> -f target=both` gives the end-to-end evidence of gate 1 without the local slot. A second dispatch on the same branch cancels the first.
- **A run of the mock's tests alone** needs `-Dskip.npm.build=true -Dskip.npm.test=true`, as the runbook says for `audit-notary`.
- **Two more Sonar rules no local build shows**: `java:S5961` (25 assertions or more in one test method) and `typescript:S7781` (`replaceAll` instead of a global regular expression).
