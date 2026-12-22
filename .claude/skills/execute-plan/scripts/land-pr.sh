#!/usr/bin/env bash
# Lands a pull request through the merge queue: refuses on a failing check, an unresolved review thread, 100 files or
# more, or a pull request that CodeRabbit has not reviewed; enqueues the squash merge, polls until MERGED, then updates
# main and lists the latest workflow runs of main.
#
# usage: land-pr.sh [--dry-run] [--without-bot-review] <pr> [repo]
#   --dry-run             run every guard, print the result and merge nothing
#   --without-bot-review  land without a CodeRabbit review; the output names the override
# The options may stand before or after <pr> and [repo]; an unknown option or a third argument is refused.
#
# The CodeRabbit guard accepts, in this order: the flag --without-bot-review, the label skip-bot-review, a review by
# coderabbitai[bot] on any head of the pull request, and a comment by coderabbitai[bot] with its verdict of a review
# without findings ("No actionable comments were generated in the recent review"), which is how such a review shows at
# GitHub: it leaves no review object (read on the merged pull requests #159, #125 and #93 of cuioss/Audit-Notary; a
# skipped or rate-limited pull request such as #208 has neither a review nor that sentence). A reply of CodeRabbit in a
# review thread is a review object with an empty body and does not count. A read that fails refuses: it never counts as
# reviewed, and the same holds for the read of the checks and of the number of files.
set -uo pipefail

USAGE="usage: land-pr.sh [--dry-run] [--without-bot-review] <pr> [repo]"
BOT_LOGIN="coderabbitai[bot]"
BOT_LABEL="skip-bot-review"
CLEAN_VERDICT="No actionable comments were generated in the recent review"

dry_run=0
without_bot_review=0
PR=""
REPO=""
positionals=0
for argument in "$@"; do
  case "$argument" in
    --dry-run) dry_run=1 ;;
    --without-bot-review) without_bot_review=1 ;;
    -*) echo "unknown option: $argument"; echo "$USAGE"; exit 2 ;;
    *)
      positionals=$((positionals + 1))
      case "$positionals" in
        1) PR="$argument" ;;
        2) REPO="$argument" ;;
        *) echo "unexpected argument: $argument"; echo "$USAGE"; exit 2 ;;
      esac ;;
  esac
done
case "$PR" in
  ''|*[!0-9]*) echo "the pull request must be a number: '$PR'"; echo "$USAGE"; exit 2 ;;
esac
REPO="${REPO:-cuioss/Audit-Notary}"
OWNER="${REPO%%/*}"; NAME="${REPO##*/}"

# Counts the non-empty lines of its input.
count_lines() { grep -c . || true; }

# Prints why the pull request passes the CodeRabbit guard and returns 0, or prints the refusal and returns 1.
bot_review_guard() {
  local labels reviews verdicts
  if [ "$without_bot_review" = 1 ]; then
    echo "OVERRIDE: --without-bot-review: landing without a CodeRabbit review"; return 0
  fi
  if ! labels=$(gh pr view "$PR" --repo "$REPO" --json labels --jq '.labels[].name' 2>/dev/null); then
    echo "REFUSED: the labels could not be read, so a CodeRabbit review is not established"; return 1
  fi
  if echo "$labels" | grep -qxF "$BOT_LABEL"; then
    echo "bot review: not required, the pull request carries the label $BOT_LABEL"; return 0
  fi
  if ! reviews=$(gh api "repos/$REPO/pulls/$PR/reviews" --paginate \
      --jq ".[] | select(.user.login == \"$BOT_LOGIN\") | select((.body // \"\") != \"\") | .commit_id" 2>/dev/null); then
    echo "REFUSED: the reviews could not be read, so a CodeRabbit review is not established"; return 1
  fi
  if [ "$(echo "$reviews" | count_lines)" -gt 0 ]; then
    echo "bot review: CodeRabbit reviewed $(echo "$reviews" | count_lines) time(s), last at commit $(echo "$reviews" | tail -1 | cut -c1-8)"
    return 0
  fi
  if ! verdicts=$(gh api "repos/$REPO/issues/$PR/comments" --paginate \
      --jq ".[] | select(.user.login == \"$BOT_LOGIN\") | select(.body | contains(\"$CLEAN_VERDICT\")) | .id" 2>/dev/null); then
    echo "REFUSED: the comments could not be read, so a CodeRabbit review is not established"; return 1
  fi
  if [ "$(echo "$verdicts" | count_lines)" -gt 0 ]; then
    echo "bot review: CodeRabbit reviewed without findings (its comment says so)"; return 0
  fi
  echo "REFUSED: CodeRabbit has not reviewed this pull request (no review, no verdict of a review without findings)."
  echo "  Wait for its review, or request one with the comment '@coderabbitai review' after a rate limit."
  echo "  The label $BOT_LABEL and the flag --without-bot-review land without one; use them only when the operator says so."
  return 1
}

# gh pr checks exits 0 only when every check passed or was skipped, so every other exit refuses: a failing or pending
# check, and a read that failed.
checks=$(gh pr checks "$PR" --repo "$REPO" 2>&1)
checks_exit=$?
failing=$(echo "$checks" | grep -E "fail|pending" | grep -v "^hint" || true)
if [ -n "$failing" ]; then
  echo "REFUSED: checks are not green:"; echo "$failing"; exit 1
fi
if [ "$checks_exit" -ne 0 ]; then
  echo "REFUSED: the checks are not green or could not be read (gh pr checks exited with $checks_exit):"
  echo "$checks" | grep -v "^hint" | head -20; exit 1
fi

unresolved=$(gh api graphql -f query="{repository(owner:\"$OWNER\",name:\"$NAME\"){pullRequest(number:$PR){reviewThreads(first:100){nodes{isResolved}}}}}" \
  --jq '[.data.repository.pullRequest.reviewThreads.nodes[]|select(.isResolved|not)]|length' 2>&1)
if [ "$unresolved" != "0" ]; then
  echo "REFUSED: unresolved review threads: $unresolved (reply to and resolve every comment first)"; exit 1
fi

files=$(gh pr view "$PR" --repo "$REPO" --json files --jq '.files|length' 2>/dev/null)
case "$files" in
  ''|*[!0-9]*) echo "REFUSED: the number of files could not be read"; exit 1 ;;
esac
echo "files: $files"
if [ "$files" -ge 100 ]; then echo "REFUSED: $files files (limit 100): split the PR"; exit 1; fi

bot_review_guard || exit 1

if [ "$dry_run" = 1 ]; then
  echo "DRY RUN: every guard passed; nothing was enqueued or merged"; exit 0
fi

gh pr merge "$PR" --repo "$REPO" --squash 2>&1 | grep -v "^hint\|^  -\|gh event" || true

state=""
for _ in $(seq 1 60); do
  state=$(gh pr view "$PR" --repo "$REPO" --json state --jq .state 2>/dev/null || true)
  [ "$state" = MERGED ] && break
  [ "$state" = CLOSED ] && { echo "PR was closed without a merge (removed from the queue?)"; exit 1; }
  sleep 20
done
echo "state: ${state:-unknown}"
[ "$state" = MERGED ] || { echo "not merged yet: run again or look at the merge queue"; exit 1; }

git checkout main 2>&1 | tail -1
git pull 2>&1 | tail -1
git log --oneline -3
gh run list --repo "$REPO" --branch main --limit 6 --json name,status,conclusion --jq '.[]|"\(.name) \(.status) \(.conclusion)"'
