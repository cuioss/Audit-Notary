#!/usr/bin/env bash
#
# Copyright © 2026-present Oliver Wolff
#
# SPDX-License-Identifier: FSL-1.1-ALv2
#
# Licensed under the Functional Source License, Version 1.1, ALv2 Future License
# (the "License"); you may not use this file except in compliance with the License.
# The License is in the file LICENSE.md at the root of this repository and at
# https://github.com/cuioss/Audit-Notary/blob/main/LICENSE.md.
#
# The scenario menu of web-mock/start.sh, driven from here-strings, without a terminal, a mock or a Maven build:
# the listing comes from primary.txt, the choices and the stop entry work, and the switch call goes to a stand-in that
# records the request. Run by hand (no CI job runs it): bash web-mock/scripts/start-menu.test.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MOCK_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SCENARIOS_DIR="$MOCK_DIR/src/main/resources/scenarios"
# shellcheck source=start-menu.sh
. "$SCRIPT_DIR/start-menu.sh"

# Temporary files belong under .plan/temp/ of the repository (AGENTS.md, Temporary Files); TMPDIR is not consulted, which
# on macOS always names the system temp directory.
TEMP_ROOT="$MOCK_DIR/../.plan/temp"
mkdir -p "$TEMP_ROOT"
TEST_DIR="$(mktemp -d "$TEMP_ROOT/start-menu-test.XXXXXX")"
trap 'rm -rf "$TEST_DIR"' EXIT

FAILURES=0
CHECKS=0
CURRENT_CASE=""

fail() {
    printf 'FAIL [%s]: %s\n' "$CURRENT_CASE" "$1" >&2
    FAILURES=$((FAILURES + 1))
}

assert_equal() {
    CHECKS=$((CHECKS + 1))
    if [ "$1" != "$2" ]; then
        fail "expected '$2', got '$1'"
    fi
}

assert_contains() {
    CHECKS=$((CHECKS + 1))
    case "$1" in
        *"$2"*) ;;
        *) fail "expected to find '$2' in: $1" ;;
    esac
}

assert_not_contains() {
    CHECKS=$((CHECKS + 1))
    case "$1" in
        *"$2"*) fail "expected no '$2' in: $1" ;;
    esac
}

count_of() {
    grep -o -F -- "$2" <<<"$1" | wc -l | tr -d ' '
}

# The recorders: the real menu calls these in the current shell or in a command substitution, so they write to files.
CALLS_FILE="$TEST_DIR/calls"
REQUESTS_FILE="$TEST_DIR/requests"
STUB_STATUS=200
STUB_BODY='{"scenario":"read-only","state":"ready"}'
STUB_RC=0

reset_recorders() {
    : >"$CALLS_FILE"
    : >"$REQUESTS_FILE"
    STUB_STATUS=200
    STUB_BODY='{"scenario":"read-only","state":"ready"}'
    STUB_RC=0
}

menu_start_mock() {
    echo "start $1" >>"$CALLS_FILE"
}

menu_stop_all() {
    echo "stop" >>"$CALLS_FILE"
}

# The stand-in for the control plane: the body, then the status on a last line, as mock_request prints them.
mock_request() {
    echo "$1 $2 ${3:-}" >>"$REQUESTS_FILE"
    printf '%s\n%s' "$STUB_BODY" "$STUB_STATUS"
    return "$STUB_RC"
}

calls() {
    tr '\n' ',' <"$CALLS_FILE"
}

requests() {
    tr '\n' ',' <"$REQUESTS_FILE"
}

# The entries primary.txt names, read here without the code under test.
EXPECTED_NAMES=()
while IFS= read -r line; do
    case "$line" in
        '' | '#'*) ;;
        *) EXPECTED_NAMES+=("$line") ;;
    esac
done <"$SCENARIOS_DIR/primary.txt"
ENTRY_COUNT="${#EXPECTED_NAMES[@]}"
STOP_NUMBER=$((ENTRY_COUNT + 1))

menu_load_scenarios "$SCENARIOS_DIR"
reset_recorders

CURRENT_CASE='the listing is exactly the entries of primary.txt, each with a description'
assert_equal "${#MENU_NAMES[@]}" "$ENTRY_COUNT"
assert_equal "${MENU_NAMES[*]}" "${EXPECTED_NAMES[*]}"
for index in "${!MENU_NAMES[@]}"; do
    if [ -z "${MENU_DESCRIPTIONS[$index]}" ]; then
        fail "no description for ${MENU_NAMES[$index]}"
    fi
