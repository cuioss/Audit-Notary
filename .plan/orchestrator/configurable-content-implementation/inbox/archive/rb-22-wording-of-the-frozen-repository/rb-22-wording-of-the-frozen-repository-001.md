envelope_version=1
sender_type=plan
sender_id=rb-22-wording-of-the-frozen-repository
epic=configurable-content-implementation
kind=landing
created=2027-01-01T20:35:35Z

```landing-facts
schema=landing-facts/1
plan_id=rb-22-wording-of-the-frozen-repository
epic=configurable-content-implementation
pr=#338
merge_state=merged
cleanup_owed=false
deliverables_total=3
deliverables_done=3
total_tokens=unknown
harness=claude
model=claude-opus-5-6
effort=not-named
plugin_version=0.1.2369
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=1
review_body_findings_handled=1
sonar_open_new_issues=skipped, documentation only
```

## Deliverables

All in pull request #338, merge commit `44a8af38b1fd22a35a09d1111b1c8094ffeabb39`, five files, documents only.

1. Who ends a stop: ADR-0008, `configuration.adoc` (_The Frozen Repository_) and `doc/concepts/deployment.adoc` (_Operating Duties_) name the operator of the server, the offline key and the push with the technical user's credential. ADR-0008 names the consequence. The first open point is gone, the one on the catalogs stays. AUN-AUTH-5 is unchanged.
2. The seven corrections, in every place the spec names. In `rest-api.adoc` the decided point 1 on the incident reports stands in a list of its own, and the provisional list starts at 2, so every cited number stays right.
3. The commit whose tree is above the bound or cannot be read, and the branch the library cannot check, are in ADR-0008, in `configuration.adoc` and in part 4 of _Implementation Order_.

AsciiDoc: 0 broken links in the five files. No page has more errors or warnings than on `main`. The validator still reports, as on `main` (errors/warnings): ADR-0007 0/24, ADR-0008 0/34, `deployment.adoc` 0/7, `configuration.adoc` 2/45, `rest-api.adoc` 2/0.

Build: `verify -Ppre-commit` green at the final head `51cdad7d`, nothing rewritten.

## Hypotheses

The spec has OBSERVED claims only. Those on the library were read again at its `origin/main`, `85bbeecb`, and hold.

## Findings

- Self-review by one agent: no major finding. Fixed: the failing fetch counts only while the other branches can be fetched; a held branch stays held beside the state that cannot be checked; the key must be listed in the allowed signers; the operator also ends the stop on a tree when a restricted key was involved; a branch the opening could not check is never read as one that does not exist; no release works from such a branch.
- CodeRabbit: one finding in the review body, fixed in `51cdad7d` (a version tag is read as far as the tree of its commit can be read); one inline finding, answered and left (first point of Residue). The count of `review-gate` agrees with this one. Sourcery: none.
- Native integration tests at the merge commit: run 53195884663, job `integration-tests / test` reads `skipped` (`config` is `success`): the tests did not run, because the change is documents only.
- End-to-end suite and sweeps: not owed, no file under their paths changed.

## Decisions taken without asking

- The executor (0.1.2369) is behind the lane (0.1.2371): continued, within the distance the owner allows.
- The pull request was opened while the first gate build waited in the queue, since a change of documents has nothing the gate rewrites. The build was green before the review was triggered.
- No reviewer but Sourcery saw the last commit, `51cdad7d`: one sentence in two files, the fix of CodeRabbit's own finding.
- The commits carry no trailer: the instructions of the session allow no attribution lines.
- The thread of CodeRabbit was resolved without its answer, which had not come by the end of the wait.

## Questions asked

None.

## Residue

Deviations found beyond the spec, reported and not corrected:

- `doc/specification/rest-api.adoc`, the row `REPOSITORY_FROZEN` of _Common Refusals_: it does not name the commit whose tree is above the bound or cannot be read, and says that every stop ends with a commit signed with a key without restriction. Both are incomplete beside ADR-0008 and `configuration.adoc` now. The self-review and CodeRabbit both named it. To be settled before part 4 is built.
- The `ERROR` record of a stop is stated only for a commit outside the path (ADR-0008, AUN-CONF-4), not for the stop on a tree. AUN-CONF-4 itself does not name that stop.
- ADR-0008 _Risks_ ("An unsigned commit is only listed") and `configuration.adoc` _The Second Writer_ ("freezes nothing") state no exception for an unsigned commit above 16 MiB or with an unusable tree.
- `doc/concepts/category-incident-reports.adoc`, `doc/concepts/staged-documents.adoc` and `doc/concepts/web-app.adoc` cite the points from 1 on as decided provisionally, while point 1 is decided.
- `rest-api.adoc`, the point "The lists of values are decided" stands in a list headed _Decided provisionally_, the same fault as point 1 had.
- `doc/concepts/authentication-and-identity.adoc` says "a credential per repository", against the one service-level credential of AUN-AUTH-5 (line 189).

The runbook: nothing it got wrong. The one fix after the review cost a second gate build, because tests read `configuration.adoc`.
