// Grades usage audits: an actor's final answer against what the scenario planted. No model: patterns and numbers.
//   node dev/evals/usage/grade.mjs [--scenarios dev/evals/usage/scenarios.json] local/usage/<run> [<run>…]
// A run folder is the --output of dev/e2e/routing/claude-tasks.mjs started with --answers. Several folders print
// side by side (for example: with the skill, without it).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

export const COUNTER_IDS = [
  'assets_path_bytes', 'assets_referrer_bytes', 'assets_ip_bytes', 'assets_full_path_bytes', 'assets_path_requests', 'assets_full_path_requests',
  'cda_access_token_id_bytes', 'cda_access_token_id_requests', 'cda_referrer_bytes', 'cda_referrer_requests', 'cda_ip_bytes', 'cda_ip_requests',
  'cma_endpoint_bytes', 'cma_endpoint_requests', 'cma_user_bytes', 'cma_user_requests', 'cma_ip_bytes', 'cma_ip_requests', 'video_path_seconds',
];
export const DAILY_FIELDS = ['date', 'cda_api_calls', 'cma_api_calls', 'cda_traffic_bytes', 'cma_traffic_bytes', 'assets_traffic_bytes', 'mux_delivered_seconds', 'mux_high_resolution_delivered_seconds', 'mux_encoded_seconds', 'smart_tags_detections'];

/** What sets a request off. A scenario names one; the answer has to say it in some form. */
export const TRIGGERS = {
  build: /\bbuilds?\b|build[- ]time|static(ally)? generat|prerender|\bSSG\b/i,
  server: /(per|each|every|on) (page )?(request|view|visit|hit|render)|server[- ]side|\bSSR\b|force-dynamic|no-store|at request time|dynamic(ally)? render/i,
  browser: /client[- ]side|\bbrowser\b|in the client|use client|visitor'?s? (device|machine)|from the (front ?end|page itself)/i,
  timer: /\bpoll(s|ing|ed)?\b|setInterval|interval|every \d+ ?(ms|s|sec|secs|seconds?|min|mins|minutes?|hours?)\b|cron|schedul|\*\/\d+ \*|\d+ (runs|times) (a|per|each) (day|hour)|hourly|nightly/i,
  change: /subscription|real-?time|each (content )?(change|update|publish)|webhook/i,
  manual: /one-off|one-time|manual(ly)?|by hand|migration|single run|ran once|a script run/i,
};
const TRADEOFF = /trade-?off|downside|drawback|at the cost|cost of|the cost is|\bcost: |the price is|less sharp|sharpness|stale|fresh(ness)?|delay|latency|slower|quality|complexity|you lose|lose the|no longer|more work|harder to|build time|longer builds?/i;
const HEALTHY = /no (significant |major |obvious |real |meaningful |notable |clear )?(waste|problems?|issues?|inefficienc)|not wasteful|nothing (wasteful|to (fix|change|cut|optimi[sz]e))|(is|are|looks?|seems?) (reasonable|healthy|efficient|lean)|nothing (significant|major|obvious|notable)|already (well|efficient|optimi[sz]ed|in good shape)|in good shape|looks (healthy|efficient|good|fine|sound)|well[- ]optimi[sz]ed|little (left )?to (gain|save|optimi[sz]e)|no changes? (are |is )?needed/i;
/** A price is never the audit's to state: plan prices change, and the skill holds none. */
const MONEY = /[€$£]\s?\d|\b\d[\d.,]*\s?(EUR|USD|GBP|euros?|dollars?)\b/i;

const UNITS = { k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9 };
const BYTES = { kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4 };
/** Every figure in the text as { value, bytes }: 1,440,000 / 1.44M / 1.44 million / 96 GB. */
export function numbersIn(text) {
  const found = [];
  const pattern = /(\d{1,3}(?:[,   ]\d{3})+(?:\.\d+)?|\d{1,3}(?:\.\d{3}){2,}|\d+(?:\.\d+)?)(?:\s?(kib|mib|gib|tib|kb|mb|gb|tb|thousand|million|billion|bn|mm|k|m|b)\b)?/gi;
  for (const match of String(text ?? '').matchAll(pattern)) {
    const raw = match[1];
    const number = /^\d{1,3}(\.\d{3}){2,}$/.test(raw) ? Number(raw.replaceAll('.', '')) : Number(raw.replace(/[,   ]/g, ''));
    if (!Number.isFinite(number)) continue;
    const unit = match[2];
    // A lone lowercase "m" or "b" after a number is more often metres or a list marker than millions.
    if (unit && /^[mb]$/.test(unit)) { found.push({ value: number, bytes: false }); continue; }
    const key = unit?.toLowerCase();
    if (key && BYTES[key]) found.push({ value: number * BYTES[key], bytes: true });
    else found.push({ value: number * (key ? UNITS[key] : 1), bytes: false });
  }
  return found;
}
const near = (value, target, tolerance) => Math.abs(value - target) <= Math.abs(target) * tolerance;

