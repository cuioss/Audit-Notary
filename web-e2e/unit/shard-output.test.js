/**
 * The output base a run starts with (scripts/shard-output.js): sweep-report.js merges the report of every shard
 * directory it finds, so none of an earlier run may be left there.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { REPORT_NAME, prepareOutput, shardDirectory } from '../scripts/shard-output.js';

describe('prepareOutput', () => {
  let base;

  beforeEach(() => {
    base = fs.mkdtempSync(path.join(os.tmpdir(), 'shard-output-'));
  });

  afterEach(() => {
    fs.rmSync(base, { recursive: true, force: true });
  });

  /**
   * Leaves the reports of an earlier run in the output base.
   *
   * @param {number} shards the shard count of the earlier run
   */
  function earlierRun(shards) {
    for (let index = 1; index <= shards; index += 1) {
      fs.mkdirSync(shardDirectory(base, index), { recursive: true });
      fs.writeFileSync(path.join(shardDirectory(base, index), REPORT_NAME), '{}');
    }
  }

  /** @returns {string[]} the entries of the output base, sorted */
  function entries() {
    return fs.readdirSync(base).sort((a, b) => a.localeCompare(b));
  }

  test('a run with fewer shards leaves no shard directory of the earlier run', () => {
    earlierRun(4);
    prepareOutput(base, 2);
    assert.deepEqual(entries(), ['shard-1', 'shard-2']);
  });

  test('the shards of the run start without the report of the earlier run', () => {
    earlierRun(2);
    prepareOutput(base, 2);
    assert.deepEqual(fs.readdirSync(shardDirectory(base, 1)), []);
    assert.deepEqual(fs.readdirSync(shardDirectory(base, 2)), []);
  });

  test('a run as one process leaves no shard directory and no report of its own kind', () => {
    earlierRun(2);
    fs.writeFileSync(path.join(base, REPORT_NAME), '{}');
    prepareOutput(base, 1);
    assert.deepEqual(entries(), []);
  });

  test('what is no shard directory stays', () => {
    fs.mkdirSync(path.join(base, 'shard-notes'));
    fs.mkdirSync(path.join(base, 'test-results'));
    prepareOutput(base, 2);
    assert.deepEqual(entries(), ['shard-1', 'shard-2', 'shard-notes', 'test-results']);
  });

  test('an output base that does not exist yet is made for the shards', () => {
    const fresh = path.join(base, 'fresh');
    prepareOutput(fresh, 2);
    assert.deepEqual(fs.readdirSync(fresh).sort(), ['shard-1', 'shard-2']);
    prepareOutput(path.join(base, 'none'), 1);
    assert.equal(fs.existsSync(path.join(base, 'none')), false);
  });
});
