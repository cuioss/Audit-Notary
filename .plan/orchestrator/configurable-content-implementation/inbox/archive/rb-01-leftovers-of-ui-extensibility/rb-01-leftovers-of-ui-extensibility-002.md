envelope_version=1
sender_type=plan
sender_id=rb-01-leftovers-of-ui-extensibility
epic=configurable-content-implementation
kind=landing
created=2026-12-24T21:53:56Z

```landing-facts
schema=landing-facts/1
plan_id=rb-01-leftovers-of-ui-extensibility
epic=configurable-content-implementation
pr=#239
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
review_body_findings_total=2
review_body_findings_handled=2
sonar_open_new_issues=0
```

## Deliverables

All five are met, in #239 (merge commit `176e9c59`). Its body names the changed line of every item of the deliverables 1 and 2.

#240 (merge commit `ea9db591`) is no deliverable: it takes Java 27 out of `maven-build.java-versions`, approved by the owner, because Adoptium's API is offline. The Release run it started (51660086025): `release / guard` success, `release / release` skipped, no tag before or after.

## Hypotheses

All confirmed: the mock filters persons by `q` (`MockEngine.java:411`), except in `catalog-admin`, which serves a fixed file; `run-shards.js` could merge the directories of an earlier run; the three named end-to-end reads were one-shot.

## Findings

- E2E Sweeps at the merge commit `176e9c59`, run 51666568613 (event `push`), both results read: `sweeps` `passed`, 1300 of 1300, flaky 0; `default` `passed`, 1083 of 1083, flaky 0.
- The fresh review before the pull request found 9 points, two of them real defects in `SammView`. CodeRabbit found 10 more in two reviews (8 inline, 2 in a body), and one follow-up inside a resolved thread. All are fixed, except half of one: the visit guard for a missing practice, which CodeRabbit withdrew.
- `review-gate` reported 0 body findings; the first review body held 2. It also reported `all_handled` while a follow-up in a resolved thread was unanswered.
- One local run of the default target had 2 failures, both races of the tests (`access.spec.js`, `navigation.spec.js`). Each was reproduced with a delayed read and fixed, with five more single counts in `mobile.spec.js` and `categories.spec.js`.
- `build (27)` failed at `9033253b` in _Set up JDK 27_ (HTTP 403, Adoptium offline for a security incident). It was not rerun.

## Decisions taken without asking

- The commits no full review saw: `9033253b` (CodeRabbit confirmed its fixes in the threads) and the merge commit `3be75d07`, which adds only the line of #240. The last full review is of `2ea30e34`.
- Merged with the external status `license/cla` pending at the final head; it is not required and was green at an earlier head of the branch.
- `--timeout 1800` for `verify -Ppre-commit` and `--timeout 3000` for the end-to-end target, after the learned bound of 381 s had ended the first one.
- Executor 0.1.2304 with lane 0.1.2312: a distance of 8, inside the allowed 10.
- Sourcery (optional) reviewed nothing: its monthly allowance is used up until 2027-01-01.

## Questions asked

- Whether to take Java 27 out of CI so that the pull request can land. The owner said yes, and asked for a task to check back and re-enable it.

## Residue

- Re-enable Java 27: message `rb-01-leftovers-of-ui-extensibility-001.md`, taken into `epic.md`. The merged head of #239 was not built on Java 27. `AGENTS.md` and `doc/development/README.adoc` still say "Java 25 and 27".
- Runbook: it does not say to read replies in resolved threads, has no path for a required check that an outage outside the project keeps red, and does not name the port 8081, which another project's process can hold and which fails `RuntimeEndpointsTest`.
