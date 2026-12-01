/**
 * The ports of the suite: the only place that names them (scripts/guard-ports.js). The same variables as
 * web-app/src/lib/ports.ts: AUDIT_NOTARY_WEB_PORT (Vite dev server) and AUDIT_NOTARY_MOCK_PORT (web-mock).
 *
 * A sharded run (scripts/run-shards.js) sets AUDIT_NOTARY_E2E_SHARD, the 1-based index of the shard. The two ports are
 * then the base port (the variable, or the default) plus the index minus one, so that no two shards use the same port.
 */

/** The default port of the Vite dev server, the base of the shards' web ports. */
export const DEFAULT_WEB_PORT = 5173;

/** The default port of the mock server, the base of the shards' mock ports. */
export const DEFAULT_MOCK_PORT = 7420;

function parsePositive(name, defaultValue) {
  const raw = (process.env[name] ?? '').trim();
  if (raw === '') return defaultValue;
  if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 65535) {
    throw new Error(`Invalid ${name}: "${raw}". Expected an integer between 1 and 65535.`);
  }
  return Number(raw);
}

/** The base port of the Vite dev server: the port of shard 1. */
const WEB_BASE_PORT = parsePositive('AUDIT_NOTARY_WEB_PORT', DEFAULT_WEB_PORT);

/** The base port of the mock server: the port of shard 1. */
const MOCK_BASE_PORT = parsePositive('AUDIT_NOTARY_MOCK_PORT', DEFAULT_MOCK_PORT);

/** The 1-based index of this shard; 1 when the run is not sharded. */
export const SHARD = parsePositive('AUDIT_NOTARY_E2E_SHARD', 1);

/**
 * The ports of a shard.
 *
 * @param {number} shard the 1-based index of the shard
 * @returns {{webPort: number, mockPort: number}} the port of the dev server and the port of the mock
 */
export function portsFor(shard) {
  const webPort = WEB_BASE_PORT + shard - 1;
  const mockPort = MOCK_BASE_PORT + shard - 1;
  if (webPort > 65535 || mockPort > 65535) {
    throw new Error(`Shard ${shard} has no port: ${webPort} or ${mockPort} is above 65535.`);
  }
  return { webPort, mockPort };
}

const PORTS = portsFor(SHARD);

/** The port of the Vite dev server of web-app. */
export const WEB_PORT = PORTS.webPort;

/** The port of the mock server. */
export const MOCK_PORT = PORTS.mockPort;

/**
 * Whether a port was assigned, or a shard index set, so a running server on the port must not be reused silently.
 */
export const PORTS_ASSIGNED =
  (process.env.AUDIT_NOTARY_WEB_PORT ?? '').trim() !== '' ||
  (process.env.AUDIT_NOTARY_MOCK_PORT ?? '').trim() !== '' ||
  (process.env.AUDIT_NOTARY_E2E_SHARD ?? '').trim() !== '';

/** The address of the app. */
export const BASE_URL = `http://127.0.0.1:${WEB_PORT}`;

/** The address of the mock server itself. */
export const MOCK_URL = `http://127.0.0.1:${MOCK_PORT}`;
