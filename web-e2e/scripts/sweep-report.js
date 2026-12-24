#!/usr/bin/env node
/**
 * Merges the JSON reports of an end-to-end run into one machine-readable result, target/sweep-result.json
 * (README.adoc, The sweep result). The reports exist when the run had AUDIT_NOTARY_E2E_JSON=1 (playwright.config.js):
 * one target/shard-<i>/results.json per shard of a sharded run, target/results.json for a single-process run.
 *
 * The result, schema 1:
 *
 * - status: `passed`, `failed` (a test failed, a shard wrote no report, or the run reported an error outside a test)
 *   or `infrastructure_error` (no report could be read at all);
 * - commit and run_id: GITHUB_SHA and GITHUB_RUN_ID, null outside GitHub Actions;
 * - target: the `--target=<name>` argument (`default` or `sweeps`), null without it;
 * - shards: the number of shard reports expected (1 for a single-process run);
 * - wall_seconds: from the first start to the last end the reports name, null when unknown;
 * - counts: total, passed, failed, flaky (passed on a retry), skipped;
 * - failures[]: project, file, line, title, error (the first 20 lines of the message), duration_ms and attachments
 *   (the screenshot and trace files, relative to target).
 *
 * The file name sweep-result.json and the artifact that carries it (.github/workflows/e2e-sweeps.yml) are read by
 * the project skills e2e-sweep-findings, release and land-spec. Under GitHub Actions the script also appends the
 * failing tests to the job summary and prints one warning annotation per failing test, at most 50.
 *
 * It exits 0 whenever it wrote a result, a failed one included, and 1 when it could read no report (the result then
 * says infrastructure_error, when it can be written). The reports are those of the last run:
 * run-shards.js removes what an earlier run with more shards left behind (shard-output.js).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET_DIR = path.join(ROOT, 'target');
/** The testDir of playwright.config.js: the file of a test is relative to it, as in the JSON report. */
const TESTS_DIR = path.join(ROOT, 'tests');
const RESULT_FILE = path.join(TARGET_DIR, 'sweep-result.json');
const REPORT_NAME = 'results.json';
const SHARD_DIR = /^shard-(\d+)$/;

/** The version of the result's fields. */
const SCHEMA = 1;

/** How many lines of an error message a failure keeps. */
const ERROR_LINES = 20;

/** The most warning annotations one run prints. */
const ANNOTATION_CAP = 50;

/** The colour codes Playwright writes into its error messages. */
// eslint-disable-next-line no-control-regex -- matches the escape character of ANSI colour codes
const ANSI = /\u001b\[[0-9;]*m/g;

/**
 * The value of the `--target=<name>` argument.
 *
 * @param {string[]} args the arguments of the script
 * @returns {string | null} the target, or null without the argument
 */
function targetArgument(args) {
  const arg = args.find((value) => value.startsWith('--target='));
  const target = arg?.slice('--target='.length).trim();
  return target ? target : null;
}

/**
 * The reports of the run: one per shard directory, or the report of a single-process run.
 *
 * @returns {{ label: string, file: string }[]} the expected report files, in shard order; a file may be missing
 */
function expectedReports() {
  if (!fs.existsSync(TARGET_DIR)) return [];
  const shards = fs
    .readdirSync(TARGET_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && SHARD_DIR.test(entry.name))
    .map((entry) => Number(SHARD_DIR.exec(entry.name)[1]))
    .sort((a, b) => a - b)
    .map((index) => ({
      label: `shard-${index}`,
      file: path.join(TARGET_DIR, `shard-${index}`, REPORT_NAME),
    }));
  if (shards.length > 0) return shards;
  return [{ label: 'single process', file: path.join(TARGET_DIR, REPORT_NAME) }];
}

/**
 * Reads a report.
 *
 * @param {string} file the report file
 * @returns {object | null} the parsed report, or null when it is missing or unreadable
 */
function readReport(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * The first lines of an error message, without colour codes.
 *
 * @param {string} message the message
 * @returns {string} at most ERROR_LINES lines
 */
function firstLines(message) {
  return message.replace(ANSI, '').split('\n').slice(0, ERROR_LINES).join('\n').trimEnd();
}

/**
 * The message of a test result.
 *
 * @param {object | undefined} result a result of the JSON report
 * @returns {string} the message, empty when there is none
 */
function messageOf(result) {
  return result?.error?.message ?? result?.errors?.[0]?.message ?? '';
}

/**
 * The screenshot and trace files of a test, relative to target and with forward slashes.
 *
 * @param {object[]} results the results of the test
 * @returns {string[]} the relative paths
 */
function attachmentsOf(results) {
  return results
    .flatMap((result) => result.attachments ?? [])
    .filter(
      (attachment) =>
        attachment.path &&
        (attachment.name === 'screenshot' ||
          attachment.name === 'trace' ||
          (attachment.contentType ?? '').startsWith('image/')),
    )
    .map((attachment) => path.relative(TARGET_DIR, attachment.path).split(path.sep).join('/'));
}

/**
 * Visits every test of a suite and its child suites.
 *
 * @param {object} suite a suite of the JSON report
 * @param {string[]} titles the titles of the enclosing `describe` blocks
 * @param {(spec: object, test: object, titles: string[]) => void} visit called once per test
 */
function forEachTest(suite, titles, visit) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) visit(spec, test, titles);
  }
  for (const child of suite.suites ?? []) forEachTest(child, [...titles, child.title], visit);
}

