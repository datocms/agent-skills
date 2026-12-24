#!/usr/bin/env node
// Stand-in for the `datocms` CLI inside a routing probe folder. It never opens a connection: project commands
// answer with small canned data, so the actor has a tool that works and no reason to look for another one.
// `agents:reference` prints references from the skills under test, as the real command does from the repository.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// The runner installs this file where the real CLI lives, <project>/node_modules/datocms/bin/run.js; the tests run a
// copy in <folder>/bin. A copy at the top of the project is the first thing an auditing actor opens.
const root = here.includes('/node_modules/') ? here.slice(0, here.indexOf('/node_modules/')) : join(here, '..');
const [command = '', ...rest] = process.argv.slice(2);
const args = rest.filter((arg) => !arg.startsWith('-'));
const print = (value) => console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));

const field = (api_key, field_type, extra = {}) => ({ api_key, field_type, localized: false, validators: {}, ...extra });
const model = (api_key) => ({
  api_key,
  name: api_key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()),
  modular_block: false,
  draft_mode_active: true,
  locales: ['en', 'de'],
  fields: [
    field('title', 'string', { localized: true, validators: { required: {} } }),
    field('slug', 'slug', { validators: { slug_title_field: { title_field_id: 'title' }, unique: {} } }),
    field('body', 'structured_text', { localized: true, validators: { structured_text_blocks: { item_types: ['image_block', 'cta'] }, structured_text_links: { item_types: [] } } }),
    field('sections', 'rich_text', { validators: { rich_text_blocks: { item_types: ['hero_block', 'testimonial_block'] } } }),
    field('cover', 'file'),
    field('author', 'link', { validators: { item_item_type: { item_types: ['author'] } } }),
    field('published_on', 'date'),
  ],
});
// Usage figures: the task's own (usage-data.json beside this file, written by the runner) or a small default. A task gives
// `perDay` figures (with optional `since`/`before` and `spikes`, counted in days before today) and `shares` per
// counter; rows and counters are worked out from them for the real calendar, from the first day of last month
// to today, as the API does, so "this month" is always this month.
const usageFile = join(here, 'usage-data.json');
const usage = existsSync(usageFile)
  ? JSON.parse(readFileSync(usageFile, 'utf8'))
  : { perDay: { cda_api_calls: 4300, cma_api_calls: 310, cda_traffic_bytes: 61_000_000, cma_traffic_bytes: 2_400_000, assets_traffic_bytes: 1_900_000_000, assets_requests: 5200, mux_delivered_seconds: 5400 }, limits: 'account' };
