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
# Starts the Audit Notary test server in the background (README.adoc): the application of audit-notary with the test
# login and the scripted answers of web-mock.
#   start.sh [-s <scenario|scenario#state|file.json>] [-p <port>] [-t realistic|ordered] [-f]
#   -f runs it in the foreground instead.
# A scenario given as a file is read relative to the directory the script is called from.
# Without -s and with a terminal on standard input, the menu of the primary scenarios of web-mock is shown
# (web-mock/scripts/start-menu.sh): the first choice starts the test server, every later one switches it, and the last
# entry stops it. A script, a CI step, a pipe or a redirect gets no menu and starts the scenario workshop.
# The port is the one of web-mock (AUDIT_NOTARY_MOCK_PORT, default 7420), so the dev server of the web app finds either
# of the two there. The web app's own port (AUDIT_NOTARY_WEB_PORT, default 5173) gives the origin the application checks.
# The PID and log files are keyed by the port (target/test-server-<port>.pid and .log), so test servers on two ports
# run side by side; stop one with stop.sh -p <port>.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
TARGET_DIR="$SCRIPT_DIR/target"
RUN_JAR="$TARGET_DIR/quarkus-app/quarkus-run.jar"
SCENARIOS_DIR="$REPO_ROOT/web-mock/src/main/resources/scenarios"
READY_LINE="Listening on: http://"

# The functions of the scenario menu; the file defines them and runs nothing.
# shellcheck source=../web-mock/scripts/start-menu.sh
. "$REPO_ROOT/web-mock/scripts/start-menu.sh"

SCENARIO="$MENU_DEFAULT_SCENARIO"
SCENARIO_GIVEN=false
PORT="${AUDIT_NOTARY_MOCK_PORT:-7420}"
WEB_PORT="${AUDIT_NOTARY_WEB_PORT:-5173}"
TIMING="realistic"
FOREGROUND=false

usage() {
    echo "Usage: $0 [-s scenario] [-p port] [-t realistic|ordered] [-f]" >&2
    echo "Without -s, from a terminal, a menu of the primary scenarios is shown." >&2
}

