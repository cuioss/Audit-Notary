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
# Stops the test server that start.sh started on a port (README.adoc). Refuses a PID whose command line is not the test
# server.
#   stop.sh [-p <port>]
# Only the test server of target/test-server-<port>.pid is stopped; one on another port keeps running.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${AUDIT_NOTARY_MOCK_PORT:-7420}"

usage() {
    echo "Usage: $0 [-p port]" >&2
}

while getopts "p:h" option; do
    case "$option" in
        p) PORT="$OPTARG" ;;
        h) usage; exit 0 ;;
        *) usage; exit 2 ;;
    esac
done

PID_FILE="$SCRIPT_DIR/target/test-server-$PORT.pid"

# shellcheck source=scripts/lifecycle-lock.sh
source "$SCRIPT_DIR/scripts/lifecycle-lock.sh"

if [ ! -d "$SCRIPT_DIR/target" ]; then
    echo "test-server is not running on port $PORT (no $PID_FILE)."
    exit 0
fi
lifecycle_lock "$SCRIPT_DIR/target/test-server-$PORT.lock" \
    "a start or another stop of the test server on port $PORT is under way" || exit 1

if [ ! -f "$PID_FILE" ]; then
    echo "test-server is not running on port $PORT (no $PID_FILE)."
    exit 0
fi

PID="$(cat "$PID_FILE")"

# Removes the PID file when it still names the server this script read from it.
forget_pid() {
    if [ "$(cat "$PID_FILE" 2>/dev/null || true)" = "$PID" ]; then
        rm -f "$PID_FILE"
    fi
}

if ! kill -0 "$PID" 2>/dev/null; then
    echo "test-server is not running on port $PORT (stale PID $PID)."
    forget_pid
    exit 0
fi

# The number of a PID file that outlived its server can belong to another process, also to the test server of another
# checkout or port: only this test server on this port is stopped. The JAR is the last argument of its launch.
is_this_test_server() {
    case "$(ps -p "$PID" -o command= 2>/dev/null || true)" in
        *-Dquarkus.http.port="$PORT"\ *-jar\ "$SCRIPT_DIR/target/quarkus-app/quarkus-run.jar") return 0 ;;
        *) return 1 ;;
    esac
}

if ! is_this_test_server; then
    echo "Error: PID $PID is not the test server on port $PORT; not stopping it." >&2
    exit 1
fi

kill -TERM "$PID" 2>/dev/null || true
for _ in $(seq 1 40); do
    if ! kill -0 "$PID" 2>/dev/null; then
        forget_pid
        echo "test-server stopped on port $PORT (PID $PID)."
        exit 0
    fi
    sleep 0.25
done
# The server can have ended in the last moment and its number gone to another process: asked once more before the kill.
if ! is_this_test_server; then
    forget_pid
    echo "Error: PID $PID is no longer the test server on port $PORT; not killing it." >&2
    exit 1
fi
kill -KILL "$PID" 2>/dev/null || true
# The PID file goes only when the process has ended: until then it is what a later stop needs.
for _ in $(seq 1 20); do
    if ! kill -0 "$PID" 2>/dev/null; then
        forget_pid
        echo "test-server killed after 10 s on port $PORT (PID $PID)."
        exit 0
    fi
    sleep 0.25
done
echo "Error: the test server on port $PORT (PID $PID) did not end after the kill; $PID_FILE is kept." >&2
exit 1