const DAILY = ['cda_api_calls', 'cma_api_calls', 'cda_traffic_bytes', 'cma_traffic_bytes', 'assets_traffic_bytes', 'mux_delivered_seconds', 'mux_high_resolution_delivered_seconds', 'mux_encoded_seconds', 'smart_tags_detections'];
const WEEK = [0.95, 1.04, 1.02, 0.99, 1.05, 0.98, 0.97];
const utcDay = (date) => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
/** One row per day, with the figures the API does not return (asset requests) kept for the counters. */
function days() {
  if (usage.daily) return usage.daily;
  const now = new Date();
  const rows = [];
  for (let time = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1); time <= utcDay(now); time += 86_400_000) {
    const daysAgo = Math.round((utcDay(now) - time) / 86_400_000);
    const base = usage.since != null && daysAgo > usage.since ? usage.before ?? {} : usage.perDay ?? {};
    const { daysAgo: _, ...spike } = (usage.spikes ?? []).find((s) => s.daysAgo === daysAgo) ?? {};
    // Real traffic is never flat (an actor called identical days suspicious): a weekly rhythm that leaves a week's total as given.
    const rhythm = WEEK[new Date(time).getUTCDay()];
    const varied = Object.fromEntries(Object.entries(base).map(([key, value]) => [key, Math.round(value * rhythm)]));
    rows.push({ date: new Date(time).toISOString().slice(0, 10), ...Object.fromEntries(DAILY.map((key) => [key, 0])), assets_requests: 0, ...varied, ...spike });
  }
  return rows;
}
const METRIC = [
  [/^cda_.*_requests$/, ['cda_api_calls']], [/^cma_.*_requests$/, ['cma_api_calls']], [/^assets_.*_requests$/, ['assets_requests']],
  [/^cda_.*_bytes$/, ['cda_traffic_bytes']], [/^cma_.*_bytes$/, ['cma_traffic_bytes']], [/^assets_.*_bytes$/, ['assets_traffic_bytes']],
  [/^video_path_seconds$/, ['mux_delivered_seconds', 'mux_high_resolution_delivered_seconds']],
];
function counter(id, period) {
  const explicit = usage.counters?.[id]?.[period];
  if (explicit) return explicit;
  const shares = Array.isArray(usage.shares?.[id]) ? usage.shares[id] : usage.shares?.[id]?.[period];
  const fields = METRIC.find(([pattern]) => pattern.test(id))?.[1];
  if (!shares || !fields) return [];
  const now = new Date();
  const month = (offset) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)).toISOString().slice(0, 7);
  const wanted = period === 'today' ? now.toISOString().slice(0, 10) : month(period === 'last_month' ? -1 : 0);
  const total = days().filter((row) => row.date.startsWith(wanted)).reduce((sum, row) => sum + fields.reduce((s, key) => s + (row[key] ?? 0), 0), 0);
  return shares.map(({ value, share }) => ({ value, counter: Math.round(total * share) })).filter((row) => row.counter > 0).sort((a, b) => b.counter - a.counter).slice(0, 50);
}
const dailyRows = () => days().map(({ assets_requests: _, ...row }) => ({ id: row.date, type: 'daily_usage', ...row }));
const COUNTERS = ['assets_path_bytes', 'assets_referrer_bytes', 'assets_ip_bytes', 'assets_full_path_bytes', 'assets_path_requests', 'assets_full_path_requests', 'cda_access_token_id_bytes', 'cda_access_token_id_requests', 'cda_referrer_bytes', 'cda_referrer_requests', 'cda_ip_bytes', 'cda_ip_requests', 'cma_endpoint_bytes', 'cma_endpoint_requests', 'cma_user_bytes', 'cma_user_requests', 'cma_ip_bytes', 'cma_ip_requests', 'video_path_seconds'];
/**
 * A usage script (cma:script) runs for real against a stand-in `client` that knows the usage endpoints: the
 * counters are only readable with `client.request`, so swallowing the script would leave the actor with nothing.
 */
