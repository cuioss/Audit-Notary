envelope_version=1
sender_type=plan
sender_id=rb-18-validation-refuses-what-the-library-refuses
epic=configurable-content-implementation
kind=landing
created=2026-12-26T02:10:01Z

```landing-facts
schema=landing-facts/1
plan_id=rb-18-validation-refuses-what-the-library-refuses
epic=configurable-content-implementation
pr=#263
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=3
review_body_findings_handled=3
sonar_open_new_issues=0
```

## Deliverables

All in #263, merge commit 087865c8, 22 files.

1. The refusals of the Git library are violations at the entry: `DUPLICATE_REMOTE` (names the first entry by its pointer), `RESERVED_ALIAS` for `catalogs`, `REMOTE_ORIGIN`, `PATTERN` for a remote that cannot be read or carries a user or a password, and `PATTERN` at `/repositories` for a refusal no rule foresees. No text names a remote or a credential, and `RepositoryService.create` answers a remote it cannot read with a refusal instead of an exception.
2. Tests: `LibraryRepositoryRulesTest`, `EntryPointTest.validateRepositories` (exit code 1, pointer, code), and `sameAnswer`, which hands every list of the test configurations to `create`. The native integration tests run four of the new violations.
3. Pages: `rest-api.adoc`, `configuration.adoc`, and beyond the expected surface `architecture-and-modules.adoc` and `audit-notary/README.adoc`. The validator reports as many errors and warnings as on `main` (2/0, 2/45, 2/11, 4/1); 0 broken links.
4. The slow test of `persons.test.ts`. Measured first: the view does not draw a row again when one is added (0 changes in the first row, constant time per row). The time went into what 100 rows offer, 104 nodes each, 66 of them tag fields. So the test changed, not the view: it answers empty catalogs. The limit of 100 stays covered, with a check at 99 rows and one more click after 100. `testTimeout` is unchanged.

Evidence for "less than 3 s in a run of its file alone", same machine, old and new in turn, load average 19 to 24: before 0.85, 0.79 and 4.29 s, after 0.23, 0.30 and 0.40 s. Under full builds of other projects (load average 41 to 51) the new version took 2.1 to 4.1 s; the old one took 4.0 s in its only complete run and passed the 15 s limit in an earlier one.

Changed test configuration: `ConfigurationLoaderTest` had one inline configuration with a `file:` repository beside an `https` one. The library refuses that list, so the second repository is `https` now. The valid configuration of the integration tests is unchanged; the invalid one has four more entries.

## Hypotheses

- Refuted: `config` can use `StoreRepository.physical()`. `ArchitectureTest` (`onlyServiceUsesLibraries`, `layers`) lets only `service` use the library and `config` no other package. `config` therefore declares the interface `RepositoryRules`, and `service` implements it.
- The observed labels on `PolicyReader`, `RepositoryService.create`, `RepositoryLifecycle`, `RepositoryRegistry.of`, `ViolationCode` and `testTimeout` were confirmed by reading.

## Findings

- The validation accepted a `file:` repository beside an `https` one, which the library's remote policy refuses. The spec did not name it; it is `REMOTE_ORIGIN` too.
- `create` refused `https://host` beside `https://host:443`, and threw on a space in an https path, although the library takes both. Both are accepted now.
- Flaky test, not caused by this change: `QueryStringLogTest.closedByClient` with `reset` = false failed once in CI at 196d4874 (run 51856461472, build (25): expected 1 log line, found 2). The change touches no file of the `web` package, and the test passed at every later head. The cause was not looked for.
- Sweeps at the merge commit 087865c8, run 51878048707: sweeps `passed`, 1304 of 1304, 0 flaky; default `passed`, 1086 of 1086, 0 flaky.
- Builds: `verify -Ppre-commit` green at 92a365ea; it indented one text block of a test again, committed as 1f9c5250. `verify` green there with 1825 tests, native integration tests green there.
- Executor 0.1.2304, lane 0.1.2312: 8 behind, within the allowed distance.

## Decisions taken without asking

- An unforeseen refusal of the library has the code `PATTERN`; a remote with a user or a password is `PATTERN` as well.
- A `remote` that holds a placeholder without a value is reported as that only; every other remote is still checked, and a missing credential is still reported.
- `TokenSheriffConfigSourceFactory` does not ask the library's rules, so a configuration that breaks only those yields the keys, and the start stops in `ConfigurationProducer`.
- CodeRabbit's finding about a rollback to an older image was answered without a change: there is no release tag, and an older build ends at its start.
- Merged on CodeRabbit's review of 308246ce. Of the later commits it saw only the fix of its thread in dc9923e7 and confirmed it; the rest of dc9923e7, the merge of `main` (92a365ea) and 1f9c5250 had no review. Sourcery did not review: its monthly allowance is used up.
- `review-gate` counted 0 findings in review bodies; three were there, two fixed and one answered. One more finding was a thread, fixed.
- Commits and the pull request carry no attribution lines, as the session's instructions asked.

## Questions asked

None.

## Residue

- The cause of the flaky `QueryStringLogTest.closedByClient`.
- The texts of the new codes in the web app come with PLAN-07, as the spec says. The alias `configuration` was not part of this plan.
- For the runbook: `ci pr comments` read seconds after a review was posted did not list it, while `ci pr reviews` in the same call did; a later read had it. When the two disagree, read again.
- For the runbook: the wait for the machine and for #247 took about two hours, the three final builds about 18 minutes together.
