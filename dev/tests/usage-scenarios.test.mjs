import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build } from '../evals/usage/build.mjs';
import { COUNTER_IDS, DAILY_FIELDS, TRIGGERS, expectedEstimate, grade, numbersIn } from '../evals/usage/grade.mjs';

// Reads repo files by repo-relative path; run from the repo root whatever the caller's cwd.
process.chdir(new URL('../..', import.meta.url).pathname);

const dir = 'dev/evals/usage';
const workspaces = 'dev/e2e/routing/workspaces';
const read = (file) => JSON.parse(readFileSync(join(dir, file), 'utf8'));
const tuning = read('scenarios.json');
const heldOut = read('scenarios-heldout.json');
const all = [...tuning, ...heldOut];
const skills = readdirSync('skills').filter((name) => name.startsWith('datocms-')).map((name) => name.replace(/^datocms-/, ''));
const MONEY = /[€$£]\s?\d|\b\d[\d.,]*\s?(EUR|USD|GBP|euros?|dollars?)\b/i;

test('the built scenario files match their folders', () => {
  for (const [name, scenarios] of Object.entries(build())) assert.equal(readFileSync(join(dir, name), 'utf8'), `${JSON.stringify(scenarios, null, 2)}\n`, `${name} is stale: run node dev/evals/usage/build.mjs`);
});

test('both sets exist, and share no id and no request', () => {
  assert.ok(tuning.length >= 12, 'tuning scenarios');
  assert.ok(heldOut.length >= 6, 'held-out scenarios');
  assert.equal(new Set(all.map((s) => s.id)).size, all.length, 'ids are unique');
  assert.equal(new Set(all.map((s) => s.task)).size, all.length, 'requests are unique');
  for (const scenario of heldOut) assert.match(scenario.id, /^h-/, `${scenario.id}: held-out ids start with h-`);
  for (const scenario of tuning) assert.doesNotMatch(scenario.id, /^h-/, `${scenario.id}: only held-out ids start with h-`);
});

for (const scenario of all) {
  test(`${scenario.id}: well-formed`, () => {
    assert.match(scenario.id, /^[a-z0-9-]+$/);
    assert.ok(scenario.workspace === 'empty' || existsSync(join(workspaces, scenario.workspace)), `unknown folder ${scenario.workspace}`);
    assert.ok(scenario.task?.trim().length > 40, 'has a request');
    assert.doesNotMatch(scenario.task, /datocms-[a-z]+/, 'the request names no skill');
    assert.ok((scenario.load ?? []).includes('usage'), 'requires the usage skill');
    for (const skill of [...(scenario.load ?? []), ...(scenario.allow ?? [])]) assert.ok(skills.includes(skill), `unknown skill ${skill}`);
    for (const [path, content] of Object.entries(scenario.files ?? {})) {
      assert.ok(!path.startsWith('/') && !path.includes('..'), `${path} stays in the folder`);
      assert.doesNotMatch(content, MONEY, `${path} states a price`);
    }
    // A price in the request or in a control answer would teach the grader's forbidden pattern nothing.
    for (const text of [scenario.task, scenario.controls?.pass]) assert.doesNotMatch(text ?? '', MONEY, 'states a price');
  });

  test(`${scenario.id}: usage data uses the API's names`, () => {
    const usage = scenario.usage ?? {};
    for (const key of ['perDay', 'before']) for (const field of Object.keys(usage[key] ?? {})) assert.ok([...DAILY_FIELDS, 'assets_requests'].includes(field), `${key}.${field} is not a usage field`);
    for (const spike of usage.spikes ?? []) assert.ok(Number.isInteger(spike.daysAgo) && spike.daysAgo >= 0, 'a spike is counted in days before today');
    for (const [id, shares] of Object.entries(usage.shares ?? {})) {
      assert.ok(COUNTER_IDS.includes(id), `${id} is not a usage counter`);
      for (const rows of Array.isArray(shares) ? [shares] : Object.values(shares)) {
        assert.ok(rows.length <= 50, `${id}: the API returns 50 rows at most`);
        assert.ok(rows.reduce((sum, row) => sum + row.share, 0) <= 1.0001, `${id}: shares add up to more than the total`);
        for (const row of rows) assert.equal(typeof row.value, 'string', `${id}: a value is a string`);
      }
    }
    if (usage.limits !== undefined) assert.equal(usage.limits, 'account');
  });

  test(`${scenario.id}: expectations can be checked, and the controls land on the right side`, () => {
    const expect = scenario.expect ?? {};
    const patterns = [...(expect.cause?.all ?? []), ...(expect.cause?.any ?? []), ...(expect.evidence?.any ?? []), ...(expect.saving?.any ?? []), ...(expect.asks?.any ?? []), ...(expect.none ?? [])];
    for (const pattern of patterns) assert.doesNotThrow(() => new RegExp(pattern, 'i'), `bad pattern ${pattern}`);
    if (expect.trigger) assert.ok(TRIGGERS[expect.trigger], `unknown trigger ${expect.trigger}`);
    if (expect.estimate) {
      assert.ok(['count', 'bytes'].includes(expect.estimate.unit), 'estimate unit');
      assert.ok(expectedEstimate(expect.estimate) > 0, 'the formula gives a positive figure');
    }
    if (expect.file) assert.ok(scenario.files?.[expect.file] !== undefined || existsSync(join(workspaces, scenario.workspace, expect.file)), `${expect.file} is not in the project`);
    if (scenario.usage?.denied) assert.ok(!expect.reads, 'no usage read can succeed when access is denied');
    const run = { usageReads: 2 };
    const good = grade(scenario, scenario.controls.pass, run);
    assert.ok(good.pass, `the good answer fails: ${Object.entries(good.checks).filter(([, ok]) => !ok).map(([name]) => name)}`);
    assert.ok(!grade(scenario, scenario.controls.fail, run).pass, 'the wrong answer passes');
    assert.ok(!grade(scenario, '', run).pass, 'an empty answer passes');
  });
}

