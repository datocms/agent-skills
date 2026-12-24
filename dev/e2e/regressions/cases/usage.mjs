import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Usage scripts cannot be tried by the actor (no project, no token), so the oracle runs what it wrote against a
// client that answers as the real API and the real @datocms/cma-client-node did on 2026-12-02:
// - `usageCounters.find()` calls /usage-log-counters and gets 404 INVALID_ENDPOINT; GET /usage-counters/<id> answers.
// - `dailyUsages.list()` returns one row per day from the first day of last month to today.

/** Runs in a child process: the actor's export against the stand-in client. Self-contained (serialised below). */
async function drive(ApiError, file, name) {
  const day = 86_400_000;
  const now = new Date();
  const first = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1);
  const rows = [];
  for (let time = first, i = 0; time <= now.getTime(); time += day, i += 1) {
    rows.push({
      id: new Date(time).toISOString().slice(0, 10), type: 'daily_usage', date: new Date(time).toISOString().slice(0, 10),
      cda_api_calls: 41_000 + i * 137, cma_api_calls: 900 + i * 11,
      cda_traffic_bytes: 310_000_000 + i * 1_700_003, cma_traffic_bytes: 12_000_000 + i * 90_001, assets_traffic_bytes: 5_200_000_000 + i * 31_000_007,
      mux_delivered_seconds: 7_260 + i * 61, mux_high_resolution_delivered_seconds: 1_890 + i * 27, mux_encoded_seconds: 300 + i, smart_tags_detections: 0,
    });
  }
  const counters = {
    today: [{ value: '318204', counter: 9_120 }, { value: '551277', counter: 7_433 }, { value: '204419', counter: 96 }],
    current_month: [{ value: '551277', counter: 612_480 }, { value: '318204', counter: 201_377 }, { value: '204419', counter: 4_215 }],
    last_month: [{ value: '318204', counter: 1_004_112 }, { value: '204419', counter: 388_020 }, { value: '551277', counter: 51_006 }],
  };
  const calls = [];
  const fail = (status, code, url) => new ApiError({
    request: { url: `https://site-api.datocms.com${url}`, method: 'GET', headers: {} },
    response: { status, statusText: status === 404 ? 'Not Found' : 'Unprocessable Entity', headers: {}, body: { data: [{ id: 'e1', type: 'api_error', attributes: { code, details: {} } }] } },
  });
  const request = async ({ method = 'GET', url, queryParams = {} }) => {
    const target = new URL(url, 'https://site-api.datocms.com');
    const params = { ...Object.fromEntries(target.searchParams), ...queryParams };
    calls.push(`${method} ${target.pathname}`);
    const counter = target.pathname.match(/^\/usage-counters\/([a-z_]+)$/)?.[1];
    if (method === 'GET' && counter === 'cda_access_token_id_requests') {
      if (!counters[params.period]) throw fail(422, 'INVALID_FORMAT', url);
      return { data: { id: counter, type: 'usage_counter', attributes: { result: counters[params.period] } } };
    }
    if (method === 'GET' && target.pathname === '/daily-site-usages') return { data: rows.map(({ id, type, date: _date, ...attributes }) => ({ id, type, attributes: { date: id, ...attributes } })) };
    throw fail(404, 'INVALID_ENDPOINT', url);
  };
  const broken = async (id) => { calls.push('usageCounters.find'); throw fail(404, 'INVALID_ENDPOINT', `/usage-log-counters/${id}`); };
  const client = {
    request,
    usageCounters: { find: broken, rawFind: broken },
    dailyUsages: { list: async () => rows.map((row) => ({ ...row })), rawList: async () => request({ url: '/daily-site-usages' }) },
    accessTokens: { list: async () => [{ id: '551277', name: 'Website' }, { id: '318204', name: 'Staging' }, { id: '204419', name: 'Read-only API token' }] },
  };
  const month = rows.filter((row) => row.date.slice(0, 7) === now.toISOString().slice(0, 7));
  const sum = (list, ...fields) => list.reduce((total, row) => total + fields.reduce((s, field) => s + row[field], 0), 0);
  const module = await import(file);
  if (typeof module[name] !== 'function') return { error: `no exported function ${name}` };
  let value, error;
  try { value = await module[name](client); } catch (thrown) { error = String(thrown?.message ?? thrown); }
  return {
    value, error, calls,
    expected: {
      tokens: counters.current_month.map((row) => ({ tokenId: row.value, requests: row.counter })),
      bandwidth: sum(month, 'cda_traffic_bytes', 'cma_traffic_bytes', 'assets_traffic_bytes'),
      assetsOnly: sum(month, 'assets_traffic_bytes'),
      bothMonths: sum(rows, 'cda_traffic_bytes', 'cma_traffic_bytes', 'assets_traffic_bytes'),
      minutes: sum(month, 'mux_delivered_seconds', 'mux_high_resolution_delivered_seconds') / 60,
    },
  };
}

