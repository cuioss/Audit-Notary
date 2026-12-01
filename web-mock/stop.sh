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
# Stops the web mock that start.sh started on a port (README.adoc). Refuses a PID whose command line is not the web mock.
#   stop.sh [-p <port>]
# Only the mock of target/web-mock-<port>.pid is stopped; a mock on another port keeps running.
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

PID_FILE="$SCRIPT_DIR/target/web-mock-$PORT.pid"

if [ ! -f "$PID_FILE" ]; then
    echo "web-mock is not running on port $PORT (no $PID_FILE)."
    exit 0
fi

PID="$(cat "$PID_FILE")"
if ! kill -0 "$PID" 2>/dev/null; then
    echo "web-mock is not running on port $PORT (stale PID $PID)."
    rm -f "$PID_FILE"
    exit 0
fi

COMMAND="$(ps -p "$PID" -o command= 2>/dev/null || true)"
case "$COMMAND" in
    *WebMockCli*) ;;
    *)
        echo "Error: PID $PID is not the web mock ($COMMAND); not stopping it." >&2
        exit 1
        ;;
esac

kill -TERM "$PID"
for _ in $(seq 1 20); do
    if ! kill -0 "$PID" 2>/dev/null; then
        rm -f "$PID_FILE"
        echo "web-mock stopped on port $PORT (PID $PID)."
        exit 0
    fi
    sleep 0.25
done
kill -KILL "$PID" 2>/dev/null || true
rm -f "$PID_FILE"
echo "web-mock killed after 5 s on port $PORT (PID $PID)."