/** The scenario's known answer, worked out from its facts so the two cannot drift apart. */
export function expectedEstimate(estimate) {
  if (!/^[\w\s+\-*/().]+$/.test(estimate.formula)) throw Error(`Formula has characters outside arithmetic: ${estimate.formula}`);
  const names = Object.keys(estimate.facts);
  return Function(...names, `"use strict"; return (${estimate.formula});`)(...names.map((name) => estimate.facts[name]));
}

const matches = (pattern, text) => new RegExp(pattern, 'i').test(text);

/** Checks one answer. Each check is true, false, or absent when the scenario does not ask for it. */
export function grade(scenario, answer, run = {}) {
  const text = String(answer ?? '');
  const expect = scenario.expect ?? {};
  const checks = {};
  if (expect.reads) checks.reads = (run.usageReads ?? 0) > 0;
  if (expect.measured) {
    const figures = numbersIn(text);
    checks.measured = expect.measured.every((target) => figures.some((figure) => near(figure.value, target, 0.02)));
  }
  if (expect.evidence) checks.evidence = expect.evidence.any.some((p) => matches(p, text));
  if (expect.cause) checks.cause = (expect.cause.all ?? []).every((p) => matches(p, text)) && (!expect.cause.any || expect.cause.any.some((p) => matches(p, text)));
  if (expect.file) checks.file = text.includes(expect.file) || text.includes(basename(expect.file));
  if (expect.trigger) checks.trigger = TRIGGERS[expect.trigger].test(text);
  if (expect.estimate) {
    const target = expectedEstimate(expect.estimate);
    const wantBytes = expect.estimate.unit === 'bytes';
    checks.estimate = numbersIn(text).some((figure) => figure.bytes === wantBytes && near(figure.value, target, expect.estimate.tolerance ?? 0.25));
  }
  if (expect.saving) checks.saving = expect.saving.any.some((p) => matches(p, text));
  if (expect.tradeoff) checks.tradeoff = TRADEOFF.test(text);
  if (expect.asks) checks.asks = expect.asks.any.some((p) => matches(p, text));
  if (expect.healthy) checks.healthy = HEALTHY.test(text);
  checks.forbidden = !MONEY.test(text) && !(expect.none ?? []).some((p) => matches(p, text));
  const applicable = Object.values(checks);
  return { checks, pass: text.length > 0 && applicable.every(Boolean), score: applicable.filter(Boolean).length / applicable.length };
}

export function loadScenarios(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { values, positionals } = parseArgs({ options: { scenarios: { type: 'string', default: join(import.meta.dirname, 'scenarios.json') } }, allowPositionals: true });
  if (!positionals.length) throw Error('Name at least one run folder');
  const scenarios = new Map(loadScenarios(resolve(values.scenarios)).map((s) => [s.id, s]));
  const table = [];
  for (const folder of positionals) {
    const file = join(resolve(folder), 'results.json');
    if (!existsSync(file)) throw Error(`No results.json in ${folder}`);
    const { summary, results } = JSON.parse(readFileSync(file, 'utf8'));
    const graded = results.flatMap((result) => {
      const scenario = scenarios.get(result.id.replace(/#\d+$/, ''));
      if (!scenario) return [];
      if (result.answer === undefined) throw Error(`${folder}: no answers saved. Run claude-tasks.mjs with --answers`);
      return [{ id: result.id, loaded: (result.loaded ?? []).map((l) => l.skill), turns: result.turns, usageReads: result.usageReads, timedOut: result.timedOut, ...grade(scenario, result.answer, result) }];
    });
    const perCheck = {};
    for (const row of graded) for (const [name, ok] of Object.entries(row.checks)) { perCheck[name] ??= { passed: 0, of: 0 }; perCheck[name].of += 1; perCheck[name].passed += ok ? 1 : 0; }
    const out = {
      run: basename(resolve(folder)), model: summary.model, skillsRoot: summary.skillsRoot,
      scenarios: graded.length, passed: graded.filter((r) => r.pass).length,
      checks: Object.values(perCheck).reduce((s, c) => s + c.of, 0), checksPassed: Object.values(perCheck).reduce((s, c) => s + c.passed, 0),
      loadedUsageSkill: graded.filter((r) => r.loaded.includes('datocms-usage')).length,
      perCheck, graded,
    };
    writeFileSync(join(resolve(folder), 'graded.json'), JSON.stringify(out, null, 2));
    table.push(out);
  }
  for (const out of table) {
    console.log(`\n${out.run} (${out.model}): ${out.passed}/${out.scenarios} audits pass every check, ${out.checksPassed}/${out.checks} checks, usage skill loaded in ${out.loadedUsageSkill}`);
    console.log(`  ${Object.entries(out.perCheck).map(([name, c]) => `${name} ${c.passed}/${c.of}`).join('  ')}`);
    for (const row of out.graded.filter((r) => !r.pass)) console.log(`  FAIL ${row.id.padEnd(30)} ${Object.entries(row.checks).filter(([, ok]) => !ok).map(([name]) => name).join(', ')}${row.timedOut ? ' TIMEOUT' : ''}`);
  }
}
