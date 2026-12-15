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
# copied into a throwaway checkout whose node_modules/.bin/vite is a stand-in script, run by a stand-in `node` (a link to
# bash) so that its command line has the shape of the real one (`node <checkout>/web-app/node_modules/.bin/vite`), and
# `npm` is a stand-in that starts it. Run by hand (no CI job runs it): bash web-app/scripts/dev-server.test.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# Temporary files belong under .plan/temp/ of the repository (AGENTS.md, Temporary Files); TMPDIR is not consulted.
TEMP_ROOT="$APP_DIR/../.plan/temp"
mkdir -p "$TEMP_ROOT"
TEST_DIR="$(cd "$(mktemp -d "$TEMP_ROOT/dev-server-test.XXXXXX")" && pwd -P)"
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
    local pid file
    for pid in ${SPAWNED[@]+"${SPAWNED[@]}"}; do
        kill_tree "$pid"
    done
    # A dev server that a start.sh of this test left running is recorded in a PID file.
    for file in "$TEST_DIR"/*/web-app/target/*.pid; do
        # PID 1 is the record of the case "a live process of another user": it is never this test's to kill.
        if [ -f "$file" ] && [ "$(cat "$file")" != "1" ]; then
            kill_tree "$(cat "$file")"
        fi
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

# ps -p lists a process that exists, whoever owns it (see the header of scripts/dev-server.sh); kill -0 is no witness for a
# process that this user may not signal.
assert_alive_by_ps() {
    CHECKS=$((CHECKS + 1))
    if [ -z "$(ps -p "$1" -o pid= 2>/dev/null)" ]; then
        fail "expected PID $1 to be alive"
    fi
}

assert_not_contains() {
    CHECKS=$((CHECKS + 1))
    case "$1" in
        *"$2"*) fail "expected no '$2' in: $1" ;;
    esac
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

# The stand-ins for `node` (bash under that name, so that ps shows `<path>/node <script>`) and for `npm` (starts the
# stand-in for Vite of the current directory under the name node; `exec` makes its PID the PID of the node stand-in).
mkdir -p "$TEST_DIR/bin"
ln -s "$(command -v bash)" "$TEST_DIR/bin/node"
NODE_STANDIN="$TEST_DIR/bin/node"
printf '#!/usr/bin/env bash\nexec "%s" "$PWD/node_modules/.bin/vite"\n' "$NODE_STANDIN" >"$TEST_DIR/bin/npm"
chmod +x "$TEST_DIR/bin/npm"

# A throwaway checkout: web-app/{start.sh,stop.sh,scripts/dev-server.sh,node_modules/.bin/vite,target}. The stand-in for
# Vite prints its address line like the real one, keeps a child of its own alive, marks itself ready (node_modules/.bin/.ready)
# once both are in place, and ends on TERM, unless the second argument is "stubborn", when it ignores TERM and only KILL
# ends it.
make_checkout() {
    local root="$1" mode="${2:-obedient}"
    mkdir -p "$root/web-app/node_modules/.bin" "$root/web-app/scripts" "$root/web-app/target"
    cp "$APP_DIR/start.sh" "$APP_DIR/stop.sh" "$root/web-app/"
    cp "$APP_DIR/scripts/dev-server.sh" "$root/web-app/scripts/"
    if [ "$mode" = "stubborn" ]; then
        printf '#!/usr/bin/env bash\ntrap "" TERM\necho "  ➜  Local:   http://127.0.0.1:${AUDIT_NOTARY_WEB_PORT:-0}/"\ntouch "$(dirname "$0")/.ready"\nwhile :; do sleep 1; done\n' \
            >"$root/web-app/node_modules/.bin/vite"
    else
        printf '#!/usr/bin/env bash\necho "  ➜  Local:   http://127.0.0.1:${AUDIT_NOTARY_WEB_PORT:-0}/"\nsleep 300 &\ntouch "$(dirname "$0")/.ready"\nwait\n' \
            >"$root/web-app/node_modules/.bin/vite"
    fi
    cp "$root/web-app/node_modules/.bin/vite" "$root/web-app/node_modules/.bin/vitest"
    chmod +x "$root/web-app/start.sh" "$root/web-app/stop.sh" "$root/web-app/node_modules/.bin/vite" \
        "$root/web-app/node_modules/.bin/vitest"
}

# Waits until the stand-in of that checkout has marked itself ready, that is has its child and its TERM trap in place.
wait_until_ready() {
    local _
    for _ in $(seq 1 100); do
        if [ -e "$1/web-app/node_modules/.bin/.ready" ]; then
            return 0
        fi
        sleep 0.1
    done
    fail "the stand-in of $1 never got ready"
    # Nothing below this point can be trusted without the stand-in: report what failed and stop.
    printf '%s of %s checks failed\n' "$FAILURES" "$CHECKS" >&2
    exit 1
}

# Starts a stand-in for `npm run dev` of the checkout: a wrapper whose child runs the stand-in for Vite under the name
# node. The wrapper is the PID of the PID file; sets WRAPPER_PID.
start_dev_server_stand_in() {
    local root="$1"
    rm -f "$root/web-app/node_modules/.bin/.ready"
    bash -c '"$2" "$1" & wait' wrapper "$root/web-app/node_modules/.bin/vite" "$NODE_STANDIN" >/dev/null 2>&1 &
    WRAPPER_PID=$!
    SPAWNED+=("$WRAPPER_PID")
    disown "$WRAPPER_PID"
    wait_until_ready "$root"
}

# Starts one stand-in process directly (not below a wrapper) from the given command; sets STARTED_PID.
start_directly() {
    local root="$1"
    shift
    rm -f "$root/web-app/node_modules/.bin/.ready"
    "$@" >/dev/null 2>&1 &
    STARTED_PID=$!
    SPAWNED+=("$STARTED_PID")
    disown "$STARTED_PID"
    wait_until_ready "$root"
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
VITE="$CHECKOUT/web-app/node_modules/.bin/vite"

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

# A live process that this user may not signal. The test cannot create one (no second user, no privilege), so it takes the
# process of another user that the test can count on: PID 1, which is root's (observed on macOS, where it is launchd).
# Where this user may signal PID 1 (as root, for one), kill -0 on it succeeds: the test has no process of another user to
# run against, and a signalable process of its own would not exercise the case, so the case is skipped and the test
# says so on standard error.
FOREIGN_LIVE_PID=1
FOREIGN_LIVE_REAL=true
if kill -0 "$FOREIGN_LIVE_PID" 2>/dev/null; then
    FOREIGN_LIVE_REAL=false
    printf 'NOTE: PID 1 can be signalled by this user; the case "a live process of another user" has no process to run against and is skipped.\n' >&2
fi

CURRENT_CASE='a live process of another user is reported as not signalled, never signalled, and its record is kept'
if [ "$FOREIGN_LIVE_REAL" = true ]; then
    echo "$FOREIGN_LIVE_PID" >"$PID_FILE"
    run "$STOP" -p 5190
    assert_equal "$RUN_STATUS" "1"
    assert_contains "$RUN_OUTPUT" "PID $FOREIGN_LIVE_PID of $PID_FILE is a live process that this user may not signal"
    assert_not_contains "$RUN_OUTPUT" "stale"
    assert_file "$PID_FILE"
    assert_equal "$(cat "$PID_FILE")" "$FOREIGN_LIVE_PID"
    assert_alive_by_ps "$FOREIGN_LIVE_PID"
    run env PATH="$TEST_DIR/bin:$PATH" "$START" -p 5190
    assert_equal "$RUN_STATUS" "1"
    assert_contains "$RUN_OUTPUT" "PID $FOREIGN_LIVE_PID of $PID_FILE is a live process that this user may not signal"
    assert_not_contains "$RUN_OUTPUT" "stale"
    assert_file "$PID_FILE"
    assert_equal "$(cat "$PID_FILE")" "$FOREIGN_LIVE_PID"
    assert_alive_by_ps "$FOREIGN_LIVE_PID"
    rm -f "$PID_FILE"
fi

CURRENT_CASE='a ps that cannot answer is not read as the absence of the process: the record stays'
FAILING_PS="$TEST_DIR/failing-ps"
mkdir -p "$FAILING_PS"
printf '#!/usr/bin/env bash\nexit 2\n' >"$FAILING_PS/ps"
chmod +x "$FAILING_PS/ps"
# The PID of a process that has ended: kill -0 fails on it, so only the answer of ps can tell an ended process from a live
# one of another user, and a ps that cannot answer must not be read as "no such process".
sleep 0 &
ENDED_PID=$!
wait "$ENDED_PID"
echo "$ENDED_PID" >"$PID_FILE"
run env PATH="$FAILING_PS:$PATH" "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_not_contains "$RUN_OUTPUT" "stale"
assert_file "$PID_FILE"
assert_equal "$(cat "$PID_FILE")" "$ENDED_PID"
rm -f "$PID_FILE"

CURRENT_CASE='a ps that cannot answer never lets a live process be signalled: it is refused and left running'
echo "$PLAIN_PID" >"$PID_FILE"
run env PATH="$FAILING_PS:$PATH" "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_contains "$RUN_OUTPUT" "PID $PLAIN_PID is not the web-app dev server of this checkout"
assert_file "$PID_FILE"
assert_alive "$PLAIN_PID"
rm -f "$PID_FILE"

CURRENT_CASE='the Vite of another checkout is refused too'
OTHER="$TEST_DIR/other"
make_checkout "$OTHER"
start_directly "$OTHER" "$NODE_STANDIN" "$OTHER/web-app/node_modules/.bin/vite"
FOREIGN_PID="$STARTED_PID"
echo "$FOREIGN_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_contains "$RUN_OUTPUT" "not the web-app dev server of this checkout"
assert_alive "$FOREIGN_PID"
rm -f "$PID_FILE"

CURRENT_CASE='a path that only ends in the path of this checkout is refused'
BACKUP="$TEST_DIR/backup$CHECKOUT"
make_checkout "$BACKUP"
start_directly "$BACKUP" "$NODE_STANDIN" "$BACKUP/web-app/node_modules/.bin/vite"
BACKUP_PID="$STARTED_PID"
echo "$BACKUP_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_alive "$BACKUP_PID"
rm -f "$PID_FILE"

CURRENT_CASE='vitest of this checkout is no Vite and is refused'
start_directly "$CHECKOUT" "$NODE_STANDIN" "$CHECKOUT/web-app/node_modules/.bin/vitest"
LOOKALIKE_PID="$STARTED_PID"
echo "$LOOKALIKE_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_alive "$LOOKALIKE_PID"
rm -f "$PID_FILE"

CURRENT_CASE='a process that only has the path of this checkout among its arguments is refused'
start_directly "$CHECKOUT" bash "$CHECKOUT/web-app/node_modules/.bin/vite"
NOT_NODE_PID="$STARTED_PID"
echo "$NOT_NODE_PID" >"$PID_FILE"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "1"
assert_alive "$NOT_NODE_PID"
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
for survivor in "$PLAIN_PID" "$FOREIGN_PID" "$BACKUP_PID" "$LOOKALIKE_PID" "$NOT_NODE_PID"; do
    assert_alive "$survivor"
done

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
for bad in abc 0 00000 70000 999999999999999999999999 ""; do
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
assert_dead "$WRAPPER_PID"

CURRENT_CASE='start.sh starts the dev server, prints its address, and stop.sh stops it'
run env PATH="$TEST_DIR/bin:$PATH" "$START" -p 5190 -m 7499
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "listening on http://127.0.0.1:5190/"
assert_contains "$RUN_OUTPUT" "mock on port 7499"
assert_file "$PID_FILE"
STARTED="$(cat "$PID_FILE")"
assert_alive "$STARTED"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_dead "$STARTED"
assert_no_file "$PID_FILE"

CURRENT_CASE='a recorded PID of another process does not block the start, and is left running'
echo "$PLAIN_PID" >"$PID_FILE"
run env PATH="$TEST_DIR/bin:$PATH" "$START" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "PID $PLAIN_PID of $PID_FILE is not the dev server of this checkout"
assert_contains "$RUN_OUTPUT" "listening on http://127.0.0.1:5190/"
assert_alive "$PLAIN_PID"
STARTED="$(cat "$PID_FILE")"
assert_equal "$([ "$STARTED" != "$PLAIN_PID" ] && echo different)" "different"
run "$STOP" -p 5190
assert_dead "$STARTED"
assert_alive "$PLAIN_PID"

CURRENT_CASE='a port with leading zeros keys the same PID file as its decimal form'
run env PATH="$TEST_DIR/bin:$PATH" "$START" -p 05190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "listening on http://127.0.0.1:5190/"
assert_file "$PID_FILE"
assert_no_file "$CHECKOUT/web-app/target/web-app-05190.pid"
STARTED="$(cat "$PID_FILE")"
run "$STOP" -p 5190
assert_equal "$RUN_STATUS" "0"
assert_dead "$STARTED"

CURRENT_CASE='stop.sh normalises the port of -p and of AUDIT_NOTARY_WEB_PORT as start.sh does'
start_dev_server_stand_in "$CHECKOUT"
echo "$WRAPPER_PID" >"$PID_FILE"
run "$STOP" -p 05190
assert_equal "$RUN_STATUS" "0"
assert_contains "$RUN_OUTPUT" "stopped on port 5190"
assert_dead "$WRAPPER_PID"
start_dev_server_stand_in "$CHECKOUT"
echo "$WRAPPER_PID" >"$PID_FILE"
run env AUDIT_NOTARY_WEB_PORT=05190 "$STOP"
assert_equal "$RUN_STATUS" "0"
assert_dead "$WRAPPER_PID"
run "$STOP" -p 70000
assert_equal "$RUN_STATUS" "2"
assert_contains "$RUN_OUTPUT" "is not a port"

CURRENT_CASE='the usage of both scripts names their flags'
run "$START" -h
assert_contains "$RUN_OUTPUT" "[-p port] [-m mock port] [-f]"
run "$STOP" -h
assert_contains "$RUN_OUTPUT" "[-p port]"

for survivor in "$PLAIN_PID" "$FOREIGN_PID" "$BACKUP_PID" "$LOOKALIKE_PID" "$NOT_NODE_PID"; do
    assert_alive "$survivor"
done

if [ "$FAILURES" -ne 0 ]; then
    printf '%s of %s checks failed\n' "$FAILURES" "$CHECKS" >&2
    exit 1
fi
printf 'dev-server.test.sh: all %s checks passed\n' "$CHECKS"
