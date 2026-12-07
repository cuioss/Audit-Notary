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
# Starts the Vite dev server of the web app in the background (README.adoc).
#   start.sh [-p <port>] [-m <mock port>] [-f]
#   -p is the port of the dev server (AUDIT_NOTARY_WEB_PORT, default 5173), -m the port of the mock it proxies to
#   (AUDIT_NOTARY_MOCK_PORT, default 7420); -f runs it in the foreground instead.
# The PID and log files are keyed by the web port (target/web-app-<port>.pid and .log), so dev servers on two ports run
# side by side; stop one with stop.sh -p <port>. The PID is the one of `npm run dev`; the dev server is below it.
# The script exports both variables before it starts Vite: src/lib/ports.ts reads them, and vite.config.ts sets
# `strictPort` only when AUDIT_NOTARY_WEB_PORT names a port. Without that Vite moves to the next free port
# (https://vite.dev/config/server-options#server-strictport: "exit if specified port is already in use"), and this
# script would print an address nobody listens on.
# Readiness is the line that Vite prints for its local address, `Local:   http://127.0.0.1:<port>/` (checked in the source
# of the installed Vite 8.3.8, function printServerUrls in dist/node/chunks/node.js; the colour codes of a forced colour
# output would hide it), or a listener on the port that belongs to the process tree the script started.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
TARGET_DIR="$SCRIPT_DIR/target"
VITE_COMMAND="$SCRIPT_DIR/node_modules/.bin/vite"

# shellcheck source=scripts/dev-server.sh
. "$SCRIPT_DIR/scripts/dev-server.sh"

PORT="${AUDIT_NOTARY_WEB_PORT:-5173}"
MOCK_PORT="${AUDIT_NOTARY_MOCK_PORT:-7420}"
FOREGROUND=false

usage() {
    echo "Usage: $0 [-p port] [-m mock port] [-f]" >&2
}

while getopts "p:m:fh" option; do
    case "$option" in
        p) PORT="$OPTARG" ;;
        m) MOCK_PORT="$OPTARG" ;;
        f) FOREGROUND=true ;;
        h) usage; exit 0 ;;
        *) usage; exit 2 ;;
    esac
done

# normalize_port <value>: the port in its canonical decimal form (no leading zeros), which keys the PID file and is what
# src/lib/ports.ts reads; anything that is not an integer from 1 to 65535 ends the script with status 2.
normalize_port() {
    local value="$1"
    case "$value" in
        '' | *[!0-9]*)
            echo "Error: '$1' is not a port (an integer from 1 to 65535)." >&2
            exit 2
            ;;
    esac
    while [ "${value#0}" != "$value" ]; do
        value="${value#0}"
    done
    if [ -z "$value" ] || [ "${#value}" -gt 5 ] || [ "$value" -gt 65535 ]; then
        echo "Error: '$1' is not a port (an integer from 1 to 65535)." >&2
        exit 2
    fi
    echo "$value"
}

PORT="$(normalize_port "$PORT")"
MOCK_PORT="$(normalize_port "$MOCK_PORT")"

PID_FILE="$TARGET_DIR/web-app-$PORT.pid"
LOG_FILE="$TARGET_DIR/web-app-$PORT.log"
STOP_COMMAND="$SCRIPT_DIR/stop.sh -p $PORT"

mkdir -p "$TARGET_DIR"

if [ -f "$PID_FILE" ]; then
    EXISTING_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
    case "$EXISTING_PID" in
        '' | *[!0-9]*) EXISTING_PID="" ;;
    esac
    if [ -n "$EXISTING_PID" ] && kill -0 "$EXISTING_PID" 2>/dev/null; then
        dev_server_tree "$EXISTING_PID"
        if dev_server_runs_vite "$VITE_COMMAND" "${DEV_SERVER_TREE[@]}"; then
            echo "web-app dev server is already running on port $PORT (PID $EXISTING_PID); stop it with $STOP_COMMAND"
            exit 0
        fi
        echo "PID $EXISTING_PID of $PID_FILE is not the dev server of this checkout; the record is stale and removed."
    fi
    rm -f "$PID_FILE"
fi

# The script does not install: a missing node_modules is the person's decision (npm ci follows package-lock.json).
if [ ! -x "$VITE_COMMAND" ]; then
    echo "Error: $SCRIPT_DIR/node_modules has no Vite; run 'npm ci' in $SCRIPT_DIR first." >&2
    exit 1
fi

if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Error: port $PORT is in use; choose another with -p." >&2
    exit 1
fi

export AUDIT_NOTARY_WEB_PORT="$PORT"
export AUDIT_NOTARY_MOCK_PORT="$MOCK_PORT"
cd "$SCRIPT_DIR"

if [ "$FOREGROUND" = true ]; then
    exec npm run dev
fi

nohup npm run dev >"$LOG_FILE" 2>&1 &
echo $! >"$PID_FILE"

for _ in $(seq 1 120); do
    SERVER_PID="$(cat "$PID_FILE")"
    ADDRESS="$(sed -n 's/^.*Local:[[:space:]]*\(http[^[:space:]]*\).*$/\1/p' "$LOG_FILE" 2>/dev/null | head -n1 || true)"
    if [ -z "$ADDRESS" ]; then
        dev_server_tree "$SERVER_PID"
        if dev_server_listens "$PORT" "${DEV_SERVER_TREE[@]}"; then
            ADDRESS="http://127.0.0.1:$PORT/"
        fi
    fi
    if [ -n "$ADDRESS" ]; then
        echo "web-app dev server listening on $ADDRESS (proxying /api and /mock to the mock on port $MOCK_PORT)"
        echo "PID $SERVER_PID, log $LOG_FILE, stop with $STOP_COMMAND"
        exit 0
    fi
    if ! kill -0 "$SERVER_PID" 2>/dev/null; then
        echo "Error: web-app dev server exited; see $LOG_FILE" >&2
        tail -n 20 "$LOG_FILE" >&2 || true
        rm -f "$PID_FILE"
        exit 1
    fi
    sleep 0.25
done
echo "Error: web-app dev server did not report readiness within 30 s; it is still running and recorded in $PID_FILE: see $LOG_FILE, stop it with $STOP_COMMAND" >&2
exit 1
