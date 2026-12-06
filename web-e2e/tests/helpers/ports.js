/**
 * The ports of the suite: the only place that names them (scripts/guard-ports.js). The same variables as
 * web-app/src/lib/ports.ts: AUDIT_NOTARY_WEB_PORT (Vite dev server) and AUDIT_NOTARY_MOCK_PORT (web-mock).
 *
 * A sharded run (scripts/run-shards.js) sets AUDIT_NOTARY_E2E_SHARD, the 1-based index of the shard. The two ports are
 * then the base port plus the index minus one, so that no two shards use the same port.
 *
 * The base ports (basePorts): an explicit AUDIT_NOTARY_WEB_PORT or AUDIT_NOTARY_MOCK_PORT always wins for its own base.
 * In CI and in the main checkout a base that is not set is the default. In a linked Git worktree a base that is not set
 * is the default plus the offset of the worktree, derived from the path of its root, so that runs in two worktrees, and
 * a run in a worktree beside one in the main checkout, take different port pairs (README.adoc, Running).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The default port of the Vite dev server, the base of the shards' web ports. */
export const DEFAULT_WEB_PORT = 5173;

/** The default port of the mock server, the base of the shards' mock ports. */
export const DEFAULT_MOCK_PORT = 7420;

/**
 * The step of the offset of a worktree: the offset is this step times (1 + the hash of the worktree root modulo
 * WORKTREE_SLOTS), so it lies between 10 and 1000, and the shards of one worktree (at most 4 by default) stay below the
 * ports of the next offset.
 */
export const WORKTREE_OFFSET_STEP = 10;

/** The number of offsets a worktree can take. */
export const WORKTREE_SLOTS = 100;

/** The highest port there is. */
const MAX_PORT = 65535;

/**
 * Reads a port, or a shard index, from a variable.
 *
 * @param {Record<string, string | undefined>} env the environment
 * @param {string} name the variable
 * @returns {number | null} the value, or `null` when the variable is not set or empty
 */
function parsePositive(env, name) {
  const raw = (env[name] ?? '').trim();
  if (raw === '') return null;
  if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > MAX_PORT) {
    throw new Error(`Invalid ${name}: "${raw}". Expected an integer between 1 and ${MAX_PORT}.`);
  }
  return Number(raw);
}

/**
 * The 32-bit FNV-1a hash of a text, over its UTF-8 bytes.
 *
 * @param {string} text the text
 * @returns {number} an unsigned 32-bit integer
 */
function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (const byte of Buffer.from(text, 'utf8')) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/**
 * The offset of a linked worktree.
 *
 * @param {string} worktreeRoot the absolute path of the root of the worktree
 * @returns {number} WORKTREE_OFFSET_STEP times (1 + the hash of the path modulo WORKTREE_SLOTS)
 */
export function worktreeOffset(worktreeRoot) {
  return WORKTREE_OFFSET_STEP * (1 + (fnv1a(worktreeRoot) % WORKTREE_SLOTS));
}

/**
 * The root of the linked Git worktree a directory lies in. Walks up to the first `.git` entry, without a git process: in
 * a linked worktree it is a file that names the `gitdir`, in the main checkout a directory.
 *
 * @param {string} start the directory to start from
 * @returns {string | null} the root of the linked worktree, or `null` in the main checkout or outside any repository
 */
export function linkedWorktreeRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    const entry = path.join(dir, '.git');
    let stat = null;
    try {
      stat = fs.statSync(entry);
    } catch {
      stat = null;
    }
    if (stat?.isDirectory()) return null;
    if (stat?.isFile()) {
      return /^gitdir:/m.test(fs.readFileSync(entry, 'utf8')) ? dir : null;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * The two base ports of a run: the ports of shard 1.
 *
 * @param {object} options what the ports depend on
 * @param {Record<string, string | undefined>} options.env the environment
 * @param {boolean} options.ci whether the run is a CI run
 * @param {string | null} options.worktreeRoot the root of the linked worktree, `null` in the main checkout
 * @returns {{webBase: number, mockBase: number, offset: number}} the two bases and the offset added to a default base,
 *   0 when none was added
 */
export function basePorts({ env, ci, worktreeRoot }) {
  const explicitWeb = parsePositive(env, 'AUDIT_NOTARY_WEB_PORT');
  const explicitMock = parsePositive(env, 'AUDIT_NOTARY_MOCK_PORT');
  const offset =
    ci || worktreeRoot === null || (explicitWeb !== null && explicitMock !== null)
      ? 0
      : worktreeOffset(worktreeRoot);
  const webBase = explicitWeb ?? DEFAULT_WEB_PORT + offset;
  const mockBase = explicitMock ?? DEFAULT_MOCK_PORT + offset;
  for (const port of [webBase, mockBase]) {
    if (port > MAX_PORT) {
      throw new Error(`The base port ${port} is above ${MAX_PORT}.`);
    }
  }
  return { webBase, mockBase, offset };
}

/** The bases of this run. */
const BASES = basePorts({
  env: process.env,
  ci: !!process.env.CI,
  worktreeRoot: linkedWorktreeRoot(path.dirname(fileURLToPath(import.meta.url))),
});

/** The offset this run added to a default base: 0 in CI, in the main checkout and when both bases are set. */
export const WORKTREE_OFFSET = BASES.offset;

/** The 1-based index of this shard; 1 when the run is not sharded. */
export const SHARD = parsePositive(process.env, 'AUDIT_NOTARY_E2E_SHARD') ?? 1;

/**
 * The ports of a shard.
 *
 * @param {number} shard the 1-based index of the shard
 * @param {{webBase: number, mockBase: number}} [bases] the base ports, those of this run by default
 * @returns {{webPort: number, mockPort: number}} the port of the dev server and the port of the mock
 */
export function portsFor(shard, bases = BASES) {
  const webPort = bases.webBase + shard - 1;
  const mockPort = bases.mockBase + shard - 1;
  for (const port of [webPort, mockPort]) {
    if (port > MAX_PORT) {
      throw new Error(`Shard ${shard} has no port: ${port} is above ${MAX_PORT}.`);
    }
  }
  return { webPort, mockPort };
}

const PORTS = portsFor(SHARD);

/** The port of the Vite dev server of web-app. */
export const WEB_PORT = PORTS.webPort;

/** The port of the mock server. */
export const MOCK_PORT = PORTS.mockPort;

/**
 * Whether a port was assigned, a shard index set or a worktree offset derived, so a running server on the port must not
 * be reused silently.
 */
export const PORTS_ASSIGNED =
  (process.env.AUDIT_NOTARY_WEB_PORT ?? '').trim() !== '' ||
  (process.env.AUDIT_NOTARY_MOCK_PORT ?? '').trim() !== '' ||
  (process.env.AUDIT_NOTARY_E2E_SHARD ?? '').trim() !== '' ||
  WORKTREE_OFFSET > 0;

/** The address of the app. */
export const BASE_URL = `http://127.0.0.1:${WEB_PORT}`;

/** The address of the mock server itself. */
export const MOCK_URL = `http://127.0.0.1:${MOCK_PORT}`;
