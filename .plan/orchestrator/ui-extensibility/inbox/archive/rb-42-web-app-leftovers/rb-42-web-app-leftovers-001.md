envelope_version=1
sender_type=plan
sender_id=rb-42-web-app-leftovers
epic=ui-extensibility
kind=landing
created=2026-12-23T23:44:12Z

```landing-facts
schema=landing-facts/1
plan_id=rb-42-web-app-leftovers
epic=ui-extensibility
pr=#230
merge_state=merged
cleanup_owed=false
deliverables_total=5
deliverables_done=5
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2304
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=16
review_body_findings_handled=16
sonar_open_new_issues=0
```

## Deliverables

One pull request, #230, merge commit `9b8f34a0`.

1. A threat model fits 320 px: `ThreatTable` and `DiffRecord`; `mobile.spec.js` *a threat model at 320 px*, 8 of 8 in the Linux browser at the head `18d6e05a` (5 of 8 failed before).
2. An object is announced by its name, never as "Loading…": `TriagePage` takes `pending` on a level; all seven lenses pass it; an object whose read failed is said by its id in every lens.
3. Tags: `ConflictPanel` shows `TagChips` on both sides; the five columns keep their rows and show `TagsUnread` with *Try again*; the command palette reads again; `tagBlockOf` and `appliesTo` are gone (the `git grep` of the spec returns nothing).
4. Three texts: help of the issue lists, the English add acts, the German severity fallbacks.
5. Three skills and the pages read both results of `e2e-sweeps.yml`; `/land-spec` holds the documentation-only exception. The run at the merge commit, read by this run: run 51460043980 (push, head `9b8f34a0`), `e2e-sweeps-sweeps` `passed` with 1300 of 1300 and `e2e-sweeps-default` `passed` with 1083 of 1083, no flaky test in either.

At the head: `verify -Ppre-commit` green without a rewrite (4367 Vitest tests), default end-to-end target 1083 passed, sweeps 1300 passed, checks green, Sonar 0 open at `18d6e05a` (quality gate OK, 98.4 % new coverage).

## Hypotheses

- Refuted: "no other lens passes a loading title to `TriagePage`". Seven lenses did; the fix is in the template (`pending` on a level), not in the Catalogs lens.
- Refuted in part: the overflow of 15 px in English held in edit only, not read-only.

## Findings

- The German fallback of `observation` differed too ("Hinweis", served "Beobachtung"); the spec named two of the three words.
- `ConflictPanel` gets no schema in `IncidentSheet` and `ThreatModelSheet`: their conflicts hold no tag field.
- In six lenses the failure of a read stayed over the next object, and a notice took back sentences by their text, also those of another notice. Both came out of the review and are fixed (`announceOwned()` in the announcer).
- `runbook_lane resolve --spec` fails for this spec with `named_skill_not_found`: it does not see the project skills the spec names. The lane values were taken from the sibling plan PLAN-22.
- Executor 0.1.2304, lane 0.1.2312: skew of 8 in the last number, continued as the runbook allows.
- `review-gate` reported `thread_concern_remains` for two resolved threads on `TagsUnread.svelte` (`PRRT_kwDOV1sVzM7IGrwh`, `PRRT_kwDOV1sVzM7ILvCX`). In both the reviewer wrote that the change addresses the finding; the gate matched "still present" and "must not" in the learning the reviewer quotes under every answer on that file. No answer of the reviewer can discharge it.
- `review-gate` counted 0 review-body findings; the own count over four reviews is 16.
- The machine was loaded by other work (load 17 to 200). Tests that failed once in a full run and pass alone, none touched: `login.spec.js` sign-out, `reports.spec.js` German, `samm-completion.spec.js:1007`, `threat-models.spec.js:227`, `navigation.spec.js:322`; unit tests `persons.test.ts`, `configuration.test.ts`; sweep timeouts of *due without a release request* and *settings.configuration with every section open*.
- `theme-readability.spec.js` *a release that is to be checked again*: reads the state of the mock once when the notice shows, but the release flow sets the notice before the read that moves the mock on. Failed once in a full run and 1 of 6 alone; not touched.
- Formatting of the web app's test files is not enforced by the build: four test files are unformatted at `main`.

## Decisions taken without asking

- Changed although the spec did not name them: `doc/development/releasing.adoc`, `CLAUDE.md`, the mock's `admin-category-isms.json`, `web-e2e/scripts/run-shards.js` (a shard that writes no report fails the result), a comment in `sweep-report.js`, `isms.spec.js` (`expect.poll` for a one-shot read of the list), the refusal notice and the failure handling of the lenses, `announceOwned()`, `web-e2e/README.adoc`.
- Declined in the review, with the reason in the pull request: a shared definition of the two targets (four times), the header comment of `.github/workflows/e2e-sweeps.yml` (the spec excludes the file), a report directory per run, a second failure sentence while another failure keeps the notice, an exit code for `failed` in the release check block.
- No attribution trailer on the commits: the session's instruction replaced the trailer of `resolve`.
- Commits no reviewer saw: `4b6abc79` (Sonar `typescript:S3776`, an extraction) and `18d6e05a` (the fixes of the fourth review). CodeRabbit reviewed four heads; Sourcery declined (monthly allowance used up).
- Not captured in the screenshot critique: configuration history and activation view, the notice in forced colours, the busy state of *Try again*, the conflict chips while the catalogs cannot be read, the crumb with an id after a failed read.

## Questions asked

- Whether the pull request may go to the merge queue although `review-gate` reports `thread_concern_remains` for the two resolved threads: yes ("yes, hand it to the merge queue"). The gate still reported `merge_allowed: false` at the merge; every other condition of gate 5 held.

## Residue

- The header comment of `.github/workflows/e2e-sweeps.yml` still says that two skills read `e2e-sweeps-sweeps` only.
- A lens shows one failure at a time: an object whose read fails while another failure keeps the notice is named by its id and gets no sentence of its own.
- A retry of an object's read that fails again with the same text says nothing new.
- `TagsUnread` finds the list it stands in by the DOM.
- The one-shot reads in `theme-readability.spec.js` (release to be checked again), `threat-models.spec.js:227` and `navigation.spec.js:322` race the page under load.
- The runbook: `resolve` cannot see project skills; the gate's marker test reads a reviewer's quoted learning as the reviewer's verdict; each push drew a further review with new findings.
