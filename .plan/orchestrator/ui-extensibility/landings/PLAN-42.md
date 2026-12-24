# Landing Analysis: PLAN-42 — The leftovers of the web app, and the skills read what CI already measures

epic: ui-extensibility
workstream: WS-05
pr: #230, merged through the merge queue as `9b8f34a0` on 2026-12-23 (23:06:50Z), 67 files

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-fable-5-2`, effort not named). Written by the
> `analyze` verb from the inbox message `rb-42-web-app-leftovers-001.md`, checked against the merge commit, GitHub, CI, Sonar
> and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. A threat model fits 320 px | shipped | 8 cases in `mobile.spec.js` (four views, two languages), all passed in CI's Linux browser at the merge commit (per the leaf); `ThreatTable.svelte` and `DiffRecord.svelte` reflow, nothing is clipped |
| 2. The entry is announced by its name | shipped, wider than asked | `pending` on a level of `TriagePage`; seven lenses pass it (re-read in four); `catalogs/lens.test.ts` asserts what is said |
| 3. The gaps in the tags | shipped | `TagChips` in `ConflictPanel`, `TagsUnread` in five columns, the repeat read of the palette; `tagBlockOf` and `appliesTo` are gone (`git grep`, re-read) |
| 4. Three texts | shipped | the three help texts, the articles, the German severity words; "Beobachtung" aligned besides |
| 5. Three skills read what CI measures | shipped, with one file left by the spec (L2-1) | `/land-spec` gate 5 (`SKILL.md:204-210`), `/release` Step 0 (`:78-120`), both re-read |

## Three-Layer Analysis

One read-only `execution-context-level-5` leaf read the diff without the run's conclusions; the orchestrator re-read its four minor
findings. By reading only: no build, no test run.

**Verdict line.** No blocker, no major. Four minors, four infos.

- **L2-1 (minor, new, re-read).** The header of `.github/workflows/e2e-sweeps.yml:17-19` calls itself the contract and still says that the
  two skills read `e2e-sweeps-sweeps` only. The spec excluded the file.
- **L2-2 (minor, re-read).** The guard block of `/release` Step 0 prints the `status` of each target and ends with success for `failed`
  and `infrastructure_error`; the text below it stops the release. The text is right; only a reader of the exit code is misled.
- **L2-3 (minor, new, re-read).** `/land-spec` `:206` names `git diff --name-only origin/main...HEAD` without the worktree, and an empty
  answer satisfies "every changed file". It matters only when CI skipped Sonar for another reason.
- **L3-1 (minor, older behaviour, new sentence, re-read).** In `IsmsView.svelte:268-269`, `RisksView.svelte:312-313` and
  `IncidentsView.svelte:340-341` a refused object keeps "Loading…" as its crumb, because a refusal is no entry of `failures`;
  `visual-design.adoc:681-682` says that an object whose read failed is named by its id in every lens.
- Infos: an unknown assessment or practice in a SAMM address is never announced (`SammView.svelte:337-349`); `/e2e-sweep-findings` says
  two things about a broken run, both safe; the 320 px test skips elements inside a scroll container; `run-shards.js` may merge old
  local reports.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec | one pull request, no dependency, no `project.yml`, the sweeps workflow unchanged | conforms | the merge stat |
| spec | Sonar `0` at the head | conforms per the landing; no open finding on `main` is younger than 2026-12-23 | SonarCloud, read at the analysis |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | 14 threads, 0 unresolved, each with a reply; four reviews |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 5 of 5 |
| Run 51460043980 at `9b8f34a0` | sweeps 1300 of 1300, default 1083 of 1083, no flaky test (both result files read) |
| Tokens | unknown; `landing-check` `complete: false` for this key alone |
| Findings in CodeRabbit bodies | the landing counts 16; four answering comments cover them, read at GitHub |

- **The merge went on although `review-gate` said `merge_allowed: false`**, with the operator's yes: the gate read a phrase the reviewer
  quotes under every answer as an open concern on two resolved threads.
- Corrected: the landing names two commits no reviewer saw; CodeRabbit reviewed `4b6abc79` at 19:50Z, so only `18d6e05a` is one.
- Two hypotheses of the spec fell: seven lenses passed a loading title, not one; the 15 px in English held in edit only.

## Residue

L2-1, L2-2, L2-3 and the crumb of L3-1; one-shot reads that race the page under load in `theme-readability.spec.js`,
`threat-models.spec.js:227` and `navigation.spec.js:322`; a repeated failure of an object's read says nothing new. For
plan-marshall: `runbook_lane resolve --spec` does not see project skills, and the marker test of `review-gate`.

## Reconciliation Actions

- Row `queue/PLAN-42.json`: `running` to `shipped`, stamped, archived with its spec; WS-05 closes again.
- `epic.md`: three Watches closed and relocated to `history.md`; one added (the residue).
- PLAN-22: the sentence of L3-1 joins deliverable 2; its documentation-only check names the worktree (L2-3).
