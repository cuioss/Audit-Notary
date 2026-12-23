#!/usr/bin/env node
/**
 * Runs the end-to-end suite as N shard processes of `playwright test --shard=i/N` (README.adoc, Running).
 *
 * Each shard has its own port pair (tests/helpers/ports.js, AUDIT_NOTARY_E2E_SHARD), its own web-mock and Vite dev
 * server, its own output directory (<base>/shard-<i>) and one worker. The arguments of this script (for example
 * `--project=sweeps`) are passed to every shard.
 *
 * - AUDIT_NOTARY_E2E_SHARDS: the shard count; empty means min(4, max(1, floor(logical CPUs / 2))). With 1 the suite
 *   runs as one process with the ports and the output directory of an unsharded run.
 * - AUDIT_NOTARY_E2E_MAX_FAILURES: read by playwright.config.js, the failure limit of each shard. When one shard stops
 *   at its limit, the others are interrupted, so a red run ends early.
 * - PLAYWRIGHT_OUTPUT_DIR: the output base, `target` by default.
 * - AUDIT_NOTARY_E2E_JSON: `1` leaves the reporters to playwright.config.js, which then adds the json reporter
 *   (results.json per shard, read by scripts/sweep-report.js) next to `list` and `html`; otherwise every process
 *   runs with `--reporter=list`, which replaces the reporters of the configuration.
 *
 * Shard 1 starts alone and the others follow once its global setup has written its ready marker, so the build of
 * web-mock and the first preparation of the dev server run once. Every output line carries the prefix `[i/N]`; the
 * script ends with one summary line per shard and exits non-zero when any shard failed or was interrupted.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { SHARD_CEILING, checkShardCount, portsFor } from '../tests/helpers/ports.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLAYWRIGHT_CLI = createRequire(import.meta.url).resolve('@playwright/test/cli');
const STOP_MOCK = path.resolve(ROOT, '..', 'web-mock', 'stop.sh');

/** The report the json reporter writes into the output base of a shard (playwright.config.js, sweep-report.js). */
const REPORT_NAME = 'results.json';

/** How long the other shards wait for the ready marker of shard 1. */
const READY_TIMEOUT_MS = 10 * 60 * 1000;
const READY_POLL_MS = 500;

/** The line Playwright prints when a run stops at its `maxFailures` limit. */
const STOPPED_AT_LIMIT = /Testing stopped early after \d+ maximum allowed failures/;

/**
 * The reporter argument of every process: none with AUDIT_NOTARY_E2E_JSON=1, so the reporters of
 * playwright.config.js (json included) apply; `--reporter=list` otherwise.
 */
const REPORTER_ARGS = process.env.AUDIT_NOTARY_E2E_JSON === '1' ? [] : ['--reporter=list'];

/** The counts of Playwright's final summary, for example `  12 passed (3.4m)`. */
const SUMMARY_COUNT = /^\s*(\d+) (passed|failed|flaky|skipped|did not run|interrupted)\b/;

/**
 * The shard count: the environment variable, or the default derived from the machine. A count above what the
 * worktree offset of this run allows is refused (checkShardCount of tests/helpers/ports.js).
 *
 * @returns {number} a positive integer
 */
function shardCount() {
  const raw = (process.env.AUDIT_NOTARY_E2E_SHARDS ?? '').trim();
  if (raw === '') {
    return Math.min(SHARD_CEILING, Math.max(1, Math.floor(os.availableParallelism() / 2)));
  }
  if (!/^\d+$/.test(raw) || Number(raw) < 1) {
    throw new Error(`Invalid AUDIT_NOTARY_E2E_SHARDS: "${raw}". Expected a positive integer.`);
  }
  const count = Number(raw);
  checkShardCount(count);
  return count;
}

/**
 * Formats the counts of a summary.
 *
 * @param {Record<string, number>} counts the count per outcome
 * @returns {string} for example `12 passed, 1 failed`, or `no summary` when there is none
 */
