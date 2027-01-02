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
# Generates the signing keys of the stack into target/signing (never committed): the commit-signing key and the anchor
# key, unencrypted Ed25519 keys in the OpenSSH format, each with its file of allowed signers. Test keys of this stack only.
# A complete set is reused; a missing file regenerates all of them, so keys and allowed signers match.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

KEY_DIR="$TARGET_DIR/signing"
complete=true
for name in signing anchor; do
    [ -f "$KEY_DIR/$name-key" ] && [ -f "$KEY_DIR/$name-allowed-signers" ] || complete=false
done
if [ "$complete" = true ]; then
    echo "signing keys present in $KEY_DIR"
    exit 0
fi
mkdir -p "$KEY_DIR"
for name in signing anchor; do
    rm -f "$KEY_DIR/$name-key" "$KEY_DIR/$name-key.pub"
    ssh-keygen -q -t ed25519 -N "" -C "audit-notary-it" -f "$KEY_DIR/$name-key"
    printf 'audit-notary-it %s\n' "$(cut -d ' ' -f 1,2 "$KEY_DIR/$name-key.pub")" > "$KEY_DIR/$name-allowed-signers"
done
# The user of the container is another one than the user of the host.
chmod 644 "$KEY_DIR"/*
echo "signing keys written to $KEY_DIR"
