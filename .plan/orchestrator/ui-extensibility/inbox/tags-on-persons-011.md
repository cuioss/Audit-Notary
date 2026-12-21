envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:17Z

## Candidate lesson: mirrored mock data and the mock README drift from the source they mirror

Source signal: review-bot findings on PR #195 (plan tags-on-persons), resolved fixed.

Records:
- f5abe6 (CodeRabbit, directory-person-p-4c1a9e.json:13, TASK-25): in workshop#large-directory the person reads carry tags while the rows of directory-persons-large.json do not, so `tagAll=company:gip` excludes Alex, Jordan, Lea and Mira. Fixed by copying the tags and extending the consistency test.
- 3c8c61 item 4 (CodeRabbit review body, accepted without change): asked to derive those tag arrays from the person reads instead of copying them; the plan kept the copy plus the drift test, as in the first review round.
- efeb55 (CodeRabbit, web-mock/README.adoc:909, TASK-25): the README still said the mock ignores q and team on the persons list, although the base list now goes through the directory-persons handler that applies them.

What happened: the plan changed mock behaviour and person data in one place and left two mirrors (the large-directory rows, the README statement) unchanged; both were caught by the review, not by the plan.

Possible corrective direction: when a deliverable changes what the mock answers or the data of an entity, list the mirrors of that fact (fixture rows, README rows) as affected files; or derive the mirror at load time.
