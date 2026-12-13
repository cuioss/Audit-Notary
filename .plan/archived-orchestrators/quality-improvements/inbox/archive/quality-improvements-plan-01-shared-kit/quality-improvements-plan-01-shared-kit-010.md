envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=landing
created=2026-12-03T14:02:56Z

## What landed

quality-improvements-plan-01-shared-kit shipped as #87 (merged) — the last of four stacked pull requests; slices 1 to 3 landed earlier as #82, #84 and #86.

```landing-facts
schema=landing-facts/1
plan_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
pr=#87
merge_state=merged
cleanup_owed=false
deliverables_total=7
deliverables_done=7
total_tokens=29413968
total_wall_seconds=317717.0
harness=claude
model=claude-sonnet-5-5
effort=unknown
plugin_version=0.1.2183
executor_version=0.1.2183
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done
unresolved_review_threads=0
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=unknown
```

## Residue

- The change was 142 files and a pull request is limited to 100, so it shipped as four stacked pull requests, three of them by hand outside the finalize pipeline (#82 D1 to D3 and the spec fixes, #84 D4 and D5, #86 D6); finalize ran on the last slice (#87: the documentation D7 plus a hardening of the eleven e2e sign-in helpers). The per-deliverable figures above are for the whole plan, the pull-request figures (threads, review bodies) for #87 only. The plan's own change record covers #87 (18 files), so retrospective checks that compare it with the declared 108 files report the rest as unshipped though all seven deliverables shipped.
- Review rounds on #87 (5 + 2 inline comments, all fixed and resolved): every one was a documentation sentence stating a lint guarantee the config does not give. One fix widened a guard: the `outline` rule of the kit in `web-app/.stylelintrc.json` now also rejects `0px`, `0rem`, `0em` and rejects `none`/`0` at any position, with a boundary self-test (`web-app/src/styles/stylelint.test.ts`). The other fixes narrowed documentation.
- The sharded Playwright end-to-end run on the final tree passed 1018 of 1020 specs before the helper hardening; the two failures (first view after sign-in, 5 s default) were addressed by the helper change and checked alone in repeats, not by a second full run. The accessibility and theming sweeps run only on `main` in CI after the merge; nothing here has read their result.
- Open for the owner, recorded in `doc/concepts/visual-design.adoc`: a browser-support target (the Disclosure's `hidden="until-found"` and the icon's `preserve-parent-color` are kept as progressive enhancements until one is declared), the three `:global` reach-ins that stay, the design skill's screenshot critique (section 6) that was not run, and the margin column that can still overflow.
- Local branches left on the machine for the owner to delete: `feature/quality-improvements-plan-01-shared-kit-d1-d3`, `-d4-d5`, `-d6` and the backups `-d4-d5-orig`, `-d6-orig`, `-orig` (the original unsquashed history).
