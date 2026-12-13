envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:52:01Z

# Candidate lesson: an 82-file residue PR exhausted the review loop-back ceiling and got a structural refusal from Sourcery

**Component:** plan orchestration / PR scoping (epic quality-improvements); plan-marshall:phase-6-finalize wait-region triage

**What happened:** PR #101 bundled residue from several earlier plans: 82 files, about 2630 changed lines. Sourcery refused to review it structurally because the diff exceeded its 150000-character cap. CodeRabbit raised new findings after each push, so each of the three fix pushes drew another round. The triage loop-back ran 1/3, 2/3 and 3/3 (LAST). One further finding at the merge barrier (the reopened walkthrough) came after the ceiling was spent.

**Evidence:**
- Work log 18:58:42Z "Loop-back iteration 1/3 ... 4 fix tasks (TASK-19..22)". 20:59:51Z "Loop-back iteration 3/3 (LAST) ... TASK-25 for finding 48f0de".
- Decision log 21:35:26Z: "sourcery refused_structural (optional, 150000 diff chars cap vs 2630 changed lines)".
- Fixed pr-comment findings: 8 from round 1, 2 from round 2 (9d585a, 967561), 1 from round 3 (48f0de).

**Proposed rule:** stage residue-collector plans so that each PR stays well under the Sourcery diff cap. Grouping by area (kit guards, views, i18n, docs) would also stop review fixes in one area from resetting the review of the others. The project's own memory already caps PRs at 100 files, and 82 files still drew three rounds, so a size cap counted in changed lines or characters is the binding one.
