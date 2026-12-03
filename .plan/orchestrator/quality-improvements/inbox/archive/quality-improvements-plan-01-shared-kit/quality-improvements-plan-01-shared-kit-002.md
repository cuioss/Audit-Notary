envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T13:55:04Z

id=pending
component=audit-notary-design
category=anti-pattern
created=2026-12-03
bundle=audit-notary

# A documentation statement of what the build enforces is checked against the config, not recalled

Review of the PR with the kit documentation took three rounds, all of the same kind: a sentence in the concept, the README or the design skill said the lint enforces a rule that `web-app/.stylelintrc.json` does not. The findings, one per round: `color()` is not on the disallowed list; `font-size` is only checked for `px`, so `rem` passes; a disable comment needs no reason (no `reportDescriptionlessDisables`); `color-mix()` is allowed in `tokens.css`; `outline: 0px` passes a rule that rejected `0` and `none`; "no literal `z-index`" only covers a bare integer.

## Cause

The author wrote the guarantee that the design rule states, and cited the lint as its mechanism without opening the rule.

## What ended the loop

One pass that read the whole guard paragraph (and its two copies in the README and the design skill) line by line against every override of the config and the lint script, and listed for each claim the rule and the file scope that carry it. A rule was widened only where the change was a one-line regex and the full lint still passed (the outline guard, with a boundary self-test); every other claim was narrowed to what the rule checks, and the design rule itself stayed stated as a review rule.

## Proposal

When a document names a mechanism, the task that writes it lists claim, rule, scope and a test case in its acceptance criteria, and the documentation review does the same line-by-line pass before the pull request is opened.
