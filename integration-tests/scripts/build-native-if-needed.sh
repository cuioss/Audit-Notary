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
# Builds the native runner of the audit-notary module unless the one in target/ was built from the same inputs, then the
# image audit-notary:it. The native build runs in a container (Mandrel, profile native). The inputs are fingerprinted by
# path and content: the build files of the reactor (dependency versions included), the sources and resources of
# audit-notary and web-app, and the web app's package lock. An added, changed or deleted file rebuilds.
# The build skips only the Vitest run of web-app (-Dskip.npm.test, web-app/pom.xml): the reactor that runs this script
# has already run it, or skips it on purpose as the integration lane does, and the runner does not depend on it. It
# inherits no property of that reactor, so without the skip Vitest ran again. package does not reach the verify phase, to
# which the lint and the type check of web-app are bound. Surefire still runs: the profile native of audit-notary/pom.xml
# narrows it to NativeRegistrationTest, so that no image is packaged with stale native registrations. -Dmaven.test.skip
# is not used, because it also skips the test compilation and so that test
# (https://maven.apache.org/plugins/maven-compiler-plugin/testCompile-mojo.html#skip,
# https://maven.apache.org/surefire/maven-surefire-plugin/test-mojo.html#skip).
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

APP_DIR="$REPO_ROOT/audit-notary"
STAMP="$APP_DIR/target/native-inputs.sha256"
fingerprint() {
    (cd "$REPO_ROOT" && find pom.xml .mvn audit-notary/pom.xml audit-notary/src/main web-app/pom.xml web-app/package.json \
        web-app/package-lock.json web-app/vite.config.ts web-app/tsconfig.json web-app/src web-app/static \
        -type f -not -path '*/node_modules/*' -print0 2>/dev/null \
        | LC_ALL=C sort -z | xargs -0 shasum -a 256 | shasum -a 256 | cut -d' ' -f1)
}
RUNNER="$(ls "$APP_DIR"/target/*-runner 2>/dev/null | head -n1 || true)"
INPUTS="$(fingerprint)"
if [ -z "$RUNNER" ] || [ ! -f "$STAMP" ] || [ "$(cat "$STAMP")" != "$INPUTS" ]; then
    echo "building the native runner"
    (cd "$REPO_ROOT" && ./mvnw -q package -Pnative -pl audit-notary -am -Dskip.npm.test=true)
    echo "$INPUTS" > "$STAMP"
else
    echo "native runner is current: $RUNNER"
fi
docker build -q -f "$APP_DIR/src/main/docker/Dockerfile.native" \
    --build-arg APP_VERSION=it --build-arg APP_REVISION="$(git -C "$REPO_ROOT" rev-parse --short HEAD)" \
    -t audit-notary:it "$APP_DIR" >/dev/null
echo "image audit-notary:it built"