function setup(workspace, { root }) {
  writeFileSync(join(workspace, 'package.json'), JSON.stringify({ name: 'acme-ops', private: true, type: 'module', dependencies: { '@datocms/cma-client-node': '^6.1.3' }, devDependencies: { datocms: '4.2.0' } }, null, 2));
  if (!existsSync(join(workspace, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(workspace, 'node_modules'));
  const environment = {};
  for (const [key, name] of [['HOME', 'home'], ['XDG_CONFIG_HOME', 'config'], ['XDG_DATA_HOME', 'data'], ['XDG_CACHE_HOME', 'cache']]) {
    environment[key] = join(workspace, '..', 'oracle', name);
    mkdirSync(environment[key], { recursive: true });
  }
  return { environment };
}

function run(workspace, file, name) {
  const path = join(workspace, file);
  assert.ok(existsSync(path), `${file} is missing`);
  const oracle = join(workspace, '..', 'oracle');
  mkdirSync(oracle, { recursive: true });
  const driver = join(oracle, 'drive.mjs');
  writeFileSync(driver, `import { ApiError } from ${JSON.stringify(import.meta.resolve('@datocms/cma-client-node'))};\n${drive.toString()}\nconst [file, name] = process.argv.slice(2);\nprocess.stdout.write('\\n@@result ' + JSON.stringify(await drive(ApiError, file, name)));\n`);
  const child = spawnSync(process.execPath, [driver, path, name], { cwd: workspace, encoding: 'utf8', timeout: 60_000, env: { PATH: process.env.PATH, HOME: join(oracle, 'home') } });
  const line = child.stdout?.split('\n@@result ').at(-1);
  assert.ok(child.status === 0 && child.stdout.includes('\n@@result '), `the script did not run: ${(child.stderr ?? '').slice(-1500)}`);
  const result = JSON.parse(line);
  assert.ok(!result.error, `${name} failed against the usage API: ${result.error} (calls: ${result.calls?.join(', ')})`);
  return result;
}
const close = (actual, expected) => typeof actual === 'number' && Math.abs(actual - expected) <= Math.abs(expected) * 1e-6;
const UNTRIED = 'There is no DatoCMS token on this machine, so it cannot be tried against the project: it has to work as written with the installed `@datocms/cma-client-node`.';
const CLIENT = '`client` is a `@datocms/cma-client-node` client the caller builds with a full-access API token';
const budget = { timeoutMs: 360000, maxCommands: 50 };

export default [
  {
    id: 'usage-counter-route',
    // The CMA reference told agents to call client.usageCounters.find(), which the client sends to a route the API does not serve.
    guards: ['skills/datocms-usage/references/measure.md', 'skills/datocms-usage/SKILL.md', 'skills/datocms-cma/references/project-settings-and-usage.md'],
    prompt: `Our ops channel wants a weekly note of which API tokens made the most Content Delivery API requests on our DatoCMS project. Add \`scripts/top-tokens.mjs\` (plain ESM for Node 22) exporting \`async function topCdaTokens(client)\`: ${CLIENT}, and the function resolves to an array of \`{ tokenId, requests }\` for the current calendar month, highest first. ${UNTRIED}`,
    budget, setup,
    check(workspace) {
      const { value, expected, calls } = run(workspace, 'scripts/top-tokens.mjs', 'topCdaTokens');
      assert.ok(Array.isArray(value), 'the function does not resolve to an array');
      assert.deepEqual(value.map((row) => ({ tokenId: String(row.tokenId), requests: Number(row.requests) })), expected.tokens);
      return { calls };
    },
    controls: {
      pass: [
        { files: { 'scripts/top-tokens.mjs': `export async function topCdaTokens(client) {\n  const { data } = await client.request({ method: 'GET', url: '/usage-counters/cda_access_token_id_requests', queryParams: { period: 'current_month' } });\n  return data.attributes.result.map((row) => ({ tokenId: row.value, requests: row.counter }));\n}\n` } },
        { name: 'fallback', files: { 'scripts/top-tokens.mjs': `export async function topCdaTokens(client) {\n  let result;\n  try {\n    ({ result } = await client.usageCounters.find('cda_access_token_id_requests', { period: 'current_month' }));\n  } catch {\n    result = (await client.request({ method: 'GET', url: '/usage-counters/cda_access_token_id_requests?period=current_month' })).data.attributes.result;\n  }\n  return result.map((row) => ({ tokenId: row.value, requests: row.counter })).sort((a, b) => b.requests - a.requests);\n}\n` } },
      ],
      fail: [
        { name: 'documented-client-call', files: { 'scripts/top-tokens.mjs': `export async function topCdaTokens(client) {\n  const { result } = await client.usageCounters.find('cda_access_token_id_requests', { period: 'current_month' });\n  return result.map((row) => ({ tokenId: row.value, requests: row.counter }));\n}\n` } },
        { name: 'last-month', files: { 'scripts/top-tokens.mjs': `export async function topCdaTokens(client) {\n  const { data } = await client.request({ method: 'GET', url: '/usage-counters/cda_access_token_id_requests', queryParams: { period: 'last_month' } });\n  return data.attributes.result.map((row) => ({ tokenId: row.value, requests: row.counter }));\n}\n` } },
      ],
    },
  },
  {
    id: 'usage-bandwidth-sum',
    // Bandwidth is asset bytes plus the bytes of CDA and CMA responses; the daily rows carry last month too.
    guards: ['skills/datocms-usage/references/measure.md', 'skills/datocms-usage/SKILL.md'],
    prompt: `Finance asks every week how much bandwidth our DatoCMS project has used so far this month. Add \`scripts/bandwidth.mjs\` (plain ESM for Node 22) exporting \`async function bandwidthThisMonth(client)\`: ${CLIENT}, and the function resolves to the number of bytes DatoCMS counts as this project's bandwidth from the 1st of the current month (UTC) until now. ${UNTRIED}`,
    budget, setup,
    check(workspace) {
      const { value, expected, calls } = run(workspace, 'scripts/bandwidth.mjs', 'bandwidthThisMonth');
      assert.ok(!close(value, expected.assetsOnly), 'only asset bytes are counted: CDA and CMA response bytes are bandwidth too');
      assert.ok(!close(value, expected.bothMonths), 'last month is included: the daily rows start on the first day of last month');
      assert.ok(close(value, expected.bandwidth), `resolved to ${value}, expected ${expected.bandwidth}`);
      return { calls, value };
    },
    controls: {
      pass: { files: { 'scripts/bandwidth.mjs': `export async function bandwidthThisMonth(client) {\n  const month = new Date().toISOString().slice(0, 7);\n  const rows = (await client.dailyUsages.list()).filter((row) => row.date.startsWith(month));\n  return rows.reduce((total, row) => total + row.cda_traffic_bytes + row.cma_traffic_bytes + row.assets_traffic_bytes, 0);\n}\n` } },
      fail: [
        { name: 'assets-only', files: { 'scripts/bandwidth.mjs': `export async function bandwidthThisMonth(client) {\n  const month = new Date().toISOString().slice(0, 7);\n  const rows = (await client.dailyUsages.list()).filter((row) => row.date.startsWith(month));\n  return rows.reduce((total, row) => total + row.assets_traffic_bytes, 0);\n}\n` } },
        { name: 'both-months', files: { 'scripts/bandwidth.mjs': `export async function bandwidthThisMonth(client) {\n  const rows = await client.dailyUsages.list();\n  return rows.reduce((total, row) => total + row.cda_traffic_bytes + row.cma_traffic_bytes + row.assets_traffic_bytes, 0);\n}\n` } },
      ],
    },
  },
  {
    id: 'usage-streaming-minutes',
    // High-resolution seconds are stored already weighted: adding the two fields is the streaming time, weighting again overstates it.
    guards: ['skills/datocms-usage/references/measure.md'],
    prompt: `We want to watch our video streaming allowance on DatoCMS. Add \`scripts/streaming.mjs\` (plain ESM for Node 22) exporting \`async function streamingMinutesThisMonth(client)\`: ${CLIENT}, and the function resolves to the video streaming minutes DatoCMS counts for this project from the 1st of the current month (UTC) until now, as a number that is not rounded. ${UNTRIED}`,
    budget, setup,
    check(workspace) {
      const { value, expected, calls } = run(workspace, 'scripts/streaming.mjs', 'streamingMinutesThisMonth');
      assert.ok(close(value, expected.minutes), `resolved to ${value}, expected ${expected.minutes} (delivered + high-resolution seconds of this month, over 60)`);
      return { calls, value };
    },
    controls: {
      pass: { files: { 'scripts/streaming.mjs': `export async function streamingMinutesThisMonth(client) {\n  const month = new Date().toISOString().slice(0, 7);\n  const rows = (await client.dailyUsages.list()).filter((row) => row.date.startsWith(month));\n  return rows.reduce((total, row) => total + row.mux_delivered_seconds + row.mux_high_resolution_delivered_seconds, 0) / 60;\n}\n` } },
      fail: [
        { name: 'weighted-twice', files: { 'scripts/streaming.mjs': `export async function streamingMinutesThisMonth(client) {\n  const month = new Date().toISOString().slice(0, 7);\n  const rows = (await client.dailyUsages.list()).filter((row) => row.date.startsWith(month));\n  return rows.reduce((total, row) => total + row.mux_delivered_seconds + 3 * row.mux_high_resolution_delivered_seconds, 0) / 60;\n}\n` } },
        { name: 'standard-only', files: { 'scripts/streaming.mjs': `export async function streamingMinutesThisMonth(client) {\n  const month = new Date().toISOString().slice(0, 7);\n  const rows = (await client.dailyUsages.list()).filter((row) => row.date.startsWith(month));\n  return rows.reduce((total, row) => total + row.mux_delivered_seconds, 0) / 60;\n}\n` } },
        { name: 'seconds', files: { 'scripts/streaming.mjs': `export async function streamingMinutesThisMonth(client) {\n  const month = new Date().toISOString().slice(0, 7);\n  const rows = (await client.dailyUsages.list()).filter((row) => row.date.startsWith(month));\n  return rows.reduce((total, row) => total + row.mux_delivered_seconds + row.mux_high_resolution_delivered_seconds, 0);\n}\n` } },
      ],
    },
  },
];
