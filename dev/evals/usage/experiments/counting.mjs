// Counting experiments: what does DatoCMS count as usage? No model. Runs against a disposable project and only
// reads: it sends a known number of requests of one kind, waits for the usage figures to settle and records the
// change. Each phase sends one kind of request, so a change in a figure has one possible cause.
//   node --env-file=dev/.env dev/evals/usage/experiments/counting.mjs --output local/usage/counting-<date>.json
// Needs E2E_DATOCMS_API_TOKEN (full access to a throwaway project). Sends about 150 CDA and 100 CMA requests.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { output: { type: 'string' }, 'settle-seconds': { type: 'string', default: '240' } } });
const token = process.env.E2E_DATOCMS_API_TOKEN;
if (!token) throw Error('Set E2E_DATOCMS_API_TOKEN');
const output = resolve(values.output ?? `local/usage/counting-${new Date().toISOString().slice(0, 10)}.json`);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let cmaSent = 0;
async function cma(path) {
  cmaSent += 1;
  const response = await fetch(`https://site-api.datocms.com${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'X-Api-Version': '3' } });
  return { status: response.status, body: await response.json().catch(() => null) };
}
async function cda(query, headers = {}) {
  const response = await fetch('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: JSON.stringify({ query }),
  });
  const body = await response.json().catch(() => null);
  return { status: response.status, cache: response.headers.get('cf-cache-status'), errors: Boolean(body?.errors), bytes: Number(response.headers.get('content-length') ?? 0) };
}

const today = () => new Date().toISOString().slice(0, 10);
const counterTotal = async (id) => {
  const { status, body } = await cma(`/usage-counters/${id}?period=today`);
  return status === 200 ? (body.data.attributes.result ?? []).reduce((sum, row) => sum + row.counter, 0) : null;
};
/** One reading of every figure the experiments watch. */
async function reading() {
  const daily = await cma('/daily-site-usages');
  const row = (daily.body?.data ?? []).map((d) => d.attributes).find((a) => a.date === today()) ?? {};
  return {
    at: new Date().toISOString(),
    daily: { cda_api_calls: row.cda_api_calls ?? 0, cma_api_calls: row.cma_api_calls ?? 0, cda_traffic_bytes: row.cda_traffic_bytes ?? 0, cma_traffic_bytes: row.cma_traffic_bytes ?? 0, assets_traffic_bytes: row.assets_traffic_bytes ?? 0 },
    counters: {
      cda_requests: await counterTotal('cda_access_token_id_requests'),
      cda_bytes: await counterTotal('cda_access_token_id_bytes'),
      cma_requests: await counterTotal('cma_endpoint_requests'),
      assets_requests: await counterTotal('assets_full_path_requests'),
      assets_bytes: await counterTotal('assets_full_path_bytes'),
    },
    cmaSentSoFar: cmaSent,
  };
}
/** Polls until two readings in a row are equal (ignoring the CMA figures, which the polling itself moves). */
async function settled() {
  const key = (r) => JSON.stringify([r.daily.cda_api_calls, r.daily.cda_traffic_bytes, r.daily.assets_traffic_bytes, r.counters.cda_requests, r.counters.assets_requests, r.counters.assets_bytes]);
  const deadline = Date.now() + Number(values['settle-seconds']) * 1000;
  const timeline = [];
  let last = await reading();
  timeline.push(last);
  let same = 0;
  // The first 75 seconds always pass: a figure that has not moved yet looks settled.
  const earliest = Date.now() + 75_000;
  while (Date.now() < deadline) {
    await sleep(20_000);
    const next = await reading();
    timeline.push(next);
    same = key(next) === key(last) ? same + 1 : 0;
    last = next;
    if (same >= 2 && Date.now() > earliest) break;
  }
  return { final: last, timeline };
}
const delta = (before, after) => ({
  daily: Object.fromEntries(Object.keys(after.daily).map((k) => [k, after.daily[k] - before.daily[k]])),
  counters: Object.fromEntries(Object.keys(after.counters).map((k) => [k, after.counters[k] == null || before.counters[k] == null ? null : after.counters[k] - before.counters[k]])),
  cmaSentBetween: after.cmaSentSoFar - before.cmaSentSoFar,
});

const report = { startedAt: new Date().toISOString(), phases: [] };
const save = () => { mkdirSync(dirname(output), { recursive: true }); writeFileSync(output, JSON.stringify(report, null, 2)); };
async function phase(name, send) {
  const before = (await settled()).final;
  const sent = await send();
  const { final, timeline } = await settled();
  const result = { name, sent, change: delta(before, final), secondsToSettle: Math.round((new Date(final.at) - new Date(timeline[0].at)) / 1000), firstMoveAfterSeconds: null };
  const moved = timeline.find((r) => r.counters.cda_requests !== before.counters.cda_requests || r.daily.cda_api_calls !== before.daily.cda_api_calls || r.counters.assets_requests !== before.counters.assets_requests);
  if (moved) result.firstMoveAfterSeconds = Math.round((new Date(moved.at) - new Date(timeline[0].at)) / 1000);
  report.phases.push(result);
  save();
  console.log(JSON.stringify(result));
}
const tally = (responses) => {
  const out = {};
  for (const r of responses) {
    const k = `${r.status}/${r.cache ?? 'none'}${r.errors ? '/errors' : ''}`;
    out[k] = (out[k] ?? 0) + 1;
  }
  return { requests: responses.length, byStatusAndCache: out, bytes: responses.reduce((s, r) => s + r.bytes, 0) };
};

const run = Date.now().toString(36);
// 1. The same query twenty times: the first is a cache miss, the rest should be answered by the CDN cache.
await phase('cda-same-query-20', async () => {
  const responses = [];
  for (let i = 0; i < 20; i++) responses.push(await cda(`{ probe${run}: _site { locales } }`));
  return tally(responses);
});
// 2. Six requests that fail inside GraphQL (HTTP 200 with errors).
await phase('cda-graphql-errors-6', async () => {
  const responses = [];
  for (let i = 0; i < 6; i++) responses.push(await cda(`{ nope${run}${i}: fieldThatDoesNotExist }`));
  return tally(responses);
});
// 3. Five requests naming an environment that does not exist.
await phase('cda-invalid-environment-5', async () => {
  const responses = [];
  for (let i = 0; i < 5; i++) responses.push(await cda(`{ env${run}${i}: _site { locales } }`, { 'X-Environment': `missing-${run}` }));
  return tally(responses);
});
// 4. Seven requests to a sandbox environment, when the project has one.
const environments = await cma('/environments');
const sandbox = (environments.body?.data ?? []).find((e) => !e.meta?.primary)?.id;
if (sandbox) {
  await phase('cda-sandbox-7', async () => {
    const responses = [];
    for (let i = 0; i < 7; i++) responses.push(await cda(`{ sb${run}${i}: _site { locales } }`, { 'X-Environment': sandbox }));
    return tally(responses);
  });
} else report.phases.push({ name: 'cda-sandbox-7', skipped: 'the project has no sandbox environment' });
// 5. A burst of distinct queries at once: some should be refused with 429.
await phase('cda-burst-110', async () => tally(await Promise.all(Array.from({ length: 110 }, (_, i) => cda(`{ burst${run}${i}: _site { locales } }`)))));
// 6. One image, original and resized, when the project has an image.
const uploads = await cma('/uploads?page[limit]=20');
const image = (uploads.body?.data ?? []).find((u) => u.attributes?.is_image && u.attributes?.url);
if (image) {
  await phase('asset-original-then-resized', async () => {
    const get = async (url) => {
      const response = await fetch(url);
      const bytes = (await response.arrayBuffer()).byteLength;
      return { status: response.status, bytes, type: response.headers.get('content-type') };
    };
    const base = `${image.attributes.url}?probe=${run}`;
    return { storedSize: image.attributes.size, original: await get(base), resized: await get(`${base}&w=400&auto=format`), resizedAgain: await get(`${base}&w=400&auto=format`) };
  });
} else report.phases.push({ name: 'asset-original-then-resized', skipped: 'the project has no image upload' });
// 7. The CMA figures at the end: every request this script made, including the one that failed on purpose.
const before = await reading();
const failing = await cma('/subscription-limits');
const { final } = await settled();
report.phases.push({ name: 'cma-own-requests', failingStatus: failing.status, totalCmaRequestsSent: cmaSent, change: delta(before, final) });
report.finishedAt = new Date().toISOString();
save();
console.log(`saved ${output}`);