function formatCounts(counts) {
  const text = Object.entries(counts)
    .map(([name, count]) => `${count} ${name}`)
    .join(', ');
  return text || 'no summary';
}

/**
 * Formats a duration.
 *
 * @param {number} millis the duration in milliseconds
 * @returns {string} for example `4m 12s`
 */
function formatDuration(millis) {
  const seconds = Math.round(millis / 1000);
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

/**
 * Runs the suite as one process, as before the shards: the output goes straight through.
 *
 * @param {string[]} args the arguments passed to `playwright test`
 */
function runSingle(args) {
  const child = spawn(process.execPath, [PLAYWRIGHT_CLI, 'test', ...REPORTER_ARGS, ...args], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => child.kill('SIGINT'));
  }
  child.on('exit', (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0);
  });
}

/**
 * One shard process and what its output said.
 */
class Shard {
  /**
   * @param {number} index the 1-based index
   * @param {number} total the shard count
   * @param {string} base the output base of the run
   */
  constructor(index, total, base) {
    this.index = index;
    this.total = total;
    this.prefix = `[${index}/${total}]`;
    this.outputDir = path.join(base, `shard-${index}`);
    this.readyMarker = path.join(this.outputDir, '.ready');
    this.counts = {};
    this.stoppedAtLimit = false;
    this.interrupted = false;
    this.started = false;
    this.exitCode = null;
    this.durationMs = 0;
    this.child = null;
    this.exited = null;
  }

