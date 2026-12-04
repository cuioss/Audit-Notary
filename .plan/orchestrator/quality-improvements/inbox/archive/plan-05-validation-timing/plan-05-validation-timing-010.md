envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:13:41Z

Candidate lesson (source: finalize observation, host Bash ceiling).

A long `ci pr wait-for-comments` call run in the foreground exceeded the host's foreground Bash ceiling of about 180 s and was moved to the background by the harness, so the synchronous return path was lost and the result had to be collected afterwards.

Possible rule: bound the wait of `ci pr wait-for-comments` below the host's foreground ceiling (resolved through the platform-runtime bash-timeout seam), or run it through the orchestrator's sanctioned await-long-running path, instead of a single long foreground call.
