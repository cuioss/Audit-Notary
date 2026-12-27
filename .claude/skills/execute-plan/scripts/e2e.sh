#!/usr/bin/env bash
# Runs Playwright specs of web-e2e with ONE worker on fresh ports, with a temporary config under .plan/temp/ that uses
# a cached headless chromium when one exists. The e2e global setup starts its own test server: stop your own first (a
# running one on the chosen port makes the setup skip its own and the run fails with connection errors).
# usage: e2e.sh [playwright arguments, e.g. tests/configuration.spec.js -g "text"]
# env:   LOG=<file> (default .plan/temp/e2e-<pid>.log)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
TMP="$ROOT/.plan/temp"
mkdir -p "$TMP"

port_free() { ! lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
command -v lsof >/dev/null || { echo "lsof is needed to find free ports" >&2; exit 2; }

WEB=""; MOCK=""
for base in $(seq 5800 10 5990); do
  m=$((base + 2000))
  if [ "$base" != 5173 ] && port_free "$base" && port_free "$m"; then WEB=$base; MOCK=$m; break; fi
done
[ -n "$WEB" ] || { echo "no free port pair in 5800..5990 / 7800..7990" >&2; exit 2; }

CONFIG="$TMP/pw.config.mjs"
cat > "$CONFIG" <<EOF
import base from '$ROOT/web-e2e/playwright.config.js';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
let exe;
if (fs.existsSync(cache)) {
  const dir = fs.readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop();
  const candidate = dir && path.join(cache, dir, 'chrome-headless-shell-mac-arm64/chrome-headless-shell');
  if (candidate && fs.existsSync(candidate)) exe = candidate;
}
export default {
  ...base,
  testDir: '$ROOT/web-e2e/tests',
  globalSetup: '$ROOT/web-e2e/global-setup.js',
  outputDir: '$TMP/pw-results',
  workers: 1,
  webServer: { ...base.webServer, command: \`npm run dev --prefix $ROOT/web-app -- --port \${process.env.AUDIT_NOTARY_WEB_PORT} --strictPort\`, cwd: '$ROOT/web-e2e' },
  reporter: [['list']],
  projects: base.projects.map((p) => ({ ...p, use: { ...p.use, ...(exe ? { launchOptions: { executablePath: exe } } : {}) } })),
};
EOF

LOG="${LOG:-$TMP/e2e-$$.log}"
echo "web port $WEB, mock port $MOCK, log $LOG"
cd "$ROOT/web-e2e"
AUDIT_NOTARY_WEB_PORT=$WEB AUDIT_NOTARY_MOCK_PORT=$MOCK npx playwright test -c "$CONFIG" --workers=1 "$@" 2>&1 | tee "$LOG"
