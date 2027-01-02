envelope_version=1
sender_type=plan
sender_id=rb-05-checks-on-main-cover-the-server
epic=mock-becomes-the-server
kind=landing
created=2026-12-29T12:33:17Z

```landing-facts
schema=landing-facts/1
plan_id=rb-05-checks-on-main-cover-the-server
epic=mock-becomes-the-server
pr=#307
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
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=skipped, documentation only
```

# PLAN-05 landed: the checks on `main` cover the application and the test server

## Deliverables

One pull request, #307, merged as `227c1ce5`. Ten files, the Expected Surface exactly; documents and skills only.

1. **The release guard** — done. `.claude/skills/release/SKILL.md`, Step 0: the introduction, the command, its message ("a path the sweep run covers changed after it"), the sentence below it and the case "A change of one of these paths after the run" name `web-app`, `web-e2e`, `web-mock`, `audit-notary`, `test-server` and `.github/workflows/e2e-sweeps.yml`. `doc/development/releasing.adoc` states the same condition.
2. **The other two skills** — done. `/land-spec`, _After the merge_ 2; `/e2e-sweep-findings`: description, introduction, the `git log` of step 1 and the verdict line ("the run covers `<sha>`").
3. **`/land-spec` reads the native integration tests** — done. New step 3 of _After the merge_; the later steps are 4 to 6. No other place cites a step number.
4. **The pages that repeat it** — done. `web-e2e/README.adoc` (two passages), `doc/specification/testing.adoc`, `doc/development/README.adoc` (three passages and the row of `integration-tests.yml`), `doc/concepts/web-app.adoc`, `/execute-plan`, `/audit-notary-design`. `AGENTS.md` is unchanged.

### Done when

- First `git grep`: 10 hits, each names `audit-notary` and `test-server`. No hit is a list of modules that means something else, so there is none to name.
- Second `git grep`: `doc/specification/rest-api.adoc:9607` only.
- The command of the release guard with `RUN_SHA=197c0082` and `RELEASE_SHA=177ffe22` passes the ancestor check and lists 43 files: 16 of `audit-notary` (among them `audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java`, `.../web/SessionResource.java`, `.../config/ConfigurationLoader.java`), 4 of `test-server` (`README.adoc`, `config/audit-notary.yaml`, `.../testserver/ScriptedAnswers.java`, `.../testserver/TestServerTest.java`), 17 of `web-app`, 6 of `web-mock`. The earlier list of paths gave 23.
- `skipped` told from passed: the command of the new step answers `failure` for run 52417970636 and `skipped` for run 52490781015, whose job `integration-tests / conclusion` and whose run are `success`.
- Link check: 0 broken links on the five pages. Validation: the same counts as on `main`, nothing new (errors/warnings): `doc/development/README.adoc` 2/11, `releasing.adoc` 2/5, `testing.adoc` 2/4, `web-app.adoc` 0/2, `web-e2e/README.adoc` 2/0 (missing header attributes and list formatting, all on `main` already).
- Sonar: the change was not analysed. CI skipped `build / sonar-build`, and every changed file ends in `.adoc` or `.md`.

## Hypotheses

The spec holds OBSERVED claims only; each was read again and holds: the six paths of `on.push.paths`, the triggers of `integration-tests.yml`, the two runs, and that no test reads the ten files (tests read `doc/concepts/configurable-content.adoc`, `doc/specification/configuration.adoc`, `doc/specification/rest-api.adoc`). One imprecision: the spec names a section _Continuous Integration_ in `testing.adoc`; the passage is in _Lanes_.

## Findings

- **Native integration tests at the merge commit:** run 52515067555, commit `227c1ce5`, job `integration-tests / test` = `skipped`: the tests did not run (documents only). `integration-tests / config` and `integration-tests / conclusion` are `success`.
- **End-to-end at the merge commit:** run 52515067151, commit `227c1ce5` (the merge changed `web-e2e/README.adoc`, which the filter `web-e2e/**` matches). Sweeps: `passed`, 1314 total, 1314 passed, 0 failed, 0 flaky, 0 skipped. Default: `passed`, 1103 total, 1103 passed, 0 failed, 0 flaky, 0 skipped. This run cancelled the run of #306 (52508762602 at `50529e2c`), so it is also the only result for that merge.
- **Release workflow:** not started; `.github/project.yml` is untouched.
- **Builds:** `verify -Ppre-commit` green at `d0b1b09f` and again at `f7bb6f35` (the merge of `main`, #306), 2507 tests each, nothing rewritten. `adfc9146` changed `.claude/skills/land-spec/SKILL.md` only; the built head is `f7bb6f35`.
- **A short commit id answers `[]`:** `gh run list --commit` with an abbreviated id returns an empty list with exit code 0, which the runbook reads as "no run yet". Steps 2 and 3 now say "the full commit id".
- **The trigger, as the spec's Out of Scope asks:** the run saw no reason to add the root `pom.xml` to the filter. It did see the reverse: a change of a README under one of the five modules starts both targets, about 45 minutes of CI for a page.

## Decisions taken without asking

- No attribution trailer on the commits: the session forbids attribution lines.
- The review bots stayed on, as the spec says, although the pull request holds documents and skills only.
- The full end-to-end target was not built locally at the head: the diff touches `web-e2e` in `README.adoc` only, and the spec asks for the builds with the exception for documents.
- CodeRabbit's finding "use the workflow filter as the source of truth" was declined: the spec asks for the paths by name, and a guard that parses YAML could stop a release for a reason of its own. CodeRabbit accepted the answer.
- CodeRabbit's finding on a `skipped` test job after a failed `config` job was taken (`adfc9146`): step 3 reads `integration-tests / config` too and handles a failed one as a failure. The spec does not name this case; it adds to its rule and removes nothing.
- Commits no reviewer reviewed as a whole: `adfc9146`. CodeRabbit reviewed `f7bb6f35` and verified `adfc9146` in its thread, which it resolved itself.
- CodeRabbit was rate-limited at the opening of the pull request (24 minutes); one trigger after the wait brought the review.

## Questions asked

None.

## Residue

- `review-gate` counted 0 review-body findings, and so do I: the body lists only the two inline findings.
- The lists of the six paths now stand in nine places beside the workflow; a change of the filter has to change them with it.
- `doc/specification/rest-api.adoc:9607` still says "changes the web code"; PLAN-03 corrects it.
- Whether a release also asks for the native integration tests stays open, as the spec says.