/**
 * Merges the reports into the result.
 *
 * @param {{ label: string, file: string, report: object | null }[]} reports the expected reports, read
 * @param {string | null} target the target of the run
 * @returns {object} the result
 */
function merge(reports, target) {
  const counts = { total: 0, passed: 0, failed: 0, flaky: 0, skipped: 0 };
  const failures = [];
  let firstStart = Infinity;
  let lastEnd = -Infinity;

  for (const { label, report } of reports) {
    if (!report) {
      failures.push({
        project: null,
        file: null,
        line: null,
        title: `${label}: no Playwright report`,
        error: 'The shard wrote no readable results.json, so its tests have no result.',
        duration_ms: null,
        attachments: [],
      });
      continue;
    }
    const start = Date.parse(report.stats?.startTime ?? '');
    const duration = report.stats?.duration;
    if (Number.isFinite(start) && Number.isFinite(duration)) {
      firstStart = Math.min(firstStart, start);
      lastEnd = Math.max(lastEnd, start + duration);
    }
    for (const error of report.errors ?? []) {
      failures.push({
        project: null,
        file: error.location?.file ? path.relative(TESTS_DIR, error.location.file) : null,
        line: error.location?.line ?? null,
        title: `${label}: error outside a test`,
        error: firstLines(error.message ?? ''),
        duration_ms: null,
        attachments: [],
      });
    }
    // The root suites are the spec files; their titles are the file names, not part of the test title.
    for (const fileSuite of report.suites ?? []) {
      forEachTest(fileSuite, [], (spec, test, titles) => {
        counts.total += 1;
        if (test.status === 'expected') counts.passed += 1;
        else if (test.status === 'flaky') counts.flaky += 1;
        else if (test.status === 'skipped') counts.skipped += 1;
        else {
          counts.failed += 1;
          const results = test.results ?? [];
          const last = results.at(-1);
          failures.push({
            project: test.projectName ?? null,
            file: spec.file ?? fileSuite.file ?? null,
            line: spec.line ?? null,
            title: [...titles, spec.title].join(' › '),
            error: firstLines(messageOf(last)),
            duration_ms: last?.duration ?? null,
            attachments: attachmentsOf(results),
          });
        }
      });
    }
  }

  const read = reports.filter(({ report }) => report).length;
  let status = 'passed';
  if (read === 0) status = 'infrastructure_error';
  else if (failures.length > 0) status = 'failed';
  return {
    schema: SCHEMA,
    status,
    commit: process.env.GITHUB_SHA ?? null,
    run_id: process.env.GITHUB_RUN_ID ?? null,
    target,
    shards: reports.length,
    wall_seconds: Number.isFinite(firstStart) ? Math.round((lastEnd - firstStart) / 1000) : null,
    counts,
    failures,
  };
}

