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
# The scenario menu of web-mock/start.sh (README.adoc). The file only defines functions; start.sh sources it, and
# scripts/start-menu.test.sh sources it to drive the menu from a pipe, without a terminal.
#
# The menu lists the primary scenarios of src/main/resources/scenarios/primary.txt (the file the Java catalogue reads, so
# the menu cannot drift from it), each with the "description" of its scenario file, and ends on a stop entry. A choice
# starts the mock (the first one) or switches the running mock (every later one) through the control plane the mock
# already has, POST /mock/scenario (MockEngine.switchScenario), so the sessions of the browser stay.
#
# The functions the caller supplies, because they depend on its paths and are replaced by recorders in the test:
#   menu_start_mock <scenario>   starts the mock with that scenario, returns when it listens
#   menu_stop_all                stops the mock, and the dev server of this checkout when one runs (menu_stop_servers does the work)
# The variable the caller sets: MENU_MOCK_PORT (the port of the mock) and, for menu_load_scenarios, the directory it is
# given. The test replaces mock_request and menu_stdin_is_terminal.

MENU_DEFAULT_SCENARIO="workshop"

MENU_NAMES=()
MENU_DESCRIPTIONS=()
MENU_CHOICE=""
MENU_MOCK_PORT="${MENU_MOCK_PORT:-7420}"

# Whether standard input is a terminal; the test redefines it.
menu_stdin_is_terminal() {
    [ -t 0 ]
}

# Whether the menu is shown: no scenario was given (the argument is `true` when -s was) and standard input is a terminal.
# A script, a CI step, a pipe or a redirect gets no menu and the default scenario, as before the menu existed.
menu_applies() {
    [ "$1" = false ] && menu_stdin_is_terminal
}

# The "description" of a scenario file, read with sed (no jq). The first match is the one of the scenario itself, which
# stands near the top of the file; q ends sed there ("Branch to the end of the script and quit without starting a new
# cycle", POSIX sed, https://pubs.opengroup.org/onlinepubs/9799919799/utilities/sed.html, Editing Commands in sed).
menu_description() {
    sed -n \
        -e '/^[[:space:]]*"description"[[:space:]]*:/{' \
        -e 's/^[[:space:]]*"description"[[:space:]]*:[[:space:]]*"\(.*\)",\{0,1\}[[:space:]]*$/\1/p' \
        -e 'q' \
        -e '}' "$1"
}

# menu_load_scenarios <scenarios directory>: fills MENU_NAMES and MENU_DESCRIPTIONS from primary.txt, in its order.
# Blank lines and lines that start with # are comments. Returns 1, with the reason on standard error, when the file is
# missing, holds no scenario or names one in a form that cannot be sent as a JSON string.
menu_load_scenarios() {
    local dir="$1" primary line description
    primary="$dir/primary.txt"
    MENU_NAMES=()
    MENU_DESCRIPTIONS=()
    if [ ! -f "$primary" ]; then
        echo "Error: no $primary; the scenario menu has nothing to list." >&2
        return 1
    fi
    while IFS= read -r line || [ -n "$line" ]; do
        # The Java reader strips the surrounding whitespace of a line (ScenarioRegistry.primaryNames); so does this one.
        line="${line%$'\r'}"
        line="${line#"${line%%[![:space:]]*}"}"
        line="${line%"${line##*[![:space:]]}"}"
        case "$line" in
            '' | '#'*) continue ;;
            # The rule of the Java catalogue (ScenarioRegistry.NAME): a lower-case letter or a digit, then those or -. The
            # letters are spelled out, because what the range a-z holds follows the locale: "The sorting order of characters
            # in range expressions, and the characters included in the range, are determined by the current locale and the
            # values of the LC_COLLATE and LC_ALL shell variables, if set", and where a locale sorts in dictionary order
            # [a-dx-z] "might be equivalent to [aBbCcDdxYyZz]" (Bash Reference Manual, 3.5.8.1 Pattern Matching,
            # https://www.gnu.org/software/bash/manual/html_node/Pattern-Matching.html). The test case "a name the Java
            # catalogue does not read is refused" (start-menu.test.sh) holds the rule for an upper-case letter.
            -* | *[!abcdefghijklmnopqrstuvwxyz0-9-]*)
                echo "Error: '$line' in $primary is not a scenario name (lower-case letters, digits and -, not starting with -)." >&2
                return 1
                ;;
        esac
        description=""
        if [ -f "$dir/$line.json" ]; then
            description="$(menu_description "$dir/$line.json")"
        fi
        MENU_NAMES+=("$line")
        MENU_DESCRIPTIONS+=("$description")
    done <"$primary"
    if [ "${#MENU_NAMES[@]}" -eq 0 ]; then
        echo "Error: no primary scenarios in $primary." >&2
        return 1
    fi
}

