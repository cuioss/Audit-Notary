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

if [ ! -f "$PID_FILE" ]; then
    echo "test-server is not running on port $PORT (no $PID_FILE)."
    exit 0
fi

PID="$(cat "$PID_FILE")"
if ! kill -0 "$PID" 2>/dev/null; then
    echo "test-server is not running on port $PORT (stale PID $PID)."
    rm -f "$PID_FILE"
    exit 0
fi

COMMAND="$(ps -p "$PID" -o command= 2>/dev/null || true)"
# The number of a PID file that outlived its server can belong to another process, also to the test server of another
# checkout or port: only this test server on this port is stopped. The JAR is the last argument of its launch.
case "$COMMAND" in
    *-Dquarkus.http.port="$PORT"\ *-jar\ "$SCRIPT_DIR/target/quarkus-app/quarkus-run.jar") ;;
    *)
        echo "Error: PID $PID is not the test server on port $PORT ($COMMAND); not stopping it." >&2
        exit 1
        ;;
esac

kill -TERM "$PID" 2>/dev/null || true
for _ in $(seq 1 40); do
    if ! kill -0 "$PID" 2>/dev/null; then
        rm -f "$PID_FILE"
        echo "test-server stopped on port $PORT (PID $PID)."
        exit 0
    fi
    sleep 0.25
done
kill -KILL "$PID" 2>/dev/null || true
rm -f "$PID_FILE"
echo "test-server killed after 10 s on port $PORT (PID $PID)."