  /**
   * Starts the shard.
   *
   * @param {string[]} args the arguments passed to `playwright test`
   * @param {(shard: Shard) => void} onStoppedAtLimit called once when the shard stopped at its failure limit
   */
  start(args, onStoppedAtLimit) {
    fs.rmSync(this.readyMarker, { force: true });
    const startedAt = Date.now();
    this.started = true;
    this.child = spawn(
      process.execPath,
      [PLAYWRIGHT_CLI, 'test', ...REPORTER_ARGS, `--shard=${this.index}/${this.total}`, ...args],
      {
        cwd: ROOT,
        env: {
          ...process.env,
          AUDIT_NOTARY_E2E_SHARD: String(this.index),
          PLAYWRIGHT_OUTPUT_DIR: this.outputDir,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    this.pipe(this.child.stdout, process.stdout);
    this.pipe(this.child.stderr, process.stderr);
    this.exited = new Promise((resolve) => {
      this.child.on('exit', (code, signal) => {
        this.durationMs = Date.now() - startedAt;
        this.exitCode = code ?? (signal ? 1 : 0);
        if (this.interrupted) this.stopMock();
        if (this.stoppedAtLimit && this.exitCode !== 0) onStoppedAtLimit(this);
        resolve();
      });
    });
  }

  /**
   * Stops the shard's own mock after an interrupt: an interrupted Playwright process does not reach the global
   * teardown that stops it. web-mock/stop.sh stops only the mock of this shard's port, and only a web mock; when the
   * teardown did run, it says the mock is not running.
   */
  stopMock() {
    const result = spawnSync(STOP_MOCK, ['-p', String(portsFor(this.index).mockPort)], {
      encoding: 'utf8',
    });
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}${result.error?.message ?? ''}`;
    for (const line of output.split('\n').filter((text) => text !== '')) {
      process.stdout.write(`${this.prefix} ${line}\n`);
    }
  }

  /**
   * Forwards a stream of the shard line by line with the shard's prefix and reads what the line says.
   *
   * @param {import('node:stream').Readable} stream the output of the shard
   * @param {import('node:stream').Writable} target where the lines go
   */
  pipe(stream, target) {
    readline.createInterface({ input: stream, crlfDelay: Infinity }).on('line', (line) => {
      target.write(`${this.prefix} ${line}\n`);
      if (STOPPED_AT_LIMIT.test(line)) this.stoppedAtLimit = true;
      const count = SUMMARY_COUNT.exec(line);
      if (count) this.counts[count[2]] = Number(count[1]);
    });
  }

  /** Interrupts the shard; its mock is stopped once it has ended (stopMock). */
  interrupt() {
    if (this.child && this.exitCode === null) {
      this.interrupted = true;
      this.child.kill('SIGINT');
    }
  }

  /**
   * Whether the shard's ready marker exists or the shard has ended.
   *
   * @returns {boolean} `true` once the others may start
   */
  readyOrEnded() {
    return this.exitCode !== null || fs.existsSync(this.readyMarker);
  }

  /** @returns {string} the summary line of the shard */
  summary() {
    if (!this.started) return `${this.prefix} not started`;
    const state = this.interrupted ? 'interrupted' : `exit ${this.exitCode}`;
    const limit = this.stoppedAtLimit ? ', stopped at the failure limit' : '';
    return `${this.prefix} ${state}${limit}: ${formatCounts(this.counts)} in ${formatDuration(this.durationMs)}`;
  }
}

/**
 * Waits until shard 1 is ready or has ended, at most READY_TIMEOUT_MS.
 *
 * @param {Shard} shard the first shard
 * @returns {Promise<boolean>} `false` when the wait timed out
 */
async function waitUntilReady(shard) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (!shard.readyOrEnded()) {
    if (Date.now() > deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, READY_POLL_MS));
  }
  return true;
}

/**
 * Runs the suite as `total` shards.
 *
 * @param {number} total the shard count
 * @param {string[]} args the arguments passed to every shard
 */
async function runSharded(total, args) {
  const startedAt = Date.now();
  const base = path.resolve(ROOT, process.env.PLAYWRIGHT_OUTPUT_DIR ?? 'target');
  const shards = Array.from({ length: total }, (_, i) => new Shard(i + 1, total, base));
  // The output base of every shard exists before one starts, without the report of an earlier run: sweep-report.js
  // expects a report from every shard directory, so a shard that dies before it writes, or is never started, counts as
  // a shard without a report and the result cannot say `passed` on the reports of the others alone.
  for (const shard of shards) {
    fs.mkdirSync(shard.outputDir, { recursive: true });
    fs.rmSync(path.join(shard.outputDir, REPORT_NAME), { force: true });
  }
  let stopping = false;
  const stopOthers = (origin) => {
    if (stopping) return;
    stopping = true;
    console.info(`${origin.prefix} stopped at its failure limit; interrupting the other shards`);
    shards.filter((shard) => shard !== origin).forEach((shard) => shard.interrupt());
  };
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      stopping = true;
      shards.forEach((shard) => shard.interrupt());
    });
  }

  console.info(`run-shards: ${total} shards, arguments: ${args.join(' ') || '(none)'}`);
  shards[0].start(args, stopOthers);
  if (!(await waitUntilReady(shards[0]))) {
    console.warn(
      `run-shards: no ready marker from shard 1 after ${formatDuration(READY_TIMEOUT_MS)}`,
    );
  }
  for (const shard of shards.slice(1)) {
    if (!stopping) shard.start(args, stopOthers);
  }
  await Promise.all(shards.filter((shard) => shard.started).map((shard) => shard.exited));

  const totals = {};
  for (const shard of shards) {
    console.info(shard.summary());
    for (const [name, count] of Object.entries(shard.counts))
      totals[name] = (totals[name] ?? 0) + count;
  }
  console.info(
    `run-shards: total ${formatCounts(totals)}; wall time ${formatDuration(Date.now() - startedAt)}`,
  );
  const failed = shards.some(
    (shard) => !shard.started || shard.interrupted || shard.exitCode !== 0,
  );
  process.exitCode = failed ? 1 : 0;
}

const total = shardCount();
const args = process.argv.slice(2);
if (total === 1) {
  runSingle(args);
} else {
  await runSharded(total, args);
}
