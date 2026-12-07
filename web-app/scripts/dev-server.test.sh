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
# The guards of web-app/stop.sh and of web-app/start.sh, against real processes and without Vite or npm: the scripts are
# copied into a throwaway checkout whose node_modules/.bin/vite is a stand-in, so the PID pattern of the script (the
# Vite of THIS checkout) is the one the stand-in carries. Run by hand (no CI job runs it): bash web-app/scripts/dev-server.test.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

TEST_DIR="$(cd "$(mktemp -d "${TMPDIR:-/tmp}/dev-server-test.XXXXXX")" && pwd -P)"
SPAWNED=()

# Kills a process and everything below it: a stand-in leaves a child of its own that would outlive it.
kill_tree() {
    local child
    for child in $(pgrep -P "$1" 2>/dev/null || true); do
        kill_tree "$child"
    done
    kill -KILL "$1" 2>/dev/null || true
}

cleanup() {
    local pid
    for pid in ${SPAWNED[@]+"${SPAWNED[@]}"}; do
        kill_tree "$pid"
    done
    rm -rf "$TEST_DIR"
}
trap cleanup EXIT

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

assert_alive() {
    CHECKS=$((CHECKS + 1))
    if ! kill -0 "$1" 2>/dev/null; then
        fail "expected PID $1 to be alive"
    fi
}

assert_dead() {
    CHECKS=$((CHECKS + 1))
    if kill -0 "$1" 2>/dev/null; then
        fail "expected PID $1 to be gone"
    fi
}

assert_file() {
    CHECKS=$((CHECKS + 1))
    if [ ! -e "$1" ]; then
        fail "expected the file $1"
    fi
}

assert_no_file() {
    CHECKS=$((CHECKS + 1))
    if [ -e "$1" ]; then
        fail "expected no file $1"
    fi
}

# A throwaway checkout: web-app/{start.sh,stop.sh,node_modules/.bin/vite,target}. The stand-in for Vite keeps a child
# of its own alive, as the real one does below npm, and ends on TERM, unless the first argument is "stubborn", when it
# ignores TERM and only KILL ends it.
make_checkout() {
    local root="$1" mode="${2:-obedient}"
    mkdir -p "$root/web-app/node_modules/.bin" "$root/web-app/target"
    cp "$APP_DIR/start.sh" "$APP_DIR/stop.sh" "$root/web-app/"
    if [ "$mode" = "stubborn" ]; then
        printf '#!/usr/bin/env bash\ntrap "" TERM\nwhile :; do sleep 1; done\n' >"$root/web-app/node_modules/.bin/vite"
    else
        printf '#!/usr/bin/env bash\nsleep 300 &\nwait\n' >"$root/web-app/node_modules/.bin/vite"
    fi
    chmod +x "$root/web-app/start.sh" "$root/web-app/stop.sh" "$root/web-app/node_modules/.bin/vite"
}

# Waits until the given PID has a child (at most 5 s).
wait_for_child() {
    local _
    for _ in $(seq 1 50); do
        if [ -n "$(pgrep -P "$1" 2>/dev/null || true)" ]; then
            return 0
        fi
        sleep 0.1
    done
    fail "PID $1 never got a child"
}

# Starts a stand-in for `npm run dev` of the checkout: a wrapper whose child runs the stand-in for Vite. The wrapper is
# the PID of the PID file; sets WRAPPER_PID.
start_dev_server_stand_in() {
    local root="$1"
    bash -c 'bash "$1" & wait' wrapper "$root/web-app/node_modules/.bin/vite" >/dev/null 2>&1 &
    WRAPPER_PID=$!
    SPAWNED+=("$WRAPPER_PID")
    disown "$WRAPPER_PID"
    wait_for_child "$WRAPPER_PID"
}

run() {
    RUN_STATUS=0
    RUN_OUTPUT="$("$@" 2>&1)" || RUN_STATUS=$?
}

CHECKOUT="$TEST_DIR/checkout"
make_checkout "$CHECKOUT"
STOP="$CHECKOUT/web-app/stop.sh"
START="$CHECKOUT/web-app/start.sh"
PID_FILE="$CHECKOUT/web-app/target/web-app-5190.pid"

CURRENT_CASE='no PID file: nothing to stop'
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "is not running on port 5190 (no $PID_FILE)"

CURRENT_CASE='a PID file without a PID is removed'
echo "garbage" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "no PID in"
assert_no_file "$PID_FILE"

CURRENT_CASE='a stale PID is reported and its file removed'
sleep 0 &
STALE_PID=$!
wait "$STALE_PID"
echo "$STALE_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "stale PID $STALE_PID"
assert_no_file "$PID_FILE"

CURRENT_CASE='a PID that is not the dev server is refused and left running'
sleep 300 >/dev/null 2>&1 &
PLAIN_PID=$!
SPAWNED+=("$PLAIN_PID")
disown "$PLAIN_PID"
echo "$PLAIN_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_contains "$RUN_OUTPUT" "PID $PLAIN_PID is not the web-app dev server of this checkout"
assert_alive "$PLAIN_PID"
assert_file "$PID_FILE"

