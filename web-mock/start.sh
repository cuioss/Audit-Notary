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
# Starts the Audit Notary web mock in the background (README.adoc).
#   start.sh [-s <scenario|scenario#state|file.json>] [-p <port>] [-t realistic|ordered] [-f]
#   -f runs it in the foreground instead.
# Without -s and with a terminal on standard input, a menu of the primary scenarios is shown (scripts/start-menu.sh):
# the first choice starts the mock, every later one switches it, and the last entry stops it. A script, a CI step, a pipe
# or a redirect gets no menu and starts the scenario workshop, as before.
# The PID and log files are keyed by the port (target/web-mock-<port>.pid and .log), so mocks on two ports run side by
# side; stop one with stop.sh -p <port>.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
TARGET_DIR="$SCRIPT_DIR/target"
CP_FILE="$TARGET_DIR/classpath.txt"
BUILD_STAMP="$TARGET_DIR/.build-stamp"
MAIN_CLASS="de.cuioss.notary.audit.mock.cli.WebMockCli"
SCENARIOS_DIR="$SCRIPT_DIR/src/main/resources/scenarios"

# The functions of the scenario menu; the file defines them and runs nothing.
# shellcheck source=scripts/start-menu.sh
. "$SCRIPT_DIR/scripts/start-menu.sh"

SCENARIO="$MENU_DEFAULT_SCENARIO"
SCENARIO_GIVEN=false
PORT="${AUDIT_NOTARY_MOCK_PORT:-7420}"
TIMING="realistic"
FOREGROUND=false

usage() {
    echo "Usage: $0 [-s scenario] [-p port] [-t realistic|ordered] [-f]" >&2
    echo "Without -s, from a terminal, a menu of the primary scenarios is shown." >&2
}

while getopts "s:p:t:fh" option; do
    case "$option" in
        s) SCENARIO="$OPTARG"; SCENARIO_GIVEN=true ;;
        p) PORT="$OPTARG" ;;
        t) TIMING="$OPTARG" ;;
        f) FOREGROUND=true ;;
        h) usage; exit 0 ;;
        *) usage; exit 2 ;;
    esac
done

PID_FILE="$TARGET_DIR/web-mock-$PORT.pid"
LOG_FILE="$TARGET_DIR/web-mock-$PORT.log"
STOP_COMMAND="$SCRIPT_DIR/stop.sh -p $PORT"

mkdir -p "$TARGET_DIR"

# The menu is shown only for a background start: a foreground mock cannot show a menu once it runs, so -f asks once.
MOCK_RUNNING=false
if [ -f "$PID_FILE" ]; then
    EXISTING_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [ -n "$EXISTING_PID" ] && kill -0 "$EXISTING_PID" 2>/dev/null; then
        echo "web-mock is already running on port $PORT (PID $EXISTING_PID); stop it with $STOP_COMMAND"
        if [ "$FOREGROUND" = false ] && menu_applies "$SCENARIO_GIVEN"; then
            MOCK_RUNNING=true
        else
            exit 0
        fi
    else
        rm -f "$PID_FILE"
    fi
fi

# Newest modification time below the given paths, for BSD and GNU stat.
newest_mtime() {
    if stat -f "%m" "$1" >/dev/null 2>&1; then
        find "$@" -type f -exec stat -f "%m" {} + 2>/dev/null
    else
        find "$@" -type f -exec stat -c "%Y" {} + 2>/dev/null
    fi | sort -nr | head -n1 || true
}

stamp_mtime() {
    stat -f "%m" "$BUILD_STAMP" 2>/dev/null || stat -c "%Y" "$BUILD_STAMP" 2>/dev/null || echo 0
}

