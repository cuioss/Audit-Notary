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
# AUN-NFR-5, second half: the native image must refuse to boot with an invalid configuration, and
# --validate-config must report it with exit code 1. Neither call sets a signing key or the Git
# credential its `https` remotes need, so both report the missing settings
# of the service level as well (AUN-CONF-3).
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

# The fixture with the SAMM model files of the release, one word of the original and one id of the translation changed.
# Each is named at its place only when the image holds the shipped model and compares the files with it (AUN-OPS-1).
INVALID="$TARGET_DIR/audit-notary-config-invalid"
MODEL="$MODULE_DIR/../audit-notary/src/main/resources/META-INF/audit-notary/samm/models/v2.2.0"
rm -rf "$INVALID"
mkdir -p "$TARGET_DIR"
cp -R "$MODULE_DIR/src/main/docker/audit-notary-config-invalid" "$INVALID"
mkdir -p "$INVALID/modules/samm/models/v2.2.0"
sed 's/Do you understand the enterprise-wide risk appetite/Do you know the enterprise-wide risk appetite/' \
    "$MODEL/en.json" > "$INVALID/modules/samm/models/v2.2.0/en.json"
sed 's/"sm-a-1"/"sm-a-9"/' "$MODEL/de.json" > "$INVALID/modules/samm/models/v2.2.0/de.json"
chmod -R a+rX "$INVALID"
set +e
docker run --rm -v "$INVALID:/cfg:ro" audit-notary:it --validate-config /cfg > "$TARGET_DIR/invalid-config-validate.log" 2>&1
validate=$?
container="$(docker run -d -v "$INVALID:/app/config:ro" audit-notary:it)"
status=""
for _ in $(seq 1 30); do
    status="$(docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' "$container")"
    case "$status" in exited*) break ;; esac
    sleep 1
done
docker logs "$container" > "$TARGET_DIR/invalid-config-boot.log" 2>&1
docker rm -f "$container" >/dev/null
set -e
if [ "$validate" -ne 1 ]; then
    echo "--validate-config answered $validate for an invalid configuration, expected 1" >&2
    exit 1
fi
case "$status" in
    "exited 0" | running* | "") echo "the boot with an invalid configuration did not fail: $status" >&2; exit 1 ;;
esac
# One record per violation: the boot must log exactly the violations --validate-config reports for the fixture, as a
# multiset of "place: rule (code)" records, so an added violation of the fixture is expected without a list here.
records() { grep -o 'AUDIT-NOTARY-200: Invalid configuration at .*' "$1" | LC_ALL=C sort; }
expected="$(records "$TARGET_DIR/invalid-config-validate.log")"
actual="$(records "$TARGET_DIR/invalid-config-boot.log")"
[ -n "$expected" ] || { echo "--validate-config reported no AUDIT-NOTARY-200 record" >&2; exit 1; }
if [ "$expected" != "$actual" ]; then
    echo "the boot logged other violations than --validate-config reports:" >&2
    diff <(echo "$expected") <(echo "$actual") >&2 || true
    exit 1
fi
# The fixture covers every rule group of the bootstrap; each of these places must be among the records.
for place in 'audit-notary.yaml#/repositories/0/alias' 'audit-notary.yaml#/repositories/0/remote' \
        'audit-notary.yaml#/repositories/0/confidentiality' 'audit-notary.yaml#/repositories/0/retention' \
        'audit-notary.yaml#/repositories/1/alias' 'audit-notary.yaml#/repositories/1/credential-ref' \
        'audit-notary.yaml#/repositories/2/remote' \
        'audit-notary.yaml#/repositories/3/remote' 'audit-notary.yaml#/repositories/4/remote' \
        'audit-notary.yaml#/rights/assessors/0/repository' 'audit-notary.yaml#/rights/assessors/0/element' \
        'audit-notary.yaml#/rights/assessors/0/actions/0' 'audit-notary.yaml#/rights/assessors/1/element' \
        'audit-notary.yaml#/rights/assessors/1/actions/0' \
        'audit-notary.yaml#/oidc/issuer' 'audit-notary.yaml#/oidc/client-credential-ref' 'audit-notary.yaml#/web/origin' \
        'audit-notary.yaml#/content-language' 'audit-notary.yaml#/categories' 'audit-notary.yaml#/categories/2/id' \
        'audit-notary.yaml#/rail/groups/0/name/de' 'audit-notary.yaml#/rail/groups/0/entries/1' \
        'audit-notary.git.credential-ref' 'audit-notary.signing.key-ref' 'audit-notary.signing.allowed-signers' \
        'audit-notary.anchor.signed-key-ref' 'audit-notary.anchor.signed-allowed-signers' \
        'modules/samm.yaml#/parts' 'modules/samm.yaml#/parts/0/state' 'modules/samm.yaml#/settings' \
        'modules/samm/models/v2.2.0/en.json#/functions/0/practices/0/streams/0/questions/0/text' \
        'modules/samm/models/v2.2.0/de.json#/functions/0/practices/0/streams/0/questions'; do
    grep -qF "Invalid configuration at $place: " <<< "$expected" \
        || { echo "the fixture no longer produces a violation of $place" >&2; exit 1; }
done
# Nothing else of the original differs from the model in the image.
[ "$(grep -cF 'modules/samm/models/v2.2.0/en.json#' <<< "$expected")" -eq 1 ] \
    || { echo "the image reports more than the changed word of the SAMM original" >&2; exit 1; }
echo "an invalid configuration stops the boot ($status) and fails --validate-config"