# scenario_reference <reference>: the reference as the server takes it. A reference that is no scenario name is a file,
# which the server reads relative to its working directory (ScenarioRegistry of web-mock): the module, not the directory
# of the caller. So a relative file is named from the directory of the caller here, before the script changes into the
# module; a name, an absolute file and the state behind the "#" stay as they are. The server splits the reference at its
# first "#" and trims the part before it, so the target is trimmed here before it is told apart, and a caller in a
# directory with a "#" in its path, other than the module, is refused: the file could not be named.
scenario_reference() {
    # The ranges of the name are those of the bytes, whatever the locale of the caller.
    local LC_ALL=C target="${1%%#*}" state=""
    [ "$target" = "$1" ] || state="#${1#*#}"
    target="${target#"${target%%[![:space:]]*}"}"
    target="${target%"${target##*[![:space:]]}"}"
    if [ -z "$target" ] || [[ "$target" =~ ^[a-z0-9][a-z0-9-]*$ ]] || [[ "$target" = /* ]] \
        || [ "$PWD" = "$SCRIPT_DIR" ]; then
        printf '%s\n' "$1"
    elif [[ "$PWD" = *"#"* ]]; then
        echo "Error: the scenario file $target cannot be named from $PWD: a scenario reference is split at its" \
            "first '#'. Start from a directory without a '#' in its path." >&2
        return 2
    else
        printf '%s\n' "$PWD/$target$state"
    fi
}

while getopts "s:p:t:fh" option; do
    case "$option" in
        s) SCENARIO="$(scenario_reference "$OPTARG")"; SCENARIO_GIVEN=true ;;
        p) PORT="$OPTARG" ;;
        t) TIMING="$OPTARG" ;;
        f) FOREGROUND=true ;;
        h) usage; exit 0 ;;
        *) usage; exit 2 ;;
    esac
done

PID_FILE="$TARGET_DIR/test-server-$PORT.pid"
LOG_FILE="$TARGET_DIR/test-server-$PORT.log"
STOP_COMMAND="$SCRIPT_DIR/stop.sh -p $PORT"

mkdir -p "$TARGET_DIR"

# The words by which a start says that it launched no server (web-e2e/global-setup.js reads them).
ALREADY_RUNNING="test-server is already running"

# Prints the PID of the test server of this checkout on this port, and fails when none runs. A PID file can outlive its
# server, and the system gives the number to another process: only a process whose command line is this test server on
# this port counts as running. The JAR is the last argument of the launch.
running_server() {
    local pid
    [ -f "$PID_FILE" ] || return 1
    pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if is_this_test_server "$pid"; then
        echo "$pid"
        return 0
    fi
    return 1
}

# is_this_test_server <pid>: whether the process of that number is the test server of this checkout on this port.
is_this_test_server() {
    local command
    command="$(ps -p "${1:-0}" -o command= 2>/dev/null || true)"
    [ -n "${1:-}" ] && [ "${command#*-Dquarkus.http.port="$PORT" }" != "$command" ] \
        && [ "${command%-jar "$RUN_JAR"}" != "$command" ]
}

# One start or stop per port at a time, from the look for a running server to its readiness or its failure
# (scripts/lifecycle-lock.sh): two starts at once would both find the port free, and the one whose server cannot bind
# would remove the PID file of the other. A foreground start (-f) writes no PID file and takes no lock.
# shellcheck source=scripts/lifecycle-lock.sh
source "$SCRIPT_DIR/scripts/lifecycle-lock.sh"

acquire_start_lock() {
    lifecycle_lock "$START_LOCK" \
        "another start or a stop of the test server on port $PORT is under way" || exit 1
}

release_start_lock() {
    lifecycle_unlock
}

# The server this script launched and that is not ready yet. A script that ends before the readiness, by an error, a
# time limit or a signal, stops that server and waits for its end before the PID file and the lock go: a server left
# behind would count as running for the next start, and without its PID file stop.sh could not stop it.
LAUNCHED_PID=""

# launched_runs <pid>: whether that number is a child this shell started and that still runs.
launched_runs() {
    jobs -pr | grep -qx "$1"
}

abandon_launch() {
    local pid="$LAUNCHED_PID"
    [ -n "$pid" ] || return 0
    LAUNCHED_PID=""
    # The shell collects a child that ended, and the system can then give its number to another process: a signal goes
    # only to a number the shell still lists among its running children (launched_runs).
    if launched_runs "$pid"; then
        kill -TERM "$pid" 2>/dev/null || true
    fi
    for _ in $(seq 1 40); do
        launched_runs "$pid" || break
        sleep 0.25
    done
    if launched_runs "$pid"; then
        kill -KILL "$pid" 2>/dev/null || true
    fi
    wait "$pid" 2>/dev/null || true
    if [ "$(cat "$PID_FILE" 2>/dev/null || true)" = "$pid" ]; then
        rm -f "$PID_FILE"
    fi
}

end_unfinished_start() {
    abandon_launch
    lifecycle_unlock
}

# A start holds the lock from before it writes the PID file until its server is ready or has failed. So a PID file read
# while the lock is held names a server that may not be ready, and may never be: it is no running server yet.
START_LOCK="$TARGET_DIR/test-server-$PORT.lock"
ready_server() {
    local pid
    pid="$(running_server)" || return 1
    [ ! -L "$START_LOCK" ] || return 2
    # The start that wrote the file is done: its server is ready, or it failed and took the file away.
    [ "$(running_server || true)" = "$pid" ] || return 1
    echo "$pid"
}

# The menu is shown only for a background start: a foreground server cannot show a menu once it runs, so -f asks once.
SERVER_RUNNING=false
EXISTING_PID="$(ready_server)" && SERVER_FOUND=0 || SERVER_FOUND=$?
if [ "$SERVER_FOUND" = 2 ]; then
    # Taking the lock says who holds it, and stops this start; when it was given back at this moment, look once more.
    acquire_start_lock
    release_start_lock
    EXISTING_PID="$(ready_server)" && SERVER_FOUND=0 || SERVER_FOUND=1
fi
if [ "$SERVER_FOUND" = 0 ]; then
    echo "$ALREADY_RUNNING on port $PORT (PID $EXISTING_PID); stop it with $STOP_COMMAND"
    if [ "$FOREGROUND" = false ] && menu_applies "$SCENARIO_GIVEN"; then
        SERVER_RUNNING=true
    else
        exit 0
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

jar_mtime() {
    local newest
    newest="$(newest_mtime "$RUN_JAR")"
    echo "${newest:-0}"
}

# Packages the test server when its JAR is missing or older than the sources of the modules it is made of, then sets the
# command line. A build that has just packaged the module, as the end-to-end target of Maven has, is taken as it is.
prepare_launch() {
    local build_needed=false newest_source
    if [ ! -f "$RUN_JAR" ]; then
        build_needed=true
    else
        newest_source="$(newest_mtime "$SCRIPT_DIR/src/main" "$SCRIPT_DIR/pom.xml" \
            "$REPO_ROOT/audit-notary/src/main" "$REPO_ROOT/audit-notary/pom.xml" \
            "$REPO_ROOT/web-mock/src/main" "$REPO_ROOT/web-mock/pom.xml" \
            "$REPO_ROOT/web-app/src/main/resources" "$REPO_ROOT/web-app/pom.xml" "$REPO_ROOT/pom.xml")"
        if [ "${newest_source:-0}" -gt "$(jar_mtime)" ]; then
            build_needed=true
        fi
    fi

    if [ "$build_needed" = true ]; then
        echo "Building test-server (web-app contributes its resources only, no Node build)..."
        # Explicit check: the menu runs this function in a context where `set -e` is ignored, and then it is ignored for
        # the whole function body too (GNU Bash Reference Manual, The Set Builtin, option -e:
        # https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html).
        (cd "$REPO_ROOT" && ./mvnw -q package -pl test-server -am -DskipTests \
            -Dskip.npm -Dskip.installnodenpm -Dskip.npm.build=true -Dskip.npm.test=true -Dskip.lint=true -Dskip.typecheck=true \
            -Dskip.spa.check=true) || {
            echo "Error: the build of test-server failed; the test server was not started." >&2
            exit 1
        }
    fi

    # The working directory is the module: config/ and target/ are named relative to it. The data directory is keyed by
    # the port, as the PID file is. The host and the configuration directory are passed as the port is, although
    # application.properties holds the same values: a system property comes before a variable of the environment, and
    # that one before application.properties (https://quarkus.io/guides/config-reference#configuration-sources), so
    # QUARKUS_HTTP_HOST or AUDIT_NOTARY_CONFIG_DIR of the shell would otherwise open the test login, which asks for no
    # credentials, to other hosts, or start the server with another configuration.
    cd "$SCRIPT_DIR" || exit 1
    # Port 0 stands for any free port, so it does not keep two servers apart.
    DATA_DIR="target/data-$PORT"
    if [ "$PORT" = "0" ]; then
        DATA_DIR="target/data-0-$$"
    fi
    ARGS=(-Dquarkus.http.port="$PORT"
        -Dquarkus.http.host=127.0.0.1
        -Daudit-notary.config.dir=config
        -Daudit-notary.test-server.scenario="$SCENARIO"
        -Daudit-notary.test-server.timing="$TIMING"
        -Daudit-notary.test-server.origin="http://127.0.0.1:$WEB_PORT"
        -Daudit-notary.data.dir="$DATA_DIR"
        -jar "$RUN_JAR")
}

# Ends the script when a server listens on the port, for a clear message. What keeps a second server from removing the
# repositories of the first is the lock the test server takes on its data directory (TestRepositories).
refuse_busy_port() {
    if [ "$PORT" != "0" ] && lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
        echo "Error: port $PORT is in use; choose another with -p." >&2
        exit 1
    fi
}

# report_ready <address> <pid>: says where the ready server listens and how it is stopped. The start is
# complete by then: a caller that closed the output (`start.sh | head -1`) ends neither the server nor this script, so
# the write ignores the closed pipe.
report_ready() {
    (
        trap '' PIPE
        echo "Test server $1, scenario $SCENARIO, timing $TIMING"
        echo "PID $2, log $LOG_FILE, stop with $STOP_COMMAND"
    ) 2>/dev/null || true
}

# Starts the test server in the background with the scenario in SCENARIO and returns when it listens; an error ends the
# script.
start_background() {
    local address pid
    prepare_launch
    acquire_start_lock
    if running_server >/dev/null; then
        echo "$ALREADY_RUNNING on port $PORT (PID $(running_server)); stop it with $STOP_COMMAND"
        release_start_lock
        return 0
    fi

    refuse_busy_port

    trap end_unfinished_start EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM
    nohup java "${ARGS[@]}" >"$LOG_FILE" 2>&1 &
    LAUNCHED_PID=$!
    echo "$LAUNCHED_PID" >"$PID_FILE"

    for _ in $(seq 1 240); do
        if grep -q "$READY_LINE" "$LOG_FILE" 2>/dev/null; then
            # Read while the lock is held: a stop that follows the release takes the PID file away.
            address="$(grep -o "Listening on: http://[^ ]*" "$LOG_FILE" | head -n1 | sed 's/\.$//')"
            pid="$LAUNCHED_PID"
            LAUNCHED_PID=""
            trap - INT TERM
            release_start_lock
            report_ready "$address" "$pid"
            return 0
        fi
        if ! kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
            echo "Error: test-server exited; see $LOG_FILE" >&2
            tail -n 20 "$LOG_FILE" >&2 || true
            exit 1
        fi
        sleep 0.25
    done
    echo "Error: test-server did not report readiness within 60 s; see $LOG_FILE" >&2
    # The exit stops the server this script launched and waits for its end (end_unfinished_start).
    exit 1
}

# The callbacks of the menu (web-mock/scripts/start-menu.sh).
menu_start_mock() {
    SCENARIO="$1"
    start_background
    read_server_port
}

# With -p 0 the test server takes a free port; the switch calls need the one it listens on, which its log line names.
read_server_port() {
    local listening
    listening="$(sed -n 's/^.*Listening on: http:\/\/[^:]*:\([0-9][0-9]*\).*$/\1/p' "$LOG_FILE" 2>/dev/null | head -n1 || true)"
    MENU_MOCK_PORT="${listening:-$PORT}"
}

# The stop entry of the menu (menu_stop_servers in web-mock/scripts/start-menu.sh): the test server of this port and the
# dev server of this checkout on every port it has a PID file for.
menu_stop_all() {
    menu_stop_servers "$SCRIPT_DIR" "$PORT" "$REPO_ROOT/web-app"
}

if menu_applies "$SCENARIO_GIVEN"; then
    menu_load_scenarios "$SCENARIOS_DIR" || exit 1
    MENU_MOCK_PORT="$PORT"
    if [ "$SERVER_RUNNING" = true ]; then
        read_server_port
    fi
    if [ "$FOREGROUND" = true ]; then
        status=0
        menu_pick false || status=$?
        if [ "$status" -ne 0 ]; then
            echo "No scenario chosen; the test server was not started."
            exit 0
        fi
        SCENARIO="$MENU_CHOICE"
    else
        status=0
        menu_run "$SERVER_RUNNING" || status=$?
        exit "$status"
    fi
fi

if [ "$FOREGROUND" = true ]; then
    prepare_launch
    refuse_busy_port
    exec java "${ARGS[@]}"
fi

start_background
exit 0