# Builds the classpath when it is missing or older than the sources, then sets the command line of the mock.
prepare_launch() {
    local build_needed=false newest_source
    if [ ! -f "$CP_FILE" ] || [ ! -f "$BUILD_STAMP" ] || [ ! -d "$TARGET_DIR/classes" ]; then
        build_needed=true
    else
        newest_source="$(newest_mtime "$SCRIPT_DIR/src/main" "$SCRIPT_DIR/pom.xml" \
            "$REPO_ROOT/web-app/src/main/resources" "$REPO_ROOT/pom.xml")"
        if [ "${newest_source:-0}" -gt "$(stamp_mtime)" ]; then
            build_needed=true
        fi
    fi

    if [ "$build_needed" = true ]; then
        echo "Building web-mock (web-app contributes its resources only, no Node build)..."
        TMP_CP="$CP_FILE.tmp.$$"
        trap 'rm -f "$TMP_CP"' EXIT
        (cd "$REPO_ROOT" && ./mvnw -q compile dependency:build-classpath -pl web-mock -am \
            -Dmdep.outputFile="$TMP_CP" -Dmdep.includeScope=runtime \
            -Dskip.npm -Dskip.installnodenpm -Dskip.npm.build=true -Dskip.lint=true -Dskip.typecheck=true \
            -Dskip.spa.check=true)
        mv "$TMP_CP" "$CP_FILE"
        touch "$BUILD_STAMP"
        trap - EXIT
    fi

    CLASSPATH_VALUE="$TARGET_DIR/classes:$REPO_ROOT/web-app/target/classes:$(cat "$CP_FILE")"
    ARGS=(--scenario "$SCENARIO" --port "$PORT" --timing "$TIMING")
}

# Starts the mock in the background with the scenario in SCENARIO and returns when it listens; an error ends the script.
start_background() {
    prepare_launch

    if [ "$PORT" != "0" ] && lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
        echo "Error: port $PORT is in use; choose another with -p." >&2
        exit 1
    fi

    nohup java -cp "$CLASSPATH_VALUE" "$MAIN_CLASS" "${ARGS[@]}" >"$LOG_FILE" 2>&1 &
    echo $! >"$PID_FILE"

    for _ in $(seq 1 60); do
        if grep -q "Web mock listening on" "$LOG_FILE" 2>/dev/null; then
            grep -o "Web mock listening on .*" "$LOG_FILE" | head -n1
            echo "PID $(cat "$PID_FILE"), log $LOG_FILE, stop with $STOP_COMMAND"
            return 0
        fi
        if ! kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
            echo "Error: web-mock exited; see $LOG_FILE" >&2
            tail -n 20 "$LOG_FILE" >&2 || true
            rm -f "$PID_FILE"
            exit 1
        fi
        sleep 0.25
    done
    echo "Error: web-mock did not report readiness within 15 s; see $LOG_FILE" >&2
    exit 1
}

# The callbacks of the menu (scripts/start-menu.sh).
menu_start_mock() {
    SCENARIO="$1"
    start_background
    read_mock_port
}

# With -p 0 the mock takes a free port; the switch calls need the one it listens on, which its log line names.
read_mock_port() {
    local listening
    listening="$(sed -n 's/^.*Web mock listening on http:\/\/[^:]*:\([0-9][0-9]*\).*$/\1/p' "$LOG_FILE" 2>/dev/null | head -n1 || true)"
    MENU_MOCK_PORT="${listening:-$PORT}"
}

# Stops the mock of this port and, when this checkout runs a dev server on the web port (AUDIT_NOTARY_WEB_PORT, default
# 5173), that dev server too; nothing is printed about a dev server that does not run. Both stops are tried; the status is
# 1 when either script refused or failed, so that the caller of the menu can tell an incomplete stop.
menu_stop_all() {
    local web_port="${AUDIT_NOTARY_WEB_PORT:-5173}" result=0
    # web-app/start.sh keys its PID file by the port without leading zeros.
    case "$web_port" in
        '' | *[!0-9]* | ?????*) ;;
        *) web_port=$((10#$web_port)) ;;
    esac
    "$SCRIPT_DIR/stop.sh" -p "$PORT" || result=1
    if [ -f "$REPO_ROOT/web-app/target/web-app-$web_port.pid" ]; then
        "$REPO_ROOT/web-app/stop.sh" -p "$web_port" || result=1
    fi
    return "$result"
}

if menu_applies "$SCENARIO_GIVEN"; then
    menu_load_scenarios "$SCENARIOS_DIR" || exit 1
    MENU_MOCK_PORT="$PORT"
    if [ "$MOCK_RUNNING" = true ]; then
        read_mock_port
    fi
    if [ "$FOREGROUND" = true ]; then
        status=0
        menu_pick false || status=$?
        if [ "$status" -ne 0 ]; then
            echo "No scenario chosen; the mock was not started."
            exit 0
        fi
        SCENARIO="$MENU_CHOICE"
    else
        status=0
        menu_run "$MOCK_RUNNING" || status=$?
        exit "$status"
    fi
fi

if [ "$FOREGROUND" = true ]; then
    prepare_launch
    exec java -cp "$CLASSPATH_VALUE" "$MAIN_CLASS" "${ARGS[@]}"
fi

start_background
exit 0
