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
# Sourced by start.sh and stop.sh.
#
# One start or stop per port at a time (start.sh, stop.sh): a start that is not yet ready and a stop that is not yet
# done both read and write the PID file of the port, and two of them at once take each other's file away.
#
# The lock is a symbolic link whose target is the PID of the script that holds it. Creating a link either succeeds or
# fails as a whole, and the link carries its PID from the first moment, so there is no lock without a holder. A script
# releases only a lock that names itself. A lock whose holder no longer runs is not taken over, because two scripts
# that both found it stale could not take it over safely: the script names the file to remove and stops.

# lifecycle_lock <lock file> <what is under way, for the message>
lifecycle_lock() {
    LIFECYCLE_LOCK="$1"
    local holder
    # ln creates the link inside a directory of that name and reports success: such a path is never a lock.
    if [ -d "$LIFECYCLE_LOCK" ] && [ ! -L "$LIFECYCLE_LOCK" ]; then
        echo "Error: $LIFECYCLE_LOCK is a directory, not a lock of these scripts; remove it and try again." >&2
        LIFECYCLE_LOCK=""
        return 1
    fi
    if ln -s "$$" "$LIFECYCLE_LOCK" 2>/dev/null; then
        trap lifecycle_unlock EXIT
        return 0
    fi
    holder="$(readlink "$LIFECYCLE_LOCK" 2>/dev/null || true)"
    if [ -n "$holder" ] && kill -0 "$holder" 2>/dev/null; then
        echo "Error: $2 (PID $holder holds $LIFECYCLE_LOCK); try again when it is done." >&2
    else
        echo "Error: $LIFECYCLE_LOCK is left over from a script that no longer runs (PID ${holder:-unknown}); remove it and try again." >&2
    fi
    LIFECYCLE_LOCK=""
    return 1
}

lifecycle_unlock() {
    if [ -n "${LIFECYCLE_LOCK:-}" ] && [ "$(readlink "$LIFECYCLE_LOCK" 2>/dev/null || true)" = "$$" ]; then
        rm -f "$LIFECYCLE_LOCK"
    fi
    LIFECYCLE_LOCK=""
    trap - EXIT
}
