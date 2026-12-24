/**
 * The output directories of a sharded run (run-shards.js) and the reports in them, which sweep-report.js merges.
 */
import fs from 'node:fs';
import path from 'node:path';

/** The report the json reporter writes into the output base of a process (playwright.config.js, sweep-report.js). */
export const REPORT_NAME = 'results.json';

/**
 * The output directory of a shard.
 *
 * @param {string} base the output base of the run
 * @param {number} index the 1-based index of the shard
 * @returns {string} the directory
 */
export function shardDirectory(base, index) {
  return path.join(base, `shard-${index}`);
}

/** The name of the output directory of a shard. */
const SHARD_DIR = /^shard-\d+$/;

/**
 * Prepares the output base of a run, so that it holds no report of an earlier run: sweep-report.js merges the report of
 * every shard directory it finds, whichever run made it, and expects one from each. Removed are the report of a
 * single-process run and the shard directories this run does not use, which an earlier run with more shards, or any
 * sharded run before a single process, left behind. The directory of every shard of this run exists afterwards, without a
 * report, so a shard that dies before it writes, or is never started, counts as a shard without a report and the result
 * cannot say `passed` on the reports of the others alone.
 *
 * @param {string} base the output base of the run
 * @param {number} total the shard count of the run; with 1 the run is one process without a shard directory
 */
export function prepareOutput(base, total) {
  const count = total === 1 ? 0 : total;
  const used = Array.from({ length: count }, (_, i) => shardDirectory(base, i + 1));
  fs.rmSync(path.join(base, REPORT_NAME), { force: true });
  if (fs.existsSync(base)) {
    fs.readdirSync(base, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && SHARD_DIR.test(entry.name))
      .map((entry) => path.join(base, entry.name))
      .filter((directory) => !used.includes(directory))
      .forEach((directory) => fs.rmSync(directory, { recursive: true, force: true }));
  }
  for (const directory of used) {
    fs.mkdirSync(directory, { recursive: true });
    fs.rmSync(path.join(directory, REPORT_NAME), { force: true });
  }
}