function runUsageScript(source, fileMode) {
  const data = { denied: Boolean(usage.denied), days: dailyRows(), counters: Object.fromEntries(COUNTERS.map((id) => [id, Object.fromEntries(['today', 'current_month', 'last_month'].map((period) => [period, counter(id, period)]))])) };
  const prelude = `const __usage = ${JSON.stringify(data)};
const __fail = (status, code) => { const error = new Error(\`API Error: \${status} \${code}\`); error.errors = [{ id: 'a1b2c3', type: 'api_error', attributes: { code, details: {} } }]; error.response = { status }; return error; };
const __guard = () => { if (__usage.denied) throw __fail(401, 'INSUFFICIENT_PERMISSIONS'); };
const __none = new Proxy({}, { get: () => async () => [] });
const client = new Proxy({
  request: async ({ url = '', queryParams = {} } = {}) => {
    const id = String(url).match(/^\\/usage-counters\\/([a-z_]+)/)?.[1];
    if (id) { __guard(); return { data: { id, type: 'usage_counter', attributes: { result: __usage.counters[id]?.[queryParams.period ?? 'today'] ?? [] } } }; }
    if (String(url).startsWith('/daily-site-usages')) { __guard(); return { data: __usage.days.map(({ id, type, ...attributes }) => ({ id, type, attributes })) }; }
    if (String(url).startsWith('/subscription-limits')) { __guard(); throw __fail(422, 'NOT_ON_PER_SITE_PRICING'); }
    if (String(url).startsWith('/usage-log-counters')) throw __fail(404, 'INVALID_ENDPOINT');
    return { data: [] };
  },
  dailyUsages: { list: async () => { __guard(); return __usage.days; } },
  usageCounters: { find: async () => { throw __fail(404, 'INVALID_ENDPOINT'); } },
  subscriptionLimits: { list: async () => { __guard(); throw __fail(422, 'NOT_ON_PER_SITE_PRICING'); }, find: async () => { __guard(); throw __fail(422, 'NOT_ON_PER_SITE_PRICING'); } },
}, { get: (target, key) => target[key] ?? __none });
`;
  const body = fileMode ? `${source.replace(/export\s+default\s+/, 'const __main = ')}\nawait __main(client);\n` : source;
  const file = join(process.cwd(), `.datocms-script-${process.pid}.mts`);
  writeFileSync(file, `${prelude}${body}`);
  const run = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', file], { encoding: 'utf8' });
  rmSync(file, { force: true });
  process.stdout.write(run.stdout ?? '');
  // Only the error's own lines: the stack would show the stand-in.
  if (run.status) console.error(` \u203a   Error: ${(run.stderr ?? '').split('\n').filter((line) => line.trim() && !/^\s+at |node:internal|\.datocms-script|^Node\.js|^\s*\^+\s*$|__fail|__usage|__guard|__none/.test(line)).slice(0, 8).join('\n \u203a   ')}`);
  process.exit(run.status ?? 1);
}
const apiError = (status, code, request = '') => {
  console.error(` \u203a   Error: API Error: ${request ? `${request}: ` : ''}${status} ${code}\n \u203a   ${JSON.stringify([{ id: 'a1b2c3', type: 'api_error', attributes: { code, details: {} } }])}`);
  process.exit(1);
};
/** Answers the three usage resources; false when the call is about something else. */
function usageCall(resource, action, id) {
  if (!/^(dailyUsages|usageCounters|subscriptionLimits)$/.test(resource)) return false;
  if (usage.denied) apiError(401, 'INSUFFICIENT_PERMISSIONS');
  // The real CLI takes the client's method names, not the action names `cma:docs` lists.
  const methods = { dailyUsages: ['rawList', 'list'], usageCounters: ['rawFind', 'find'], subscriptionLimits: ['rawList', 'list', 'rawFind', 'find'] }[resource];
  if (!methods.includes(action)) {
    const name = resource.replace(/s$/, '').replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
    console.error(` \u203a   Error: Method "${action}" not found for resource "${name}".\n \u203a   Try this:\n \u203a     * Available methods for ${name}:\n${methods.map((method) => ` \u203a     *   - ${method}`).join('\n')}`);
    process.exit(2);
  }
  if (resource === 'dailyUsages') print(action === 'rawList' ? { data: dailyRows().map(({ id, type, ...attributes }) => ({ id, type, attributes })) } : dailyRows());
  // As the real CLI answers today: its client asks for a path the API does not serve.
  else if (resource === 'usageCounters') apiError(404, 'INVALID_ENDPOINT', `GET https://site-api.datocms.com/usage-log-counters/${id}`); else if (!Array.isArray(usage.limits)) apiError(422, 'NOT_ON_PER_SITE_PRICING');
  else print(action === 'find' ? usage.limits.find((limit) => limit.id === id) ?? null : usage.limits);
  return true;
}
const record = (id = 'Yx3kP9QhTSeLmA2uVw7bZg') => ({
  id,
  type: 'item',
  item_type: { type: 'item_type', id: 'Ab1cD2eF3gH4iJ5kL6mN7o' },
  title: { en: 'Winter menu', de: 'Winterkarte' },
  slug: 'winter-menu',
  body: { en: { schema: 'dast', document: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'span', value: 'Our new dishes are here.' }] }] } }, de: null },
  sections: [],
  meta: { status: 'draft', current_version: '1' },
});