done
assert_contains "${MENU_DESCRIPTIONS[0]}" "assessor"

CURRENT_CASE='workshop is the default entry'
assert_equal "$MENU_DEFAULT_SCENARIO" "workshop"
assert_equal "$(menu_default_index)" "1"
LISTING="$(menu_show true)"
assert_contains "$LISTING" "1) workshop (default)"
assert_equal "$(count_of "$LISTING" "(default)")" "1"
for index in "${!MENU_NAMES[@]}"; do
    assert_contains "$LISTING" "${MENU_NAMES[$index]}"
    assert_contains "$LISTING" "${MENU_DESCRIPTIONS[$index]}"
done

CURRENT_CASE='the stop entry is the last entry of the listing, and q is offered'
assert_contains "$LISTING" "$STOP_NUMBER) stop"
assert_contains "$LISTING" "q) quit the menu and leave the mock running"
assert_not_contains "$LISTING" "$((STOP_NUMBER + 1))) "

CURRENT_CASE='the listing of a foreground start has no stop entry'
LISTING_ONCE="$(menu_show false)"
assert_not_contains "$LISTING_ONCE" "stop"
assert_contains "$LISTING_ONCE" "q) quit without starting the mock"

CURRENT_CASE='an empty line chooses the default entry'
STATUS=0
menu_pick true <<<"" >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "0"
assert_equal "$MENU_CHOICE" "workshop"

CURRENT_CASE='a valid number chooses its entry, with spaces and a leading zero too'
for input in "3" " 3 " "03"; do
    STATUS=0
    menu_pick true <<<"$input" >"$TEST_DIR/out" || STATUS=$?
    assert_equal "$STATUS" "0"
    assert_equal "$MENU_CHOICE" "${EXPECTED_NAMES[2]}"
done

CURRENT_CASE='an invalid entry is reported, the list is shown again and nothing defaults'
STATUS=0
menu_pick true <<<$'nonsense\n2\n' >"$TEST_DIR/out" || STATUS=$?
OUT="$(cat "$TEST_DIR/out")"
assert_equal "$STATUS" "0"
assert_equal "$MENU_CHOICE" "${EXPECTED_NAMES[1]}"
assert_contains "$OUT" "Invalid selection 'nonsense'"
assert_equal "$(count_of "$OUT" "Scenarios:")" "2"

CURRENT_CASE='0, a number past the stop entry and an oversized number are invalid'
STATUS=0
menu_pick true <<<$'0\n99\n123456789012345678901234567890\nq\n' >"$TEST_DIR/out" || STATUS=$?
OUT="$(cat "$TEST_DIR/out")"
assert_equal "$STATUS" "2"
assert_equal "$MENU_CHOICE" ""
assert_equal "$(count_of "$OUT" "Invalid selection")" "3"

CURRENT_CASE='q ends the menu without a choice'
for input in "q" "Q"; do
    STATUS=0
    menu_pick true <<<"$input" >"$TEST_DIR/out" || STATUS=$?
    assert_equal "$STATUS" "2"
    assert_equal "$MENU_CHOICE" ""
done

CURRENT_CASE='the end of the input ends the menu without a choice'
STATUS=0
menu_pick true </dev/null >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "2"
assert_equal "$MENU_CHOICE" ""

CURRENT_CASE='a choice followed by the end of the input without a newline is taken as that choice'
# printf, not a here-string: a here-string appends the newline that the case is about.
STATUS=0
menu_pick true < <(printf '2') >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "0"
assert_equal "$MENU_CHOICE" "${EXPECTED_NAMES[1]}"
STATUS=0
menu_pick true < <(printf '%s' "$STOP_NUMBER") >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "1"
STATUS=0
menu_pick true < <(printf 'q') >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "2"
STATUS=0
menu_pick true < <(printf 'nonsense') >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "2"
assert_equal "$MENU_CHOICE" ""
assert_contains "$(cat "$TEST_DIR/out")" "Invalid selection 'nonsense'"

CURRENT_CASE='the end of the input on an empty line still ends the menu, with the output of before'
STATUS=0
menu_pick true </dev/null >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "2"
assert_equal "$MENU_CHOICE" ""
assert_equal "$(count_of "$(cat "$TEST_DIR/out")" "Invalid selection")" "0"

