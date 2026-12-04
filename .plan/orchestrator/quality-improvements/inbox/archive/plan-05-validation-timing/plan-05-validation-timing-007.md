envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:13:21Z

Candidate lesson (source: script-failure cluster `plan-marshall:manage-architecture:architecture`, 1 argparse rejection).

2026-12-03T23:10:39Z: `architecture.py --plan-id plan-05-validation-timing search --content --pattern 'browser checks it again'` was rejected with exit 2. The `--plan-id` flag was placed before the `search` verb, where the architecture script does not accept it.

Flag-position recurrence: check where (and whether) the script's parser declares `--plan-id` before appending it; the architecture `search --content` call does not take a pre-verb `--plan-id`.