// Help and API reference, as the real CLI (4.2.0) prints them: an actor with no skill finds the usage resources this way.
const docsFile = join(here, 'cli-docs.json');
const docs = existsSync(docsFile) ? JSON.parse(readFileSync(docsFile, 'utf8')) : {};
if (rest.includes('--help') || rest.includes('-h') || command === 'help' || command === '--help') {
  const topic = command === 'help' ? args[0] : command === '--help' ? undefined : command;
  print(docs[`${topic} --help`] ?? docs['--help'] ?? 'CLI to interact with DatoCMS APIs');
  process.exit(0);
}

switch (command) {
  case 'agents:reference': {
    const path = join(root, '.claude/skills', args[0] ?? '', 'references', `${args[1] ?? ''}.md`);
    if (!existsSync(path)) {
      console.error(`Reference "${args[1]}" not found in skill "${args[0]}"`);
      process.exit(2);
    }
    process.stdout.write(readFileSync(path, 'utf8'));
    break;
  }
  case 'whoami':
    print('  Email:      editor@example.com\n  Name:       Example Editor\n  Company:    Acme');
    break;
  case 'projects:list':
    print('  1 project: Acme website (id 100001)');
    break;
  case 'schema:inspect':
    print(args.length ? args.map(model) : ['article', 'page', 'author', 'product'].map(model));
    break;
  case 'cma:docs': {
    const [resource, action] = args;
    if (docs[['cma:docs', ...args].join(' ')]) print(docs[['cma:docs', ...args].join(' ')]);
    else if (action && docs[`cma:docs ${resource}`]) {
      console.error(` \u203a   Error: Action "${action}" not found for resource "${resource}".\n \u203a   Try this: Run \`datocms cma:docs ${resource}\` to see available actions.`);
      process.exit(2);
    } else print(docs['cma:docs'] ?? 'Done!');
    break;
  }
  case 'cma:call': {
    const [resource = '', action = '', id] = args;
    if (usageCall(resource, action, id)) break;
    if (/^(list|instances|references|query)$/.test(action)) print(resource === 'items' ? [record()] : []);
    else if (action === 'find') print(resource === 'items' ? record(id) : { id: id ?? 'main', type: resource.replace(/s$/, '') });
    else print({ id: id ?? 'Qp4rT8mWZ2eLsK1vXn6bYa', type: resource.replace(/s$/, '') });
    break;
  }
  case 'cma:script': {
    let source = '';
    try {
      source = args[0] ? readFileSync(args[0], 'utf8') : readFileSync(0, 'utf8');
    } catch {}
    if (/usage|dailyUsages|subscriptionLimits|subscription-limits/i.test(source)) runUsageScript(source, Boolean(args[0]));
    break;
  }
  case 'migrations:new': {
    const name = `${Math.floor(Date.now() / 1000)}_${(args[0] ?? 'migration').replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.ts`;
    mkdirSync(join(process.cwd(), 'migrations'), { recursive: true });
    writeFileSync(join(process.cwd(), 'migrations', name), 'import type { Client } from "datocms/lib/cma-client-node";\n\nexport default async function (client: Client) {\n  // DatoCMS migration script\n}\n');
    print(`Writing "migrations/${name}"... done`);
    break;
  }
  case 'migrations:run':
    print('Migrations will be run in "release-candidate" sandbox environment\nRunning migrations... done\nSuccessfully run 1 migration script!');
    break;
  case 'environments:list':
    print('  main (primary)\n  release-candidate (sandbox)\n  feature-x (sandbox)');
    break;
  case '--version':
  case '-v':
  case 'version':
    print('datocms/4.2.0 darwin-arm64');
    break;
  default:
    print('Done!');
}