CURRENT_CASE='the stop entry is returned as such, and is no entry when the list has none'
STATUS=0
menu_pick true <<<"$STOP_NUMBER" >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "1"
STATUS=0
menu_pick false <<<"$STOP_NUMBER"$'\nq\n' >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "2"
assert_contains "$(cat "$TEST_DIR/out")" "Invalid selection '$STOP_NUMBER'"

CURRENT_CASE='the first choice starts the mock, a later one switches it, the stop entry stops and ends'
reset_recorders
menu_run false <<<$'2\n3\n'"$STOP_NUMBER"$'\n' >"$TEST_DIR/out"
OUT="$(cat "$TEST_DIR/out")"
assert_equal "$(calls)" "start ${EXPECTED_NAMES[1]},stop,"
assert_equal "$(requests)" 'POST /mock/scenario {"scenario":"'"${EXPECTED_NAMES[2]}"'"},'
assert_equal "$(count_of "$OUT" "Scenarios:")" "3"
assert_contains "$OUT" "The mock now runs the scenario 'read-only'"

CURRENT_CASE='a mock that already runs is switched by the first choice, not started again'
reset_recorders
menu_run true <<<$'3\nq\n' >"$TEST_DIR/out"
assert_equal "$(calls)" ""
assert_equal "$(requests)" 'POST /mock/scenario {"scenario":"'"${EXPECTED_NAMES[2]}"'"},'

CURRENT_CASE='q and the end of the input leave the mock as it is'
reset_recorders
menu_run false <<<$'1\nq\n' >"$TEST_DIR/out"
assert_equal "$(calls)" "start workshop,"
reset_recorders
menu_run false <<<"4" >"$TEST_DIR/out"
assert_equal "$(calls)" "start ${EXPECTED_NAMES[3]},"

CURRENT_CASE='the stop entry first stops without starting or switching anything'
reset_recorders
menu_run false <<<"$STOP_NUMBER" >"$TEST_DIR/out"
assert_equal "$(calls)" "stop,"
assert_equal "$(requests)" ""

CURRENT_CASE='the stop entry stops the mock, and the dev server of every port the web-app directory has a PID file for'
STOP_TREE="$TEST_DIR/stop-tree"
mkdir -p "$STOP_TREE/mock" "$STOP_TREE/app/target"
# The stand-ins record their call; a stop of the port in STOP_FAIL_PORT, or any stop when STOP_EXIT is set, fails.
for kind in mock app; do
    printf '#!/usr/bin/env bash\necho "%s $*" >>"%s"\nif [ "${STOP_FAIL_PORT:-}" = "$2" ]; then exit 1; fi\nexit "${STOP_EXIT:-0}"\n' \
        "$kind" "$STOP_TREE/log" >"$STOP_TREE/$kind/stop.sh"
    chmod +x "$STOP_TREE/$kind/stop.sh"