# The number of the entry the empty line chooses.
menu_default_index() {
    local i
    for i in "${!MENU_NAMES[@]}"; do
        if [ "${MENU_NAMES[$i]}" = "$MENU_DEFAULT_SCENARIO" ]; then
            echo $((i + 1))
            return 0
        fi
    done
    echo 1
}

# menu_show <true|false>: prints the list; the argument says whether the stop entry ends it.
menu_show() {
    local with_stop="$1" i number
    echo ""
    echo "Scenarios:"
    for i in "${!MENU_NAMES[@]}"; do
        number=$((i + 1))
        if [ "$number" = "$(menu_default_index)" ]; then
            echo "  $number) ${MENU_NAMES[$i]} (default)"
        else
            echo "  $number) ${MENU_NAMES[$i]}"
        fi
        if [ -n "${MENU_DESCRIPTIONS[$i]}" ]; then
            echo "     ${MENU_DESCRIPTIONS[$i]}"
        fi
    done
    if [ "$with_stop" = true ]; then
        echo "  $((${#MENU_NAMES[@]} + 1))) stop"
        echo "     Stops the mock and, when this checkout runs one, the dev server of the web app."
        echo "  q) quit the menu and leave the mock running"
    else
        echo "  q) quit without starting the mock"
    fi
}

