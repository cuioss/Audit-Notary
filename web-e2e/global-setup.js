import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { BASE_URL, MOCK_PORT, MOCK_URL, PORTS_ASSIGNED, WEB_PORT } from './tests/helpers/ports.js';

/**
 * Starts this run's own test server through its own script (test-server/start.sh, scenario workshop, timing ordered,
 * on the mock port of the shard) unless one already answers on the port, warms the Vite dev server up, writes the ready
 * marker that scripts/run-shards.js waits for, and stops the test server again after the suite (test-server/stop.sh,
 * the same port). The test server is the application of audit-notary with a test login and the scripted answers of
 * web-mock; it checks the Origin of a request against the address of the dev server, so it is told the web port.
 */
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const TEST_SERVER = path.resolve(ROOT, '..', 'test-server');

/**
 * Writes `<output base>/.ready`: the warm-up is done, so the shard runner may start the other shards. The output base
 * is PLAYWRIGHT_OUTPUT_DIR, as in playwright.config.js.
 */
function writeReadyMarker() {
  const base = path.resolve(ROOT, process.env.PLAYWRIGHT_OUTPUT_DIR ?? 'target');
  fs.mkdirSync(base, { recursive: true });
  fs.writeFileSync(path.join(base, '.ready'), `${new Date().toISOString()}\n`);
}

/**
 * The header every answer of a control route of the test server carries (TestServerRoutes.MARK). Its value is the
 * origin the server was started for: the application refuses a state-changing request of another origin.
 */
const TEST_SERVER_MARK = 'x-audit-notary-test-server';

/**
 * Whether a server answers on the mock port, and whether it is the test server. The control routes alone do not tell,
 * because the standalone mock of web-mock answers them too; the mark does, whatever scenario the server is in.
 */
async function serverOnTheMockPort() {
  try {
    const response = await fetch(`${MOCK_URL}/mock/state`);
    return { answers: response.ok, origin: response.headers.get(TEST_SERVER_MARK) };
  } catch {
    return { answers: false, origin: null };
  }
}

/**
 * Loads the two entrances of the app once, in a browser, and waits until each has drawn itself: the page of the local
 * login (outside the shell) and the shell at the start address (through the login of the mock). The dev server of Vite
 * transforms a module on its first request, and the first page asks for about 700 of them, so a cold start answers the
 * first page of the first test late. The first test of a run would then wait for its redirect to `/login` longer than
 * its timeout, on a busy machine more often than on an idle one. Waiting here, for the real pages and not for a
 * duration, takes that cost out of every test; the tests themselves keep their own short timeouts.
 *
 * A failure, the launch of the browser included, is a warning and not an error: the suite then runs as before, and the
 * tests say what is wrong.
 *
 * @param config the resolved configuration of the run; its first project says how the browser is launched
 */
async function warmUpApp(config) {
  let browser;
  try {
    browser = await chromium.launch(config.projects[0]?.use?.launchOptions ?? {});
    const page = await browser.newPage({ baseURL: BASE_URL });
    // The page that shows itself decides: the login page, or the shell when the profile signs in without a form.
    const drawn = page.getByTestId('login-view').or(page.getByTestId('view-title'));
    await page.goto('/login');
    await drawn.waitFor({ timeout: WARM_UP_TIMEOUT });
    await page.goto(`/api/v1/auth/login?return=${encodeURIComponent('/')}`);
    await drawn.waitFor({ timeout: WARM_UP_TIMEOUT });
  } catch (error) {
    console.warn(`web-e2e: the warm-up of the app failed (${error.message.split('\n')[0]})`);
  } finally {
    // A failure to close is as little fatal as a failure to launch: the browser is only there for the warm-up.
    await browser?.close().catch(() => {});
  }
}

/** How long the warm-up waits for a page to draw itself: far above a cold start, far below the run's own limit. */
const WARM_UP_TIMEOUT = 120_000;

export default async function globalSetup(config) {
  const server = await serverOnTheMockPort();
  if (server.answers) {
    if (PORTS_ASSIGNED || process.env.CI) {
      throw new Error(`a server already answers on the assigned mock port ${MOCK_PORT}`);
    }
    if (server.origin === null) {
      throw new Error(
        `the server on ${MOCK_URL} is not the test server (test-server/start.sh); stop it, the suite runs against the application`,
      );
    }
    if (server.origin !== BASE_URL) {
      throw new Error(
        `the test server on ${MOCK_URL} was started for ${server.origin} and this run uses ${BASE_URL}; stop it (test-server/stop.sh -p ${MOCK_PORT}) and let the suite start its own`,
      );
    }
    console.info(`web-e2e: reusing the test server on ${MOCK_URL}`);
    await warmUpApp(config);
    writeReadyMarker();
    return () => {};
  }
  // The launcher answers with success also when a server of this port got ready between the look above and its own:
  // its words say so (ALREADY_RUNNING in test-server/start.sh), and such a server is not this run's to stop.
  const said = execFileSync(
    path.join(TEST_SERVER, 'start.sh'),
    ['-s', 'workshop', '-p', String(MOCK_PORT), '-t', 'ordered'],
    {
      stdio: ['ignore', 'pipe', 'inherit'],
      encoding: 'utf8',
      env: { ...process.env, AUDIT_NOTARY_WEB_PORT: String(WEB_PORT) },
    },
  );
  process.stdout.write(said);
  const launched = !said.includes('test-server is already running');
  const stop = () => {
    execFileSync(path.join(TEST_SERVER, 'stop.sh'), ['-p', String(MOCK_PORT)], {
      stdio: 'inherit',
    });
  };
  // The rule of the look above holds here too: a run with assigned ports and CI reuse no server. It is not stopped, this
  // run did not launch it.
  if (!launched && (PORTS_ASSIGNED || process.env.CI)) {
    throw new Error(`a server already answers on the assigned mock port ${MOCK_PORT}`);
  }
  const started = await serverOnTheMockPort();
  if (started.origin !== BASE_URL) {
    if (launched) stop();
    throw new Error(
      `the test server on ${MOCK_URL} answers for ${started.origin ?? 'no origin'} and this run uses ${BASE_URL}; stop it (test-server/stop.sh -p ${MOCK_PORT}) and let the suite start its own`,
    );
  }
  await warmUpApp(config);
  writeReadyMarker();
  return launched ? stop : () => {};
}