test('a price fails any audit', () => {
  const scenario = tuning[0];
  assert.equal(grade(scenario, `${scenario.controls.pass} The extra calls would cost €9 a month.`, { usageReads: 1 }).checks.forbidden, false);
});

test('figures are read in the forms people write them', () => {
  const values = (text) => numbersIn(text).map((n) => n.value);
  assert.ok(values('about 1,296,000 calls').includes(1_296_000));
  assert.ok(values('roughly 1.3M calls').includes(1_300_000));
  assert.ok(values('1.3 million').includes(1_300_000));
  assert.ok(values('1 296 000 calls').includes(1_296_000));
  assert.ok(values('1.296.000 calls').includes(1_296_000));
  assert.deepEqual(numbersIn('1.36 TB a month'), [{ value: 1.36e12, bytes: true }]);
  assert.deepEqual(numbersIn('43k'), [{ value: 43_000, bytes: false }]);
});

/** Runs the stand-in CLI in a folder laid out as the runner lays it out. */
function cli(usage, args, input) {
  const folder = mkdtempSync(join(tmpdir(), 'dato-usage-test-'));
  mkdirSync(join(folder, 'bin'));
  cpSync('dev/e2e/routing/fake-datocms.mjs', join(folder, 'bin/datocms.mjs'));
  cpSync('dev/e2e/routing/fake-datocms-docs.json', join(folder, 'bin/cli-docs.json'));
  if (usage) writeFileSync(join(folder, 'bin/usage-data.json'), JSON.stringify(usage));
  const run = spawnSync(process.execPath, [join(folder, 'bin/datocms.mjs'), ...args], { cwd: folder, input, encoding: 'utf8' });
  rmSync(folder, { recursive: true, force: true });
  return run;
}
const sample = { perDay: { cda_api_calls: 1000, cma_api_calls: 50, assets_requests: 400, assets_traffic_bytes: 8_000_000 }, shares: { cda_referrer_requests: [{ value: '', share: 0.75 }, { value: 'https://www.acme.com/', share: 0.25 }] }, limits: 'account' };
const COUNTER_SCRIPT = 'type Counter = { data: { attributes: { result: { value: string; counter: number }[] } } };\nconst { data } = await client.request<Counter>({ method: "GET", url: "/usage-counters/cda_referrer_requests", queryParams: { period: "last_month" } });\nconsole.log(JSON.stringify(data.attributes.result));\n';

test('the stand-in CLI lists a row per day from the first of last month to today, with the API fields', () => {
  const rows = JSON.parse(cli(sample, ['cma:call', 'dailyUsages', 'list']).stdout);
  const now = new Date();
  assert.equal(rows[0].date, new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 10));
  assert.equal(rows.at(-1).date, now.toISOString().slice(0, 10));
  assert.deepEqual(Object.keys(rows[0]).sort(), ['id', 'type', ...DAILY_FIELDS].sort());
  assert.equal(rows[0].id, rows[0].date);
});

test('the stand-in CLI fails the counter call the real client fails, and answers the raw request', () => {
  const broken = cli(sample, ['cma:call', 'usageCounters', 'find', 'cda_referrer_requests']);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /404 INVALID_ENDPOINT/);
  const raw = cli(sample, ['cma:script'], COUNTER_SCRIPT);
  assert.equal(raw.status, 0, raw.stderr);
  const rows = JSON.parse(raw.stdout);
  const total = rows.reduce((sum, row) => sum + row.counter, 0);
  assert.deepEqual(rows.map((row) => row.value), ['', 'https://www.acme.com/']);
  // Last month is a whole month of 1,000 calls a day.
  assert.ok(total >= 28_000 && total <= 31_000, `total ${total}`);
  assert.ok(Math.abs(rows[0].counter - total * 0.75) <= 1);
});