CURRENT_CASE='the Vite of another checkout is refused too'
OTHER="$TEST_DIR/other"
make_checkout "$OTHER"
bash "$OTHER/web-app/node_modules/.bin/vite" >/dev/null 2>&1 &
FOREIGN_PID=$!
SPAWNED+=("$FOREIGN_PID")
disown "$FOREIGN_PID"
wait_for_child "$FOREIGN_PID"
echo "$FOREIGN_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_contains "$RUN_OUTPUT" "not the web-app dev server of this checkout"
assert_alive "$FOREIGN_PID"
rm -f "$PID_FILE"

CURRENT_CASE='vitest of this checkout is no Vite and is refused'
printf '#!/usr/bin/env bash\nsleep 300 &\nwait\n' >"$CHECKOUT/web-app/node_modules/.bin/vitest"
bash "$CHECKOUT/web-app/node_modules/.bin/vitest" >/dev/null 2>&1 &
LOOKALIKE_PID=$!
SPAWNED+=("$LOOKALIKE_PID")
disown "$LOOKALIKE_PID"
wait_for_child "$LOOKALIKE_PID"
echo "$LOOKALIKE_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_contains "$RUN_OUTPUT" "not the web-app dev server of this checkout"
assert_alive "$LOOKALIKE_PID"
rm -f "$PID_FILE"

CURRENT_CASE='the dev server of this checkout is stopped as a tree, and nothing else is'
start_dev_server_stand_in "$CHECKOUT"
CHILD_PID="$(pgrep -P "$WRAPPER_PID" | head -n1)"
GRANDCHILD_PID="$(pgrep -P "$CHILD_PID" | head -n1)"
echo "$WRAPPER_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "stopped on port 5190"
assert_contains "$RUN_OUTPUT" "tree found with pgrep -P"
assert_dead "$WRAPPER_PID"
assert_dead "$CHILD_PID"
assert_dead "$GRANDCHILD_PID"
assert_no_file "$PID_FILE"
assert_alive "$PLAIN_PID"
assert_alive "$FOREIGN_PID"

CURRENT_CASE='a dev server that ignores TERM is killed after the wait'
STUBBORN="$TEST_DIR/stubborn"
make_checkout "$STUBBORN" stubborn
start_dev_server_stand_in "$STUBBORN"
STUBBORN_CHILD="$(pgrep -P "$WRAPPER_PID" | head -n1)"
echo "$WRAPPER_PID" >"$STUBBORN/web-app/target/web-app-5190.pid"
run "$STUBBORN/web-app/stop.sh" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "killed after 5 s on port 5190"
assert_dead "$WRAPPER_PID"
assert_dead "$STUBBORN_CHILD"
assert_alive "$PLAIN_PID"

CURRENT_CASE='another port keeps running'
start_dev_server_stand_in "$CHECKOUT"
KEPT_PID="$WRAPPER_PID"
echo "$KEPT_PID" >"$CHECKOUT/web-app/target/web-app-5191.pid"
run "$STOP" -p 5190
assert_contains "$RUN_OUTPUT" "is not running on port 5190"
assert_alive "$KEPT_PID"
run "$STOP" -p 5191
assert_equal "$RUN_STATUS" "0"
assert_dead "$KEPT_PID"

CURRENT_CASE='start.sh without node_modules reports the command to run and starts nothing'
NO_MODULES="$TEST_DIR/no-modules"
make_checkout "$NO_MODULES"
rm -rf "$NO_MODULES/web-app/node_modules"
run "$NO_MODULES/web-app/start.sh" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_contains "$RUN_OUTPUT" "run 'npm ci' in"
assert_no_file "$NO_MODULES/web-app/target/web-app-5190.pid"

CURRENT_CASE='start.sh refuses what is no port'
for bad in abc 0 70000 ""; do
    run "$START" -p "$bad"
    assert_equal "$RUN_STATUS" "2"
    assert_contains "$RUN_OUTPUT" "is not a port"
done
run "$START" -p 5190 -m nope
assert_equal "$RUN_STATUS" "2"

CURRENT_CASE='start.sh reports a dev server that already runs on its port'
start_dev_server_stand_in "$CHECKOUT"
echo "$WRAPPER_PID" >"$PID_FILE"
run "$START" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "already running on port 5190 (PID $WRAPPER_PID)"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "0"

CURRENT_CASE='the usage of both scripts names their flags'
run "$START" -h
assert_contains "$RUN_OUTPUT" "[-p port] [-m mock port] [-f]"
run "$STOP" -h
assert_contains "$RUN_OUTPUT" "[-p port]"

assert_alive "$PLAIN_PID"
assert_alive "$FOREIGN_PID"

if [ "$FAILURES" -ne 0 ]; then
    printf '%s of %s checks failed\n' "$FAILURES" "$CHECKS" >&2
    exit 1
fi
printf 'dev-server.test.sh: all %s checks passed\n' "$CHECKS"
