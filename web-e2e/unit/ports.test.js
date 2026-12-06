/**
 * The derivation of the ports of a run (tests/helpers/ports.js, README.adoc, Ports): an explicit base wins, CI and the
 * main checkout keep the defaults, and two linked worktrees take port pairs whose shards do not overlap.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
  DEFAULT_MOCK_PORT,
  DEFAULT_WEB_PORT,
  basePorts,
  linkedWorktreeRoot,
  portsFor,
  worktreeOffset,
} from '../tests/helpers/ports.js';

const WORKTREE_A = '/home/dev/Audit-Notary/.plan/local/worktrees/plan-a';
const WORKTREE_B = '/home/dev/Audit-Notary/.plan/local/worktrees/plan-b';

/** The default shard ceiling of scripts/run-shards.js. */
const SHARDS = [1, 2, 3, 4];

/**
 * @param {{webBase: number, mockBase: number}} bases the base ports
 * @returns {number[]} every port the shards 1 to 4 of the bases take
 */
function portsOfShards(bases) {
  return SHARDS.flatMap((shard) => Object.values(portsFor(shard, bases)));
}

describe('basePorts', () => {
  test('an explicit base wins over any offset, for its own base only', () => {
    const web = DEFAULT_WEB_PORT + 3;
    const mock = DEFAULT_MOCK_PORT + 3;

    const onlyWeb = basePorts({
      env: { AUDIT_NOTARY_WEB_PORT: String(web) },
      ci: false,
      worktreeRoot: WORKTREE_A,
    });
    const both = basePorts({
      env: { AUDIT_NOTARY_WEB_PORT: String(web), AUDIT_NOTARY_MOCK_PORT: String(mock) },
      ci: false,
      worktreeRoot: WORKTREE_A,
    });

    assert.equal(onlyWeb.webBase, web);
    assert.equal(onlyWeb.mockBase, DEFAULT_MOCK_PORT + worktreeOffset(WORKTREE_A));
    assert.deepEqual(both, { webBase: web, mockBase: mock, offset: 0 });
  });

  test('CI and the main checkout keep the default bases', () => {
    const repository = fs.mkdtempSync(path.join(os.tmpdir(), 'ports-main-'));
    fs.mkdirSync(path.join(repository, '.git'));
    fs.mkdirSync(path.join(repository, 'web-e2e'));
    const defaults = { webBase: DEFAULT_WEB_PORT, mockBase: DEFAULT_MOCK_PORT, offset: 0 };

    try {
      const mainRoot = linkedWorktreeRoot(path.join(repository, 'web-e2e'));

      assert.equal(mainRoot, null);
      assert.deepEqual(basePorts({ env: {}, ci: false, worktreeRoot: mainRoot }), defaults);
      assert.deepEqual(basePorts({ env: {}, ci: true, worktreeRoot: WORKTREE_A }), defaults);
    } finally {
      fs.rmSync(repository, { recursive: true, force: true });
    }
  });

  test('two worktrees take different bases whose shards do not overlap, and a port above 65535 is refused', () => {
    const worktree = fs.mkdtempSync(path.join(os.tmpdir(), 'ports-worktree-'));
    fs.writeFileSync(path.join(worktree, '.git'), 'gitdir: /somewhere/.git/worktrees/plan-a\n');
    fs.mkdirSync(path.join(worktree, 'web-e2e'));

    try {
      assert.equal(linkedWorktreeRoot(path.join(worktree, 'web-e2e')), worktree);

      const a = basePorts({ env: {}, ci: false, worktreeRoot: WORKTREE_A });
      const b = basePorts({ env: {}, ci: false, worktreeRoot: WORKTREE_B });

      assert.notEqual(a.webBase, b.webBase);
      assert.notEqual(a.mockBase, b.mockBase);
      assert.ok(a.offset > 0 && b.offset > 0);
      const portsOfB = new Set(portsOfShards(b));
      assert.deepEqual(
        portsOfShards(a).filter((port) => portsOfB.has(port)),
        [],
      );
      // Neither worktree reaches the pair of the main checkout either.
      const portsOfMain = new Set(
        portsOfShards({ webBase: DEFAULT_WEB_PORT, mockBase: DEFAULT_MOCK_PORT }),
      );
      assert.deepEqual(
        [...portsOfShards(a), ...portsOfShards(b)].filter((port) => portsOfMain.has(port)),
        [],
      );

      const highest = basePorts({
        env: { AUDIT_NOTARY_WEB_PORT: '65535', AUDIT_NOTARY_MOCK_PORT: String(DEFAULT_MOCK_PORT) },
        ci: false,
        worktreeRoot: WORKTREE_A,
      });
      assert.throws(() => portsFor(2, highest), /65536/);
    } finally {
      fs.rmSync(worktree, { recursive: true, force: true });
    }
  });
});
