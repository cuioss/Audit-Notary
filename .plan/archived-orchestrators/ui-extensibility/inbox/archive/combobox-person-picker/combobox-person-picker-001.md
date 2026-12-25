envelope_version=1
sender_type=plan
sender_id=combobox-person-picker
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T22:36:34Z

## Candidate lesson: CodeRabbit finds real defects in new UI/mock code; the quota can run out before the last head

**Source signal**: `signal_automated_review_count` (12 CodeRabbit inline findings on PR #133 remediated in the run: 6ea653 and 10 more, in `Combobox.svelte` (4), `PersonPicker.svelte` (1), `a11y-sweep.spec.js` (1) and `MockEngine.java` (5)).

**What happened**: The review of the new `Combobox` component and its mock found a keyed-each duplicate key when one person is in two teams of one path, plus several mock-engine problems (blank trimming, initials). One of them (973cbf) was a quadratic end-anchored regex in `MockEngine.java`; the fix was a linear `blanksTrimmed` helper, and the test added for it checks the result only, with no timing assertion, so it does not prove the cost is gone.

**Why it matters**: A review bot only reviews what its quota allows. The last two commits (the 973cbf fix and a simplify change) were never reviewed by CodeRabbit because its free limit was used up.

**Candidate rule**: after a fix round, expect the last head to be unreviewed when the bot is rate limited; plan the fix round so that the final small commits stay small, and say in the PR that they are unreviewed.