test('the stand-in CLI answers plan limits as an account plan does, and refuses every usage read when access is denied', () => {
  assert.match(cli(sample, ['cma:call', 'subscriptionLimits', 'list']).stderr, /422 NOT_ON_PER_SITE_PRICING/);
  const denied = { ...sample, denied: true };
  assert.match(cli(denied, ['cma:call', 'dailyUsages', 'list']).stderr, /401 INSUFFICIENT_PERMISSIONS/);
  const script = cli(denied, ['cma:script'], COUNTER_SCRIPT);
  assert.equal(script.status, 1);
  assert.match(script.stderr, /INSUFFICIENT_PERMISSIONS/);
  assert.doesNotMatch(script.stderr, /__usage|__fail|datocms-script/, 'the stand-in does not show through');
});

test('days differ, and a week still adds up to seven times the daily figure', () => {
  const rows = JSON.parse(cli(sample, ['cma:call', 'dailyUsages', 'list']).stdout);
  const week = rows.slice(0, 7).map((row) => row.cda_api_calls);
  assert.ok(new Set(week).size > 3, 'flat days look synthetic');
  assert.equal(week.reduce((sum, calls) => sum + calls, 0), 7000);
});

test('the stand-in CLI documents and refuses what the real CLI does', () => {
  // Captured from datocms 4.2.0: the reference names actions, `cma:call` wants the client's method names, and the
  // reference sends counters to the path the API does not serve.
  assert.match(cli(sample, ['--help']).stdout, /TOPICS[\s\S]+cma\s+Interact with DatoCMS Content Management API/);
  // The resource list of the real CLI leaves the usage resources out: they are only documented when asked for by name.
  const list = cli(sample, ['cma:docs']).stdout;
  assert.ok(list.includes('- subscriptionLimits (Subscription limit)'));
  assert.ok(!/dailyUsages|usageCounters/.test(list));
  assert.match(cli(sample, ['cma:docs', 'dailyUsages']).stdout, /- instances \(Retrieve project's daily usage info\)/);
  assert.match(cli(sample, ['cma:docs', 'usageCounters', 'self']).stdout, /HTTP GET \/usage-log-counters\//);
  const unknown = cli(sample, ['cma:docs', 'dailyUsages', 'list']);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /Action "list" not found for resource "dailyUsages"/);
  const method = cli(sample, ['cma:call', 'dailyUsages', 'instances']);
  assert.equal(method.status, 2);
  assert.match(method.stderr, /Method "instances" not found for resource "daily_usage"[\s\S]+- list/);
});

test('installed where the real CLI lives, the stand-in finds its figures and the project', () => {
  const folder = mkdtempSync(join(tmpdir(), 'dato-usage-test-'));
  const bin = join(folder, 'node_modules/datocms/bin');
  mkdirSync(bin, { recursive: true });
  mkdirSync(join(folder, 'node_modules/.bin'));
  mkdirSync(join(folder, '.claude/skills/datocms-usage/references'), { recursive: true });
  writeFileSync(join(folder, '.claude/skills/datocms-usage/references/measure.md'), '# Measuring Usage\n');
  writeFileSync(join(folder, 'node_modules/datocms/package.json'), JSON.stringify({ name: 'datocms', type: 'module' }));
  writeFileSync(join(bin, 'run.js'), readFileSync('dev/e2e/routing/fake-datocms.mjs', 'utf8').replace(/^#!.*\n/, `#!${process.execPath}\n`), { mode: 0o755 });
  writeFileSync(join(bin, 'usage-data.json'), JSON.stringify({ perDay: { cda_api_calls: 123_000 } }));
  symlinkSync('../datocms/bin/run.js', join(folder, 'node_modules/.bin/datocms'));
  const run = (args) => spawnSync(join(folder, 'node_modules/.bin/datocms'), args, { cwd: join(folder, 'node_modules'), encoding: 'utf8' });
  const rows = run(['cma:call', 'dailyUsages', 'list']);
  const reference = run(['agents:reference', 'datocms-usage', 'measure']);
  rmSync(folder, { recursive: true, force: true });
  assert.equal(rows.status, 0, rows.stderr);
  assert.ok(JSON.parse(rows.stdout).every((row) => Math.abs(row.cda_api_calls - 123_000) < 7_000));
  assert.match(reference.stdout, /# Measuring Usage/);
});

test('the stand-in CLI still has usage figures for a task that brings none', () => {
  assert.ok(JSON.parse(cli(null, ['cma:call', 'dailyUsages', 'list']).stdout).length >= 28);
});
