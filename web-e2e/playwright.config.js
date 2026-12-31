import { defineConfig, devices } from '@playwright/test';
import {
  BASE_URL,
  MOCK_PORT,
  PORTS_ASSIGNED,
  SHARD,
  WEB_PORT,
  WORKTREE_OFFSET,
} from './tests/helpers/ports.js';

/**
 * The end-to-end suite (doc/specification/testing.adoc): the Vite dev server of web-app, whose `/api` and
 * `/mock` go to the test server (test-server), which the global setup starts.
 *
 * One worker per process: the test server is one instance whose profile the tests switch. A sharded run
 * (scripts/run-shards.js) starts one process per shard, each with its own ports, its own test server, its own dev server
 * with its own dependency cache, and its own output directory.
 *
 * Three projects: `desktop` and `phone` are the functional suite, `sweeps` the two sweeps over every view (the
 * accessibility sweep and the readability of both themes). Two targets run them: `npm run test:e2e` (desktop and
 * phone) and `npm run test:sweeps` (sweeps); a bare `playwright test` runs all three.
 *
 * - AUDIT_NOTARY_E2E_MAX_FAILURES: the failure limit of the process, 10 by default, 0 for no limit.
 * - PLAYWRIGHT_OUTPUT_DIR: the output base, `target` by default; the results and the HTML report go below it.
 * - AUDIT_NOTARY_E2E_JSON: `1` adds the json reporter, which writes results.json to the output base; the sweeps
 *   workflow sets it, and scripts/sweep-report.js merges the reports of the shards. Unset, the reporters are unchanged.
 */
const OUTPUT_BASE = process.env.PLAYWRIGHT_OUTPUT_DIR ?? 'target';

/** Whether the json reporter writes results.json (AUDIT_NOTARY_E2E_JSON=1). */
const JSON_REPORT = process.env.AUDIT_NOTARY_E2E_JSON === '1';

/** The two sweeps over every view: their own project and their own target. */
const SWEEPS = [/(^|[\\/])a11y-sweep\.spec\.js$/, /(^|[\\/])theme-readability\.spec\.js$/];

/** The phone project's tests. */
const MOBILE = /(^|[\\/])mobile\.spec\.js$/;

/**
 * The failure limit of the process: after that many failed tests it stops.
 *
 * @returns {number} a non-negative integer; 0 means no limit
 */
function maxFailures() {
  const raw = (process.env.AUDIT_NOTARY_E2E_MAX_FAILURES ?? '').trim();
  if (raw === '') return 10;
  if (!/^\d+$/.test(raw)) {
    throw new Error(
      `Invalid AUDIT_NOTARY_E2E_MAX_FAILURES: "${raw}". Expected a non-negative integer.`,
    );
  }
  return Number(raw);
}

// The ports this run took, said once: by the main Playwright process, not by every worker that loads the configuration.
if (process.env.TEST_WORKER_INDEX === undefined) {
  const origin =
    WORKTREE_OFFSET > 0
      ? `the offset ${WORKTREE_OFFSET} of this worktree added to a default base`
      : 'no worktree offset';
  console.info(
    `web-e2e: shard ${SHARD} on web port ${WEB_PORT}, mock port ${MOCK_PORT} (${origin})`,
  );
}

export default defineConfig({
  testDir: './tests',
  outputDir: `${OUTPUT_BASE}/test-results`,
  fullyParallel: true,
  workers: 1,
  maxFailures: maxFailures(),
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: `${OUTPUT_BASE}/playwright-report`, open: 'never' }],
    ...(JSON_REPORT ? [['json', { outputFile: `${OUTPUT_BASE}/results.json` }]] : []),
  ],
  globalSetup: './global-setup.js',
  use: {
    baseURL: BASE_URL,
    // Dates and times are shown in the zone of the browser; pinned, a run reads the same on every machine and in CI.
    timezoneId: 'Europe/Berlin',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run dev --prefix ../web-app -- --port ${WEB_PORT} --strictPort`,
    url: BASE_URL,
    env: {
      AUDIT_NOTARY_WEB_PORT: String(WEB_PORT),
      AUDIT_NOTARY_MOCK_PORT: String(MOCK_PORT),
      // Each shard's dev server has its own dependency cache (web-app/vite.config.ts).
      AUDIT_NOTARY_VITE_CACHE_DIR: `node_modules/.vite-e2e-${SHARD}`,
    },
    reuseExistingServer: !process.env.CI && !PORTS_ASSIGNED,
    timeout: 60_000,
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: [MOBILE, ...SWEEPS],
    },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: MOBILE },
    { name: 'sweeps', use: { ...devices['Desktop Chrome'] }, testMatch: SWEEPS },
  ],
});