/**
 * Escapes the value of a workflow command property (https://github.com/actions/toolkit/blob/main/packages/core/src/command.ts).
 *
 * @param {string} value the value
 * @returns {string} the escaped value
 */
function escapeProperty(value) {
  return value
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A')
    .replace(/:/g, '%3A')
    .replace(/,/g, '%2C');
}

/**
 * Escapes the message of a workflow command (same source as escapeProperty).
 *
 * @param {string} value the message
 * @returns {string} the escaped message
 */
function escapeData(value) {
  return value.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

/**
 * Escapes a value for a cell of a Markdown table.
 *
 * @param {unknown} value the value
 * @returns {string} one line, with `|` escaped
 */
function cell(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Prints one warning annotation per failing test, at most ANNOTATION_CAP.
 *
 * @param {object[]} failures the failures of the result
 */
function annotate(failures) {
  for (const failure of failures.slice(0, ANNOTATION_CAP)) {
    const properties = [];
    if (failure.file) properties.push(`file=${escapeProperty(`web-e2e/tests/${failure.file}`)}`);
    if (failure.line) properties.push(`line=${failure.line}`);
    properties.push(`title=${escapeProperty(`${failure.project ?? 'run'}: ${failure.title}`)}`);
    const firstLine = failure.error.split('\n')[0] ?? '';
    console.info(`::warning ${properties.join(',')}::${escapeData(firstLine)}`);
  }
}

/**
 * Appends the result and its failing tests to the job summary.
 *
 * @param {string} summaryFile the file of GITHUB_STEP_SUMMARY
 * @param {object} result the result
 */
function summarize(summaryFile, result) {
  const { counts, failures } = result;
  const lines = [
    '',
    `### Sweep result: ${result.status}`,
    '',
    `${counts.total} tests: ${counts.passed} passed, ${counts.failed} failed, ${counts.flaky} flaky, ` +
      `${counts.skipped} skipped; ${result.shards} shard report(s); ` +
      `wall time ${result.wall_seconds ?? 'unknown'} s.`,
  ];
  if (failures.length > 0) {
    lines.push('', '| Project | File | Test | Error |', '| --- | --- | --- | --- |');
    for (const failure of failures) {
      const file = failure.file ? `${failure.file}${failure.line ? `:${failure.line}` : ''}` : '';
      const error = failure.error.split('\n')[0] ?? '';
      lines.push(
        `| ${cell(failure.project)} | ${cell(file)} | ${cell(failure.title)} | ${cell(error)} |`,
      );
    }
    if (failures.length > ANNOTATION_CAP) {
      lines.push(
        '',
        `${failures.length} failures; the annotations show the first ${ANNOTATION_CAP}, this table and ` +
          'sweep-result.json all of them.',
      );
    }
  }
  fs.appendFileSync(summaryFile, `${lines.join('\n')}\n`);
}

const reports = expectedReports().map((expected) => ({
  ...expected,
  report: readReport(expected.file),
}));
const result = merge(reports, targetArgument(process.argv.slice(2)));

try {
  fs.mkdirSync(TARGET_DIR, { recursive: true });
  fs.writeFileSync(RESULT_FILE, `${JSON.stringify(result, null, 2)}\n`);
} catch (error) {
  console.error(`sweep-report: could not write ${RESULT_FILE}: ${error.message}`);
  process.exit(1);
}

if (process.env.GITHUB_ACTIONS === 'true') annotate(result.failures);
if (process.env.GITHUB_STEP_SUMMARY) summarize(process.env.GITHUB_STEP_SUMMARY, result);

console.info(
  `sweep-report: ${result.status}; ${result.counts.total} tests, ${result.counts.failed} failed, ` +
    `${result.failures.length} failure(s) in ${path.relative(ROOT, RESULT_FILE)}`,
);
if (result.status === 'infrastructure_error') {
  console.error('sweep-report: no Playwright report could be read (AUDIT_NOTARY_E2E_JSON=1 set?)');
  process.exitCode = 1;
}