done
: >"$STOP_TREE/log"
(unset AUDIT_NOTARY_WEB_PORT; menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app")
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,"
echo 4242 >"$STOP_TREE/app/target/web-app-5173.pid"
: >"$STOP_TREE/log"
(unset AUDIT_NOTARY_WEB_PORT; menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app")
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,app -p 5173,"
: >"$STOP_TREE/log"
(AUDIT_NOTARY_WEB_PORT=05173 menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app")
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,app -p 5173,"
: >"$STOP_TREE/log"
(AUDIT_NOTARY_WEB_PORT=5199 menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app")
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,app -p 5173," # the variable no longer decides which port
STATUS=0
(unset AUDIT_NOTARY_WEB_PORT; STOP_EXIT=1 menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app") >/dev/null 2>&1 || STATUS=$?
assert_equal "$STATUS" "1"
: >"$STOP_TREE/log"
STATUS=0
(unset AUDIT_NOTARY_WEB_PORT; STOP_EXIT=1 menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app") >/dev/null 2>&1 || STATUS=$?
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,app -p 5173,"

CURRENT_CASE='two PID files with different ports are both stopped, and a failed stop still gives a failure status'
echo 4343 >"$STOP_TREE/app/target/web-app-5180.pid"
: >"$STOP_TREE/log"
STATUS=0
(unset AUDIT_NOTARY_WEB_PORT; menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app") || STATUS=$?
assert_equal "$STATUS" "0"
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,app -p 5173,app -p 5180,"
: >"$STOP_TREE/log"
STATUS=0
(unset AUDIT_NOTARY_WEB_PORT; STOP_FAIL_PORT=5173 menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app") >/dev/null 2>&1 || STATUS=$?
assert_equal "$STATUS" "1"
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,app -p 5173,app -p 5180," # the second is tried after the first failed
: >"$STOP_TREE/log"
STATUS=0
(unset AUDIT_NOTARY_WEB_PORT; STOP_FAIL_PORT=7420 menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app") >/dev/null 2>&1 || STATUS=$?
assert_equal "$STATUS" "1"
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,app -p 5173,app -p 5180,"
# What is no PID file of a dev server port is left alone: another name, a port with a leading zero or past 65535, a log file.
: >"$STOP_TREE/log"
rm -f "$STOP_TREE/app/target/web-app-5173.pid" "$STOP_TREE/app/target/web-app-5180.pid"
echo 1 >"$STOP_TREE/app/target/web-app-abc.pid"
echo 1 >"$STOP_TREE/app/target/web-app-05173.pid"
echo 1 >"$STOP_TREE/app/target/web-app-99999.pid"
echo 1 >"$STOP_TREE/app/target/web-app-999999999999999999999.pid"
echo 1 >"$STOP_TREE/app/target/web-app-5173.log"
echo 1 >"$STOP_TREE/app/target/other-5173.pid"
(unset AUDIT_NOTARY_WEB_PORT; menu_stop_servers "$STOP_TREE/mock" 7420 "$STOP_TREE/app")
assert_equal "$(tr '\n' ',' <"$STOP_TREE/log")" "mock -p 7420,"

CURRENT_CASE='a stop that fails is not reported as a success'
reset_recorders
menu_stop_all() {
    echo "stop" >>"$CALLS_FILE"
    return 1
}
STATUS=0
menu_run false <<<"$STOP_NUMBER" >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "1"
menu_stop_all() {
    echo "stop" >>"$CALLS_FILE"
}
STATUS=0
menu_run false <<<"$STOP_NUMBER" >"$TEST_DIR/out" || STATUS=$?
assert_equal "$STATUS" "0"

CURRENT_CASE='the mock refuses a switch: its answer is reported and the menu goes on'
reset_recorders
STUB_STATUS=404
STUB_BODY='{"outcome":"MOCK_UNKNOWN_SCENARIO","scenario":"x"}'
menu_run true <<<$'2\n3\nq\n' >"$TEST_DIR/out" 2>"$TEST_DIR/err"
ERR="$(cat "$TEST_DIR/err")"
assert_contains "$ERR" "refused the switch to '${EXPECTED_NAMES[1]}' (HTTP 404)"
assert_contains "$ERR" "MOCK_UNKNOWN_SCENARIO"
assert_equal "$(count_of "$(requests)" "POST /mock/scenario")" "2"
assert_not_contains "$(cat "$TEST_DIR/out")" "The mock now runs"

CURRENT_CASE='a mock that does not answer is reported and the menu goes on'
reset_recorders
STUB_RC=7
STUB_STATUS=000
STUB_BODY=''
menu_run true <<<$'2\nq\n' >"$TEST_DIR/out" 2>"$TEST_DIR/err"
assert_contains "$(cat "$TEST_DIR/err")" "did not answer"
assert_contains "$(cat "$TEST_DIR/err")" "unknown"
assert_not_contains "$(cat "$TEST_DIR/err")" "stays as it was"

CURRENT_CASE='the switch call is a POST of the scenario name to /mock/scenario'
reset_recorders
menu_switch_scenario "first-login" >"$TEST_DIR/out"
assert_equal "$(requests)" 'POST /mock/scenario {"scenario":"first-login"},'

CURRENT_CASE='the menu appears only without -s and with a terminal'
menu_stdin_is_terminal() { return 0; }
menu_applies false && ANSWER=yes || ANSWER=no
assert_equal "$ANSWER" "yes"
menu_applies true && ANSWER=yes || ANSWER=no
assert_equal "$ANSWER" "no"

CURRENT_CASE='no terminal on standard input: no menu, so the default scenario starts as before'
. "$SCRIPT_DIR/start-menu.sh"
# The real check, with standard input from /dev/null and from a pipe: neither is a terminal.
menu_applies false </dev/null && ANSWER=yes || ANSWER=no
assert_equal "$ANSWER" "no"
menu_applies false <<<"piped" && ANSWER=yes || ANSWER=no
assert_equal "$ANSWER" "no"
menu_applies true </dev/null && ANSWER=yes || ANSWER=no
assert_equal "$ANSWER" "no"
assert_equal "$MENU_DEFAULT_SCENARIO" "workshop"
HELP="$("$MOCK_DIR/start.sh" -h 2>&1 </dev/null)"
assert_contains "$HELP" "Usage:"
assert_contains "$HELP" "[-s scenario] [-p port] [-t realistic|ordered] [-f]"

CURRENT_CASE='primary.txt that is missing, empty or names an unsendable scenario is an error'
EMPTY_DIR="$TEST_DIR/empty"
mkdir -p "$EMPTY_DIR"
STATUS=0
menu_load_scenarios "$EMPTY_DIR" 2>"$TEST_DIR/err" || STATUS=$?
assert_equal "$STATUS" "1"
assert_contains "$(cat "$TEST_DIR/err")" "no $EMPTY_DIR/primary.txt"
printf '# only a comment\n\n' >"$EMPTY_DIR/primary.txt"
STATUS=0
menu_load_scenarios "$EMPTY_DIR" 2>"$TEST_DIR/err" || STATUS=$?
assert_equal "$STATUS" "1"
assert_contains "$(cat "$TEST_DIR/err")" "no primary scenarios"
printf 'fine\nbad"name\n' >"$EMPTY_DIR/primary.txt"
STATUS=0
menu_load_scenarios "$EMPTY_DIR" 2>"$TEST_DIR/err" || STATUS=$?
assert_equal "$STATUS" "1"
assert_contains "$(cat "$TEST_DIR/err")" "is not a scenario name"

CURRENT_CASE='a name the Java catalogue does not read is refused: uppercase, underscore, a leading dash'
# ScenarioRegistry.NAME is [a-z0-9][a-z0-9-]*; any other reference is read as a file path, so it would be listed and answered 404.
for bad in Workshop first_login -first 'a b'; do
    printf 'fine\n%s\n' "$bad" >"$EMPTY_DIR/primary.txt"
    STATUS=0
    menu_load_scenarios "$EMPTY_DIR" 2>"$TEST_DIR/err" || STATUS=$?
    assert_equal "$STATUS" "1"
    assert_contains "$(cat "$TEST_DIR/err")" "'$bad' in $EMPTY_DIR/primary.txt is not a scenario name"
done
printf 'a1-b2\n9lives\n' >"$EMPTY_DIR/primary.txt"
STATUS=0
menu_load_scenarios "$EMPTY_DIR" || STATUS=$?
assert_equal "$STATUS" "0"
assert_equal "${MENU_NAMES[*]}" "a1-b2 9lives"

CURRENT_CASE='surrounding whitespace and a carriage return of a line are stripped, as the Java reader does'
printf '  workshop  \r\n\t# not a scenario\n  first-login\t\n' >"$EMPTY_DIR/primary.txt"
STATUS=0
cp "$EMPTY_DIR/primary.txt" "$TEST_DIR/primary.txt"
for name in workshop first-login; do
    cp "$SCENARIOS_DIR/$name.json" "$TEST_DIR/$name.json"
done
menu_load_scenarios "$TEST_DIR" || STATUS=$?
assert_equal "$STATUS" "0"
assert_equal "${MENU_NAMES[*]}" "workshop first-login"
assert_contains "${MENU_DESCRIPTIONS[1]}" "directory entry"

CURRENT_CASE='a scenario without a file is listed without a description'
printf 'ghost\n' >"$EMPTY_DIR/primary.txt"
menu_load_scenarios "$EMPTY_DIR"
assert_equal "${MENU_NAMES[*]}" "ghost"
assert_equal "${MENU_DESCRIPTIONS[0]}" ""

if [ "$FAILURES" -ne 0 ]; then
    printf '%s of %s checks failed\n' "$FAILURES" "$CHECKS" >&2
    exit 1
fi
printf 'start-menu.test.sh: all %s checks passed\n' "$CHECKS"
