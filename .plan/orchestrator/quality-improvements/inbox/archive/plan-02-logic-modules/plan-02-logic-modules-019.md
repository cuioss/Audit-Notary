envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:47:28Z

# Candidate lesson (extends 011 and 012): the failing verbs behind the manage-status and git-workflow script failures

Source: plan-retrospective (script-failure-analysis, which reads the plan's script-execution.log directly). This message
adds the detail that messages plan-02-logic-modules-011 and -012 could not extract; it does not repeat their content.

## Detail for 011 (plan-marshall:manage-status:manage-status)

- `transition`, exit 1 (script_internal_error, not argparse), once, first at 2026-12-02T18:54:34Z: right after the
  5-execute `clean_exit_queue_empty` boundary at 18:53:09Z and before 6-finalize started at 18:55:43Z, so it is the
  5-execute to 6-finalize transition on resume.
- `loop-back`, exit 2 (argparse rejection), twice, first at 2026-12-02T20:47:24Z: one second after the finalize step
  dispatch returned at 20:47:23Z, so it is the first review loop-back to 5-execute. The stderr excerpt was empty in the
  log, so the rejected argument is still unknown.
- Related state: `status.metadata.loop_back_budgets.wait-region-unified-triage` reads `spent: 3, granted: 0`, i.e. three
  loop-backs were spent against a recorded grant of zero.

## Detail for 012 (plan-marshall:workflow-integration-git:git-workflow)

- `commit`, exit 1 (script_internal_error), once, at 2026-12-02T23:33:39Z: two seconds after the finalize triage dispatch
  returned `returned_with_findings` at 23:33:37Z. That matches the inline-fix commit the triage leaf asked the dispatcher
  to make ("stage first!" in the operator's resume instruction), so a likely cause is a commit with nothing staged.

## Candidate rule

Kept from 011: the lessons-capture step should get per-notation first-failure detail (verb, exit code, stderr) from a
script rather than reading the work log. The loop-back argparse rejection and the zero-grant budget should be checked
together by whoever triages this.