# menu_pick <true|false>: shows the list and reads one line until it holds an entry. The argument says whether the stop
# entry is offered. Returns 0 with the scenario in MENU_CHOICE, 1 for the stop entry, 2 for q or the end of the input.
# An empty line chooses the default entry; an invalid entry is reported and the list is shown again, it chooses nothing.
menu_pick() {
    local with_stop="$1" count="${#MENU_NAMES[@]}" last choice
    last="$count"
    if [ "$with_stop" = true ]; then
        last=$((count + 1))
    fi
    MENU_CHOICE=""
    while true; do
        menu_show "$with_stop"
        printf 'Select [1-%s, q to quit] (default %s): ' "$last" "$(menu_default_index)"
        # read returns non-zero at the end of the input (bash `help read`: "The return code is zero, unless end-of-file is
        # encountered, ..."), also for a last line without a newline, whose text is in the variable all the same: "If
        # end-of-file is detected before a terminating logical line delimiter is encountered, the variables specified by
        # the var operands shall be set as described above and the exit status shall be 1" (POSIX read, DESCRIPTION,
        # https://pubs.opengroup.org/onlinepubs/9799919799/utilities/read.html); start-menu.test.sh holds both cases.
        # Such a choice is taken; the end of the input on an empty line ends the menu.
        # The loader of primary.txt makes the same distinction.
        if ! IFS= read -r choice; then
            echo ""
            if [ -z "$choice" ]; then
                return 2
            fi
        fi
        choice="${choice//[[:space:]]/}"
        case "$choice" in
            '')
                MENU_CHOICE="${MENU_NAMES[$(($(menu_default_index) - 1))]}"
                return 0
                ;;
            q | Q)
                return 2
                ;;
            *[!0-9]* | ?????*)
                echo "Invalid selection '$choice'; choose a number from 1 to $last, or q."
                continue
                ;;
        esac
        choice=$((10#$choice))
        if [ "$choice" -ge 1 ] && [ "$choice" -le "$count" ]; then
            MENU_CHOICE="${MENU_NAMES[$((choice - 1))]}"
            return 0
        fi
        if [ "$with_stop" = true ] && [ "$choice" -eq "$last" ]; then
            return 1
        fi
        echo "Invalid selection '$choice'; choose a number from 1 to $last, or q."
    done
}

# mock_request <method> <path> [<json body>]: one request to the control plane of the mock on MENU_MOCK_PORT. Prints the
# body, then the HTTP status on a last line of its own; returns curl's own status (not 0 when the mock cannot be reached).
# The options are those of curl's manual, https://curl.se/docs/manpage.html: -s and -S (quiet, but the error stays),
# -m (the time limit), -w with the variable http_code (the status), -X (the method), -H and -d (the header and the body).
mock_request() {
    local method="$1" path="$2" body="${3:-}"
    local url="http://127.0.0.1:$MENU_MOCK_PORT$path"
    if [ -n "$body" ]; then
        curl -sS -m 10 -w '\n%{http_code}' -X "$method" -H 'Content-Type: application/json' -d "$body" "$url"
    else
        curl -sS -m 10 -w '\n%{http_code}' -X "$method" "$url"
    fi
}

# menu_switch_scenario <name>: switches the running mock with POST /mock/scenario and prints the scenario the mock
# answers with; a refusal (an unknown scenario, an invalid one) or a mock that does not answer is reported, and returns 1.
# The mock keeps its sessions and clears its acts (MockEngine.switchScenario), so the tab of the browser keeps working.
menu_switch_scenario() {
    local name="$1" answer status body active
    if ! answer="$(mock_request POST /mock/scenario "{\"scenario\":\"$name\"}")"; then
        echo "Error: the mock on port $MENU_MOCK_PORT did not answer; whether the switch to '$name' happened is unknown (GET /mock/state tells)." >&2
        return 1
    fi
    status="${answer##*$'\n'}"
    body="${answer%$'\n'*}"
    if [ "$status" != "200" ]; then
        echo "Error: the mock refused the switch to '$name' (HTTP $status): $body" >&2
        return 1
    fi
    active="$(printf '%s' "$body" | sed -n 's/.*"scenario":"\([^"]*\)".*/\1/p')"
    echo "The mock now runs the scenario '${active:-$name}' (sessions kept, acts cleared)."
}

# menu_stop_servers <mock dir> <mock port> <web-app dir>: stops the mock of that port (<mock dir>/stop.sh) and the dev
# server of every port the web-app directory holds a PID file for (target/web-app-<port>.pid, the name web-app/start.sh
# gives it: a port from 1 to 65535 without leading zeros), each with <web-app dir>/stop.sh -p <port>; nothing is printed about a dev
# server that has no PID file. Every stop is tried; returns 1 when one refused or failed.
menu_stop_servers() {
    local mock_dir="$1" mock_port="$2" app_dir="$3" result=0
    local file web_port
    "$mock_dir/stop.sh" -p "$mock_port" || result=1
    for file in "$app_dir"/target/web-app-*.pid; do
        if [ ! -f "$file" ]; then
            continue
        fi
        web_port="${file##*/web-app-}"
        web_port="${web_port%.pid}"
        case "$web_port" in
            '' | 0* | *[!0-9]*) continue ;;
        esac
        # stop.sh refuses what is no port (1 to 65535) with status 2; a file of that name is no record of a dev server.
        if [ "${#web_port}" -gt 5 ] || [ "$web_port" -gt 65535 ]; then
            continue
        fi
        "$app_dir/stop.sh" -p "$web_port" || result=1
    done
    return "$result"
}

# menu_run <true|false>: the menu of a background start. The argument says whether a mock already runs. The first choice
# starts the mock (menu_start_mock), every later one switches it; the list is shown again after each, and ends on the
# stop entry (menu_stop_all), on q or on the end of the input, which leave a running mock as it is. A switch that fails
# is reported and the menu goes on. Returns the status of menu_stop_all after the stop entry, otherwise 0.
menu_run() {
    local started="$1" status stop_status
    while true; do
        status=0
        menu_pick true || status=$?
        case "$status" in
            0)
                if [ "$started" = true ]; then
                    menu_switch_scenario "$MENU_CHOICE" || true
                else
                    menu_start_mock "$MENU_CHOICE"
                    started=true
                fi
                ;;
            1)
                stop_status=0
                menu_stop_all || stop_status=$?
                return "$stop_status"
                ;;
            *)
                return 0
                ;;
        esac
    done
}
