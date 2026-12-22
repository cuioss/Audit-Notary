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
# The process functions that web-app/start.sh and web-app/stop.sh share (README.adoc): the tree below a PID and the
# question whether that tree runs the Vite of THIS checkout. The file only defines functions; it runs nothing.
#
# The PID file holds the PID that `nohup npm run dev` got. What the script relies on is the tree below it, read with
# `pgrep -P` whatever its depth, and the command line of the Vite process, which dev_server_is_vite_command reads as
# `node <checkout>/web-app/node_modules/.bin/vite`: the executable `node`, then the path of the checkout's own Vite as a
# complete argument. A tree in which no process has that command line is not taken for the dev server, and
# web-app/stop.sh signals none of its processes; a tree that has one is signalled as a whole, the npm parent included.
# `pgrep -P <pid>` lists the processes whose parent is that PID (https://man7.org/linux/man-pages/man1/pgrep.1.html,
# option -P: "Only match processes whose parent process ID is listed."). `ps -p <pid> -o command=` prints the command line
# of that process: -p selects the process with that ID, `command` is a keyword of -o ("command and arguments" in the macOS ps(1),
# https://keith.github.io/xcode-man-pages/ps.1.html; an alias of `args` in the Linux ps(1),
# https://man7.org/linux/man-pages/man1/ps.1.html, section Standard format specifiers), and a keyword with an empty header
# (`command=`) suppresses the header line ("If all keywords have empty header texts, no header line is written." in the
# macOS ps(1); "If all column headers are empty (ps -o pid= -o comm=) then the header line will not be output." in the Linux
# one; POSIX says the same, https://pubs.opengroup.org/onlinepubs/9799919799/utilities/ps.html, STDOUT).
# `kill -0 <pid>` is the null signal: "If sig is 0 (the null signal), error checking is performed but no signal is actually
# sent" (POSIX kill(), https://pubs.opengroup.org/onlinepubs/9799919799/functions/kill.html, DESCRIPTION; the kill utility
# performs actions equivalent to kill(), https://pubs.opengroup.org/onlinepubs/9799919799/utilities/kill.html, DESCRIPTION).
# It fails for a PID with no process ([ESRCH]: "No process or process group can be found corresponding to that specified by
# pid") and for a process the caller may not signal ([EPERM]: "The process does not have permission to send the signal to any
# receiving process", section ERRORS), and the shell reports one failure status for both. The two are told apart by
# `ps -p <pid> -o pid=`: -p writes "information for processes whose process ID numbers are given in proclist", and a
# selection option replaces the default list of the caller's own processes ("If any are specified, the default list shall
# be ignored", POSIX ps, OPTIONS, as above), so a process of another user is listed and an unused PID is not.

# dev_server_normalize_port <value>: prints the port in its canonical decimal form (no leading zeros), which keys the PID
# file and is what src/lib/ports.ts reads, and returns 0; anything that is not an integer from 1 to 65535 is reported on
# standard error and returns 1.
dev_server_normalize_port() {
    local value="$1"
    case "$value" in
        '' | *[!0-9]*)
            echo "Error: '$1' is not a port (an integer from 1 to 65535)." >&2
            return 1
            ;;
    esac
    while [ "${value#0}" != "$value" ]; do
        value="${value#0}"
    done
    if [ -z "$value" ] || [ "${#value}" -gt 5 ] || [ "$value" -gt 65535 ]; then
        echo "Error: '$1' is not a port (an integer from 1 to 65535)." >&2
        return 1
    fi
    echo "$value"
}

# The PIDs below the given PID, children before their own children, one per line.
dev_server_descendants() {
    local child
    for child in $(pgrep -P "$1" 2>/dev/null || true); do
        echo "$child"
        dev_server_descendants "$child"
    done
}

# dev_server_tree <pid>: sets DEV_SERVER_TREE to the PID and everything below it. The tree is read before a signal is
# sent: once npm is gone, Vite is a child of init and no longer found below it.
dev_server_tree() {
    local child
    DEV_SERVER_TREE=("$1")
    while IFS= read -r child; do
        if [ -n "$child" ]; then
            DEV_SERVER_TREE+=("$child")
        fi
    done < <(dev_server_descendants "$1")
}

# dev_server_is_vite_command <vite path> <command line>: whether the command line is `node` running that Vite. The
# executable is `node` or ends in `/node`, and the path stands as a complete argument, so `node /backup/<path>`,
# `vim <path>` and `<path>` of a `vitest` do not match.
dev_server_is_vite_command() {
    case "$2" in
        node\ * | /*/node\ *) ;;
        *) return 1 ;;
    esac
    case " $2 " in
        *" $1 "*) return 0 ;;
    esac
    return 1
}

# dev_server_runs_vite <vite path> <pid>...: whether one of the PIDs runs that Vite.
dev_server_runs_vite() {
    local vite="$1" pid command
    shift
    for pid in "$@"; do
        command="$(ps -p "$pid" -o command= 2>/dev/null || true)"
        if dev_server_is_vite_command "$vite" "$command"; then
            return 0
        fi
    done
    return 1
}

# dev_server_pid_exists <pid>: whether a process with that ID exists, owned by this user or not: ps lists it, or ps could
# not answer, so that a failed inspection is never read as the absence of the process. POSIX names only the exit
# statuses 0 and ">0 An error occurred" (ps, EXIT STATUS) and does not say which of them a selection of no process is;
# the macOS ps writes nothing then and ends with status 1 (`if (nkept == 0) exit(1);` in main of ps.c,
# https://github.com/apple-oss-distributions/adv_cmds/blob/main/ps/ps.c). So no output with a status of 0 or 1 is read
# as "no such process", and no output with a status above 1 as no answer. The macOS ps also ends its own errors with
# status 1 (`errx(1, ...)` in the same file): such an error without output cannot be told from "no such process" here.
dev_server_pid_exists() {
    local listed status=0
    listed="$(ps -p "$1" -o pid= 2>/dev/null)" || status=$?
    [ -n "$listed" ] || [ "$status" -gt 1 ]
}

# dev_server_may_signal <pid>: whether `kill -0 <pid>` succeeds. It fails for a process that does not exist as well.
dev_server_may_signal() {
    kill -0 "$1" 2>/dev/null
}

# dev_server_is_foreign <pid>: whether the process exists and this user may not signal it. The existence is asked again
# after the signal check failed, so that a process that ended in between is no foreign one.
dev_server_is_foreign() {
    dev_server_pid_exists "$1" || return 1
    if dev_server_may_signal "$1"; then
        return 1
    fi
    dev_server_pid_exists "$1"
}

# dev_server_foreign_message <pid> <pid file>: the sentence for a recorded PID of a live process that this user may not signal.
dev_server_foreign_message() {
    echo "PID $1 of $2 is a live process that this user may not signal; it is not touched and the record is left alone."
}

# dev_server_alive <pid>...: whether one of the PIDs is alive.
dev_server_alive() {
    local pid
    for pid in "$@"; do
        if kill -0 "$pid" 2>/dev/null; then
            return 0
        fi
    done
    return 1
}

# dev_server_listens <port> <pid>...: whether one of the PIDs listens on the TCP port, so that a listener of another
# process on the port is not taken for the dev server.
dev_server_listens() {
    local port="$1" listener pid
    shift
    for listener in $(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null || true); do
        for pid in "$@"; do
            if [ "$listener" = "$pid" ]; then
                return 0
            fi
        done
    done
    return 1
}
