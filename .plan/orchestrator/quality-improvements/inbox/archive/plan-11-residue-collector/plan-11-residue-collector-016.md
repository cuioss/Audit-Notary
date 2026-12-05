envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:58:00Z

# Candidate lesson: five argparse rejections left no stderr in the script log, so they cannot be classified

**Component:** plan-marshall:manage-solution-outline, plan-marshall:manage-status, plan-marshall:manage-findings (callers) / plan-marshall:tools-script-executor (failure logging)

**What happened:** five script calls in this plan exited 2 (an argparse rejection): manage-solution-outline get-deliverable three times (first 2026-12-05T15:02:46Z), manage-status halt_continuation once (19:57:08Z) and manage-findings qgate once (21:49:34Z). The script log recorded each failure with an empty stderr excerpt. The failure-analysis aspect could only class them as argparse_other: it cannot tell an invented verb from an invented flag or a missing required flag, so the canonical-invocation fix cannot be pointed at the right line.

**Evidence:** retrospective script-failure-analysis fragment: 6 failures, 4 unique; the three argparse rows carry stderr_excerpt "" and subtype argparse_other.

**Proposed rule:** two parts. (1) The executor keeps the argparse usage/error line in the script-log entry of every exit-2 call. (2) Callers of these three verbs check the flags against each script's canonical-invocation block; get-deliverable was rejected three times in a row, which points at a recurring drift between the workflow prose and the parser.
