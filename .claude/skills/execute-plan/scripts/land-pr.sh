#!/usr/bin/env bash
# Lands a pull request through the merge queue: refuses on a failing check or an unresolved review thread, enqueues the
# squash merge, polls until MERGED, then updates main and lists the latest workflow runs of main.
# usage: land-pr.sh <pr> [repo]
set -uo pipefail
PR="${1:?usage: land-pr.sh <pr> [repo]}"
REPO="${2:-cuioss/Audit-Notary}"
OWNER="${REPO%%/*}"; NAME="${REPO##*/}"

failing=$(gh pr checks "$PR" --repo "$REPO" 2>&1 | grep -E "fail|pending" | grep -v "^hint" || true)
if [ -n "$failing" ]; then
  echo "REFUSED: checks are not green:"; echo "$failing"; exit 1
fi

unresolved=$(gh api graphql -f query="{repository(owner:\"$OWNER\",name:\"$NAME\"){pullRequest(number:$PR){reviewThreads(first:100){nodes{isResolved}}}}}" \
  --jq '[.data.repository.pullRequest.reviewThreads.nodes[]|select(.isResolved|not)]|length' 2>&1)
if [ "$unresolved" != "0" ]; then
  echo "REFUSED: unresolved review threads: $unresolved (reply to and resolve every comment first)"; exit 1
fi

files=$(gh pr view "$PR" --repo "$REPO" --json files --jq '.files|length')
echo "files: $files"
if [ "$files" -ge 100 ]; then echo "REFUSED: $files files (limit 100): split the PR"; exit 1; fi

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
