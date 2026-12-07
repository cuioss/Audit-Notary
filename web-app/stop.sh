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
# Stops the dev server that start.sh started on a port (README.adoc).
#   stop.sh [-p <port>]
# Only the dev server of target/web-app-<port>.pid is stopped; one on another port keeps running.
# The PID file holds the PID of `npm run dev`, whose tree is npm, node and Vite (observed with npm 11.20 and Vite 8.3.8:
# npm, then `node <checkout>/web-app/node_modules/.bin/vite` as its child). The script finds the tree below that PID with
# `pgrep -P` and refuses a PID whose tree holds no Vite of THIS checkout: a process that took over a stale PID is none
# of its business.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
PORT="${AUDIT_NOTARY_WEB_PORT:-5173}"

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

PID_FILE="$SCRIPT_DIR/target/web-app-$PORT.pid"
VITE_COMMAND="$SCRIPT_DIR/node_modules/.bin/vite"

# Every process below the given PID, children before their own children, one PID per line.
descendants() {
    local child
    for child in $(pgrep -P "$1" 2>/dev/null || true); do
        echo "$child"
        descendants "$child"
    done
}

# Whether one of the given PIDs runs the Vite of this checkout.
runs_vite_of_this_checkout() {
    local pid command
    for pid in "$@"; do
        command="$(ps -p "$pid" -o command= 2>/dev/null || true)"
        # The path ends the command line (`node <path>`) or is followed by arguments; `vitest` next to it does not match.
        case "$command" in
            *"$VITE_COMMAND" | *"$VITE_COMMAND "*) return 0 ;;
        esac
    done
    return 1
}

alive() {
    local pid
    for pid in "$@"; do
        if kill -0 "$pid" 2>/dev/null; then
            return 0
        fi
    done
    return 1
}

if [ ! -f "$PID_FILE" ]; then
    echo "web-app dev server is not running on port $PORT (no $PID_FILE)."
    exit 0
fi

PID="$(cat "$PID_FILE")"
case "$PID" in
    '' | *[!0-9]*)
        echo "web-app dev server is not running on port $PORT (no PID in $PID_FILE)."
        rm -f "$PID_FILE"
        exit 0
        ;;
esac
if ! kill -0 "$PID" 2>/dev/null; then
    echo "web-app dev server is not running on port $PORT (stale PID $PID)."
    rm -f "$PID_FILE"
    exit 0
fi

# The tree is read before the first signal: once npm is gone, Vite is a child of init and no longer found below it.
TREE=("$PID")
while IFS= read -r child; do
    [ -n "$child" ] && TREE+=("$child")
done < <(descendants "$PID")

if ! runs_vite_of_this_checkout "${TREE[@]}"; then
    COMMAND="$(ps -p "$PID" -o command= 2>/dev/null || true)"
    echo "Error: PID $PID is not the web-app dev server of this checkout ($COMMAND); not stopping it." >&2
    exit 1
fi

kill -TERM "${TREE[@]}" 2>/dev/null || true
for _ in $(seq 1 20); do
    if ! alive "${TREE[@]}"; then
        rm -f "$PID_FILE"
        echo "web-app dev server stopped on port $PORT (PID $PID, ${#TREE[@]} processes: ${TREE[*]}, tree found with pgrep -P)."
        exit 0
    fi
    sleep 0.25
done
kill -KILL "${TREE[@]}" 2>/dev/null || true
rm -f "$PID_FILE"
echo "web-app dev server killed after 5 s on port $PORT (PID $PID, ${#TREE[@]} processes: ${TREE[*]}, tree found with pgrep -P)."
