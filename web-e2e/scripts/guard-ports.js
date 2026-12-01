#!/usr/bin/env node
/**
 * Fails when a port literal of the suite appears outside tests/helpers/ports.js, so a port is changed in one
 * place only. Every script of scripts/ is checked as well, the shard runner included; the two base ports come from
 * ports.js, so this guard names no port itself.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_MOCK_PORT, DEFAULT_WEB_PORT } from '../tests/helpers/ports.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED = new Set([path.join('tests', 'helpers', 'ports.js')]);
// eslint-disable-next-line security/detect-non-literal-regexp -- built from the two numeric constants of ports.js
const PORT = new RegExp(`\\b(${DEFAULT_WEB_PORT}|${DEFAULT_MOCK_PORT})\\b`);

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (['node_modules', 'target', 'test-results', 'playwright-report'].includes(entry.name))
      return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? files(full) : entry.name.endsWith('.js') ? [full] : [];
  });
}

const offenders = files(ROOT)
  .map((file) => path.relative(ROOT, file))
  .filter(
    (file) => !ALLOWED.has(file) && PORT.test(fs.readFileSync(path.join(ROOT, file), 'utf8')),
  );

if (offenders.length > 0) {
  console.error(
    `guard-ports: port literal outside tests/helpers/ports.js in ${offenders.join(', ')}`,
  );
  process.exit(1);
}
console.info('guard-ports: ports are named in tests/helpers/ports.js only');
