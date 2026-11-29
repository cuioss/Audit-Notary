#!/usr/bin/env bash
# Waits for the CI conclusions and the CodeRabbit check of a pull request; requests one CodeRabbit review when it is
# rate limited for minutes. Prints a final result, or "still waiting" after about nine minutes: run it again.
# usage: wait-pr.sh <pr> [repo]
set -uo pipefail
PR="${1:?usage: wait-pr.sh <pr> [repo]}"
REPO="${2:-cuioss/Audit-Notary}"
requested=0
start=$(date +%s)

while true; do
  checks=$(gh pr checks "$PR" --repo "$REPO" 2>&1 || true)
  ci=0
  if echo "$checks" | grep -qE "integration-tests / conclusion.*(pass|fail)" \
     && echo "$checks" | grep -qE "build / conclusion.*(pass|fail)"; then
    ci=1
  fi
  cr=$(echo "$checks" | grep -E "^CodeRabbit" | awk '{print $2}')

  if [ "$ci" = 1 ] && { [ "$cr" = pass ] || [ "$cr" = fail ]; }; then break; fi

  if [ "$ci" = 1 ] && [ "$cr" = skipping ] && [ "$requested" = 0 ]; then
    wait_text=$(gh pr view "$PR" --repo "$REPO" --json comments \
      --jq '[.comments[]|select(.author.login=="coderabbitai")|.body]|last' 2>/dev/null \
      | grep -oE "available in [0-9]+ (minutes|minute|hours|hour)" | head -1)
    echo "coderabbit rate limited: ${wait_text:-unknown}"
    n=$(echo "$wait_text" | grep -oE "[0-9]+")
    unit=$(echo "$wait_text" | grep -oE "hour|minute")
    if [ "$unit" = hour ]; then echo "HOURS wait; stop (the bot is skipped for this push)"; break; fi
    if [ -z "$n" ]; then echo "CodeRabbit skipped without a wait time (no review included, or skipped by label); stop"; break; fi
    sleep $(( (n + 1) * 60 ))
    gh pr comment "$PR" --repo "$REPO" --body "@coderabbitai review" >/dev/null
    requested=1
  fi

  if [ $(( $(date +%s) - start )) -gt 540 ]; then
    echo "still waiting (ci=$ci coderabbit=${cr:-none})"
    exit 0
  fi
  sleep 20
done

echo "---"
gh pr checks "$PR" --repo "$REPO" 2>&1 | grep -vE "pass|skipping|^hint|^  -|gh event" || true
echo "inline comments: $(gh api "repos/$REPO/pulls/$PR/comments" --paginate --jq length 2>/dev/null | paste -sd+ - | bc)"
